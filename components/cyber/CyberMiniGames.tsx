import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Crosshair,
  Radio,
  Skull,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import {
  CircleHuntState,
  CyberRole,
  CyberSystemId,
  CyberSystemState,
} from '../../types/cyber';

/* -------------------------------------------------------------------------- */
/* 1. Circle Hunt Attacker vs Defender Round Mini-Game (Zero Firestore reads) */
/* -------------------------------------------------------------------------- */

interface CircleRoundMiniGameProps {
  hunt: CircleHuntState;
  role: CyberRole;
  isMySideLocked: boolean;
  roundSecondsLeft: number;
  submitting: boolean;
  onWinRound: () => void;
}

function seededRand(seed: number, step: number): number {
  const x = Math.sin(seed * 9301 + step * 49297 + 233) * 10000;
  return x - Math.floor(x);
}

export const CircleRoundMiniGame: React.FC<CircleRoundMiniGameProps> = ({
  hunt,
  role,
  isMySideLocked,
  roundSecondsLeft,
  submitting,
  onWinRound,
}) => {
  const isPoliceSide = role === 'police' || role === 'admin';
  const accentBorder = isPoliceSide ? 'border-sky-400/60' : 'border-emerald-400/60';
  const accentText = isPoliceSide ? 'text-sky-300' : 'text-emerald-300';
  const accentBg = isPoliceSide ? 'bg-sky-500' : 'bg-emerald-500';

  // Pattern lock state (4-cell sequence in 3x3 grid)
  const patternSequence = useMemo(() => {
    const picked: number[] = [];
    let attempt = 0;
    while (picked.length < 4 && attempt < 40) {
      const n = Math.floor(seededRand(hunt.roundSeed + hunt.roundNumber * 13, attempt) * 9);
      if (!picked.includes(n)) picked.push(n);
      attempt++;
    }
    return picked.length === 4 ? picked : [0, 4, 2, 7];
  }, [hunt.roundSeed, hunt.roundNumber]);

  const [patternProgress, setPatternProgress] = useState(0);
  const [patternErrorCell, setPatternErrorCell] = useState<number | null>(null);

  // Checksum pick state (3 stages of 6 hex options)
  const [checksumStage, setChecksumStage] = useState(0);
  const checksumChallenge = useMemo(() => {
    const hexChars = '0123456789ABCDEF';
    const makePair = (s: number) => {
      const a = hexChars[Math.floor(seededRand(s, 1) * 16)];
      const b = hexChars[Math.floor(seededRand(s, 2) * 16)];
      const c = hexChars[Math.floor(seededRand(s, 3) * 16)];
      const d = hexChars[Math.floor(seededRand(s, 4) * 16)];
      return `${a}${b}-${c}${d}`;
    };
    const baseSeed = hunt.roundSeed + checksumStage * 71 + hunt.roundNumber * 19;
    const target = makePair(baseSeed);
    const options = new Set<string>([target]);
    let k = 1;
    while (options.size < 6 && k < 50) {
      options.add(makePair(baseSeed + k * 29));
      k++;
    }
    const list = Array.from(options);
    // deterministic shuffle
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(seededRand(baseSeed + i * 11, i) * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return { target, options: list };
  }, [hunt.roundSeed, hunt.roundNumber, checksumStage]);

  // Signal tune state (3 channels 1..7)
  const tuneTargets = useMemo(() => {
    return [0, 1, 2].map(
      (idx) => 1 + Math.floor(seededRand(hunt.roundSeed + hunt.roundNumber * 7, idx + 5) * 7)
    );
  }, [hunt.roundSeed, hunt.roundNumber]);
  const [tuneValues, setTuneValues] = useState<number[]>([4, 4, 4]);

  // Reset local challenge progress whenever round advances
  useEffect(() => {
    setPatternProgress(0);
    setPatternErrorCell(null);
    setChecksumStage(0);
    setTuneValues(
      tuneTargets.map((t, i) => ((t + (i % 2 === 0 ? 2 : -2) + 6) % 7) + 1)
    );
  }, [hunt.huntId, hunt.roundNumber, hunt.roundSeed]);

  const handlePatternTap = (cellIdx: number) => {
    if (isMySideLocked || submitting) return;
    const expected = patternSequence[patternProgress];
    if (cellIdx === expected) {
      const next = patternProgress + 1;
      setPatternProgress(next);
      setPatternErrorCell(null);
      if (next >= patternSequence.length) {
        onWinRound();
      }
    } else {
      setPatternErrorCell(cellIdx);
      setPatternProgress(0);
      window.setTimeout(() => setPatternErrorCell(null), 400);
    }
  };

  const handleChecksumPick = (val: string) => {
    if (isMySideLocked || submitting) return;
    if (val === checksumChallenge.target) {
      const next = checksumStage + 1;
      if (next >= 3) {
        onWinRound();
      } else {
        setChecksumStage(next);
      }
    } else {
      setChecksumStage(0);
    }
  };

  const handleTuneChange = (channelIdx: number, delta: number) => {
    if (isMySideLocked || submitting) return;
    setTuneValues((prev) => {
      const next = [...prev];
      next[channelIdx] = Math.max(1, Math.min(7, next[channelIdx] + delta));
      const allMatched = next.every((v, idx) => v === tuneTargets[idx]);
      if (allMatched) {
        window.setTimeout(() => onWinRound(), 80);
      }
      return next;
    });
  };

  return (
    <div className={`border-2 ${accentBorder} bg-[#040E07] p-3.5 space-y-3`}>
      {/* Round Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          {isPoliceSide ? (
            <Crosshair className="w-4 h-4 text-sky-400 shrink-0" />
          ) : (
            <Radio className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-xs font-black text-white">
              جولة #{hunt.roundNumber} —{' '}
              <span className={accentText}>
                {isPoliceSide ? 'هجوم: تضييق الدائرة (-10%)' : 'دفاع: توسيع الدائرة (+10%)'}
              </span>
            </p>
            <p className="text-[11px] text-slate-400">
              {isPoliceSide
                ? 'أكمل التحدي قبل انتهاء الوقت لتصغير دائرة البحث نحو الوكر'
                : 'أكمل التحدي بسرعة أو اصمد حتى ينتهي الوقت لإبعاد الدائرة وتشتيت الشرطة'}
            </p>
          </div>
        </div>

        <div className="px-2.5 py-1 border border-amber-400/50 bg-amber-950/50 font-mono-tabular text-xs font-black text-amber-200 whitespace-nowrap shrink-0">
          00:{String(Math.max(0, roundSecondsLeft)).padStart(2, '0')}
        </div>
      </div>

      {/* Radius Progress Indicator */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] font-mono-tabular">
          <span className="text-sky-300 font-bold">هدف الكشف: 8%</span>
          <span className="text-white font-black">قطر الدائرة الآن: {hunt.circleRadiusPct}%</span>
          <span className="text-emerald-300 font-bold">ضياع الإشارة: 52%</span>
        </div>
        <div className="h-2.5 bg-slate-900 border border-white/15 relative overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              hunt.circleRadiusPct <= 14
                ? 'bg-sky-400'
                : hunt.circleRadiusPct >= 40
                  ? 'bg-emerald-400'
                  : 'bg-amber-400'
            }`}
            style={{
              width: `${Math.min(100, Math.max(8, (hunt.circleRadiusPct / 52) * 100))}%`,
            }}
          />
        </div>
      </div>

      {isMySideLocked ? (
        <div className="p-4 border border-rose-500/45 bg-rose-950/40 text-center text-xs font-bold text-rose-200">
          جهازك مقيد مؤقتاً — لا يمكنك تنفيذ جولات التتبع أو التشويش حتى ينتهي العد التنازلي.
        </div>
      ) : hunt.roundType === 'pattern_lock' ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#86efac]">
              اضغط العقد بالترتيب المتوهج ({patternProgress}/{patternSequence.length}):
            </span>
            <div className="flex items-center gap-1 font-mono-tabular">
              {patternSequence.map((cell, idx) => (
                <span
                  key={cell}
                  className={`px-1.5 py-0.5 text-[10px] border ${
                    idx < patternProgress
                      ? `${accentBg} text-slate-950 border-white font-black`
                      : idx === patternProgress
                        ? 'border-amber-400 text-amber-300 bg-amber-950/60 font-black'
                        : 'border-white/15 text-slate-400 bg-black/40'
                  }`}
                >
                  #{cell + 1}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) => {
              const stepPos = patternSequence.indexOf(idx);
              const isCompleted = stepPos !== -1 && stepPos < patternProgress;
              const isCurrent = patternSequence[patternProgress] === idx;
              const isError = patternErrorCell === idx;

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={submitting}
                  onClick={() => handlePatternTap(idx)}
                  className={`min-h-[48px] border font-mono-tabular text-xs font-black flex flex-col items-center justify-center transition-all ${
                    isError
                      ? 'bg-rose-600/40 border-rose-400 text-rose-100'
                      : isCompleted
                        ? `${accentBg} border-white text-slate-950`
                        : isCurrent
                          ? 'bg-amber-400/25 border-amber-300 text-amber-200 shadow-[0_0_14px_rgba(251,191,36,0.35)]'
                          : 'bg-[#020703] border-[#22c55e]/30 text-slate-300 hover:border-[#4ade80]'
                  }`}
                >
                  <span>N-0{idx + 1}</span>
                  <span className="text-[9.5px] opacity-85">
                    {isCompleted ? 'OK' : isCurrent ? 'TAP' : 'NODE'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : hunt.roundType === 'checksum_pick' ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 p-2.5 border border-[#22c55e]/35 bg-[#020804]">
            <span className="text-xs font-bold text-slate-300">
              طابق الرمز ({checksumStage + 1}/3):
            </span>
            <span className="font-mono-tabular text-base font-black tracking-widest text-amber-300 bg-black px-3 py-1 border border-amber-400/50">
              {checksumChallenge.target}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {checksumChallenge.options.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={submitting}
                onClick={() => handleChecksumPick(opt)}
                className="min-h-[48px] border border-[#22c55e]/40 bg-[#030C06] hover:bg-[#0B2914] hover:border-[#4ade80] active:scale-[0.98] font-mono-tabular text-sm font-black text-[#86efac] transition-all"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <p className="text-xs font-bold text-[#86efac]">
            اضبط الموجهات الـ 3 لتطابق التردد الهدف بالكامل:
          </p>
          <div className="space-y-2">
            {[0, 1, 2].map((chIdx) => {
              const cur = tuneValues[chIdx];
              const tgt = tuneTargets[chIdx];
              const matched = cur === tgt;
              return (
                <div
                  key={chIdx}
                  className={`p-2.5 border flex items-center justify-between gap-2 ${
                    matched
                      ? 'border-emerald-400/60 bg-emerald-950/35'
                      : 'border-[#22c55e]/30 bg-[#020804]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-black text-white">قناة CH-0{chIdx + 1}</p>
                    <p className="text-[11px] font-mono-tabular text-amber-300">
                      الهدف: {tgt} | الحالي: {cur}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleTuneChange(chIdx, -1)}
                      className="min-h-[44px] min-w-[44px] border border-[#22c55e]/45 bg-[#051509] hover:bg-[#0C2B14] text-base font-black text-white"
                      aria-label="تقليل"
                    >
                      -
                    </button>
                    <span className="w-8 text-center font-mono-tabular text-sm font-black text-[#4ade80]">
                      {cur}
                    </span>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleTuneChange(chIdx, 1)}
                      className="min-h-[44px] min-w-[44px] border border-[#22c55e]/45 bg-[#051509] hover:bg-[#0C2B14] text-base font-black text-white"
                      aria-label="زيادة"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Independent System Interactive Puzzle Modal (Zero Firestore reads)      */
/* -------------------------------------------------------------------------- */

interface SystemPuzzleModalProps {
  system: CyberSystemState;
  mode: 'restore' | 'sabotage';
  onClose: () => void;
  onSolved: (systemId: CyberSystemId) => void;
}

export const SystemPuzzleModal: React.FC<SystemPuzzleModalProps> = ({
  system,
  mode,
  onClose,
  onSolved,
}) => {
  const [seed] = useState(() => Date.now() % 99973);

  // Sabotage / Hack pulse mode (4 overload nodes)
  const [sabotageNodes, setSabotageNodes] = useState([false, false, false, false]);

  // Choice-based / Cipher solve for MDT_الشرطة / MDT_العدل / الراديو
  const keyOptions = useMemo(() => {
    const correct = system.decryptKey;
    const prefix = correct.split('-')[0] ?? 'KEY';
    const numPart = parseInt(correct.split('-')[1] ?? '100', 10) || 123;
    const d1 = `${prefix}-${numPart + 13}`;
    const d2 = `${prefix}-${Math.max(100, numPart - 17)}`;
    const d3 = `${prefix}-${numPart + 29}`;
    const arr = [correct, d1, d2, d3];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(seededRand(seed + i * 7, i) * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [system.decryptKey, seed]);
  const [wrongChoice, setWrongChoice] = useState<string | null>(null);

  // Circuit breaker toggles for MDT_الصحة & الكهرباء
  const [breakers, setBreakers] = useState<boolean[]>([false, false, false, false]);
  const [sequenceStep, setSequenceStep] = useState(0);
  const targetSeq = useMemo(() => [2, 0, 3, 1], []);

  // Alignment sliders for الهواتف / الراديو
  const [bars, setBars] = useState<number[]>([2, 6, 3]);
  const barTargets = useMemo(() => [5, 3, 6], []);

  const handleToggleSabotage = (idx: number) => {
    setSabotageNodes((prev) => {
      const next = prev.map((v, i) => (i === idx ? true : v));
      if (next.every(Boolean)) {
        window.setTimeout(() => onSolved(system.id), 120);
      }
      return next;
    });
  };

  const handlePickKey = (opt: string) => {
    if (opt === system.decryptKey) {
      setWrongChoice(null);
      onSolved(system.id);
    } else {
      setWrongChoice(opt);
    }
  };

  const handleSequenceBreaker = (idx: number) => {
    if (idx === targetSeq[sequenceStep]) {
      const nextStep = sequenceStep + 1;
      setBreakers((prev) => prev.map((v, i) => (i === idx ? true : v)));
      setSequenceStep(nextStep);
      if (nextStep >= targetSeq.length) {
        window.setTimeout(() => onSolved(system.id), 120);
      }
    } else {
      setBreakers([false, false, false, false]);
      setSequenceStep(0);
    }
  };

  const handleBarAdjust = (idx: number, delta: number) => {
    setBars((prev) => {
      const next = prev.map((v, i) =>
        i === idx ? Math.max(1, Math.min(7, v + delta)) : v
      );
      if (next.every((v, i) => v === barTargets[i])) {
        window.setTimeout(() => onSolved(system.id), 120);
      }
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto border-2 border-[#22c55e]/60 bg-[#030A05] p-4 sm:p-5 space-y-4 shadow-[0_0_40px_rgba(34,197,94,0.28)]">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-10 h-10 border flex items-center justify-center shrink-0 ${
                mode === 'restore'
                  ? 'border-sky-400/60 bg-sky-950/60 text-sky-300'
                  : 'border-emerald-400/60 bg-emerald-950/60 text-emerald-300'
              }`}
            >
              {mode === 'restore' ? <Unlock className="w-5 h-5" /> : <Skull className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#4ade80]">
                {mode === 'restore' ? 'SYSTEM_RESTORE_PUZZLE' : 'SYSTEM_BREACH_INJECTION'}
              </p>
              <h3 className="text-sm font-black text-white truncate">{system.label}</h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] border border-white/15 bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'sabotage' ? (
          <div className="space-y-3">
            <p className="text-xs text-[#86efac] leading-relaxed">
              لتعطيل <strong className="text-white">{system.id}</strong> وإعادة تشفيره، اضغط على منافذ الحقن الأربعة التالية لتشغيلها بالكامل:
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {sabotageNodes.map((done, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleToggleSabotage(idx)}
                  className={`min-h-[54px] border font-mono-tabular text-xs font-black flex items-center justify-center gap-2 transition-all ${
                    done
                      ? 'bg-emerald-500 border-white text-slate-950'
                      : 'bg-[#041208] border-[#22c55e]/45 text-[#86efac] hover:border-[#4ade80]'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  <span>{done ? `BREACHED 0${idx + 1}` : `INJECT PORT-0${idx + 1}`}</span>
                </button>
              ))}
            </div>
          </div>
        ) : system.id === 'MDT_الصحة' || system.id === 'الكهرباء' ? (
          <div className="space-y-3">
            <div className="p-3 border border-[#22c55e]/35 bg-[#020804] space-y-1">
              <p className="text-xs font-bold text-white">
                {system.id === 'الكهرباء'
                  ? 'فعّل قواطع محول الطاقة بالترتيب الموضّح لإعادة الكهرباء:'
                  : 'أعد ربط وحدات الإسعاف بالترتيب الموضّح لاستعادة MDT الصحة:'}
              </p>
              <p className="text-[11px] font-mono-tabular text-amber-300">
                الترتيب المطلوب:{' '}
                {targetSeq.map((n, i) => (
                  <span
                    key={n}
                    className={`inline-block mx-1 px-1.5 py-0.5 border ${
                      i < sequenceStep
                        ? 'bg-emerald-500 text-slate-950 border-white font-black'
                        : i === sequenceStep
                          ? 'border-amber-400 text-amber-200 font-black'
                          : 'border-white/15 text-slate-400'
                    }`}
                  >
                    #{n + 1}
                  </span>
                ))}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {breakers.map((isOn, idx) => {
                const isNext = targetSeq[sequenceStep] === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSequenceBreaker(idx)}
                    className={`min-h-[54px] border font-mono-tabular text-xs font-black flex items-center justify-center gap-2 transition-all ${
                      isOn
                        ? 'bg-emerald-500 border-white text-slate-950'
                        : isNext
                          ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                          : 'bg-[#041208] border-[#22c55e]/35 text-slate-300 hover:border-[#4ade80]'
                    }`}
                  >
                    {isOn ? <CheckCircle2 className="w-4 h-4" /> : <Cpu className="w-4 h-4" />}
                    <span>وحدة #{idx + 1}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : system.id === 'الهواتف' || system.id === 'الراديو' ? (
          <div className="space-y-3">
            <div className="p-3 border border-[#22c55e]/35 bg-[#020804]">
              <p className="text-xs font-bold text-white">
                اضبط إشارات الأبراج والترددات الـ 3 لتطابق القيم المطلوبة:
              </p>
              <p className="text-[11px] text-[#86efac]/80 mt-0.5">{system.clueHint}</p>
            </div>
            <div className="space-y-2">
              {bars.map((val, idx) => {
                const target = barTargets[idx];
                const ok = val === target;
                return (
                  <div
                    key={idx}
                    className={`p-2.5 border flex items-center justify-between gap-2 ${
                      ok ? 'border-emerald-400/60 bg-emerald-950/35' : 'border-[#22c55e]/35 bg-[#020804]'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-black text-white">موجة M-0{idx + 1}</p>
                      <p className="text-[11px] font-mono-tabular text-amber-300">
                        المطلوب: {target} | الحالي: {val}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleBarAdjust(idx, -1)}
                        className="min-h-[44px] min-w-[44px] border border-[#22c55e]/45 bg-[#051509] text-base font-black text-white"
                      >
                        -
                      </button>
                      <span className="w-7 text-center font-mono-tabular font-black text-[#4ade80]">
                        {val}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleBarAdjust(idx, 1)}
                        className="min-h-[44px] min-w-[44px] border border-[#22c55e]/45 bg-[#051509] text-base font-black text-white"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Interactive Decryption Pick for MDT_الشرطة / MDT_العدل */
          <div className="space-y-3">
            <div className="p-3 border border-[#22c55e]/35 bg-[#020804] space-y-1.5">
              <p className="text-[11px] font-mono-tabular text-amber-300 font-bold">
                {system.cipherDisplay}
              </p>
              <p className="text-xs text-[#86efac] leading-relaxed">{system.clueHint}</p>
            </div>

            {wrongChoice && (
              <p className="text-xs font-bold text-rose-400">
                المفتاح ({wrongChoice}) غير صحيح — راجع اللغز واختر المفتاح الصحيح.
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              {keyOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handlePickKey(opt)}
                  className={`min-h-[50px] border font-mono-tabular text-sm font-black transition-all ${
                    wrongChoice === opt
                      ? 'border-rose-500/70 bg-rose-950/50 text-rose-300'
                      : 'border-[#22c55e]/50 bg-[#05160A] hover:bg-[#0D3217] text-[#86efac]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
