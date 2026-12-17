import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Cpu,
  Crosshair,
  Lock,
  LogOut,
  MessageSquare,
  Play,
  Radio,
  RotateCcw,
  Send,
  ShieldAlert,
  Terminal,
  Unlock,
  Users,
} from 'lucide-react';
import {
  CyberChatMessage,
  CyberSystemId,
  CyberTerminalSession,
  CyberWarfareState,
  HackerLocationNode,
  TerminalLogEntry,
} from '../../types/cyber';
import {
  CYBER_SYSTEM_ORDER,
  applyCircleRoundOutcome,
  areBothSidesPresent,
  executeArabicCyberCommand,
  formatRemainingSeconds,
  getVisibleLocationsForSession,
  isSeizedHackerDevice,
  isSidePresent,
  restoreSystemDirectly,
  sabotageSystemDirectly,
  startCircleHunt,
} from '../../utils/arabicCyberLang';
import {
  announceCyberPresence,
  appendCyberChatMessage,
  clearCyberPresence,
  fetchCyberWarfareStateOnce,
  loadCachedCyberChatMessages,
  loadCachedCyberWarfareState,
  saveCyberWarfareState,
  subscribeToCyberWarfareLive,
} from '../../services/cyberWarfareService';
import { CITY_MAP_IMAGE_URL } from '../TurfMapCanvas';
import { copyTextToClipboard } from '../../utils/mdtHelpers';
import { CircleRoundMiniGame, SystemPuzzleModal } from './CyberMiniGames';
import { HackerDesktopWorkspace, QuickCliItem } from './HackerDesktopWorkspace';
import { HackerLocationsMapViewport } from './HackerLocationsMapViewport';

interface HackerPcTerminalAppProps {
  cityName: string;
  cityMapUrl?: string;
  phonesHacked: boolean;
  session: CyberTerminalSession;
  onRestorePhonesGrid?: () => void;
  onSwitchSession: () => void;
  onBack: () => void;
}

type MobileTabId = 'hunt' | 'systems' | 'hacker_chat' | 'terminal';

function useIsDesktopViewport(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return isDesktop;
}

const QUICK_CLI_EXAMPLES: QuickCliItem[] = [
  {
    title: 'فحص الأنظمة الـ 6',
    syntax: 'افحص_النظام',
    desc: 'يعرض حالة الأنظمة الـ 6 المستقلة ومتطلباتها.',
    autoRun: true,
  },
  {
    title: 'قراءة السجل والأدلة',
    syntax: 'فحص_سجل',
    desc: 'يعرض السجل المسموح للجهاز وأدلة فك التشفير.',
    autoRun: true,
  },
  {
    title: 'بدء تتبع IP',
    syntax: 'بحث_ايبي("")',
    desc: 'يبدأ مواجهة الدائرة ضد هدف محدد عند تواجد الشرطة والهكر.',
    autoRun: false,
  },
  {
    title: 'فك تشفير نظام',
    syntax: 'فك_تشفير("")',
    desc: 'يفك تشفير أحد الأنظمة باستخدام المفتاح الصحيح.',
    autoRun: false,
  },
  {
    title: 'استعادة نظام',
    syntax: 'استعادة("MDT_الشرطة")',
    desc: 'يشغّل النظام بعد فك تشفيره بشكل مستقل عن البقية.',
    autoRun: false,
  },
  {
    title: 'برمجة شرطية',
    syntax: 'اذا_كان القفل_انتهى نفذ استعادة("الكهرباء")',
    desc: 'ينفذ الأمر فقط إذا تحقق الشرط البرمجي المحدد.',
    autoRun: false,
  },
];

export const HackerPcTerminalApp: React.FC<HackerPcTerminalAppProps> = ({
  cityName,
  cityMapUrl,
  phonesHacked,
  session,
  onRestorePhonesGrid,
  onSwitchSession,
  onBack,
}) => {
  const isDesktop = useIsDesktopViewport();
  const [mobileTab, setMobileTab] = useState<MobileTabId>('hunt');
  const [warfareState, setWarfareState] = useState<CyberWarfareState>(() =>
    loadCachedCyberWarfareState()
  );
  const [chatMessages, setChatMessages] = useState<CyberChatMessage[]>(() =>
    loadCachedCyberChatMessages()
  );

  // Local-only CLI logs
  const logsStorageKey = `mdt_cyber_cli_logs_${session.locationId}`;
  const [logs, setLogs] = useState<TerminalLogEntry[]>(() => {
    try {
      const saved = localStorage.getItem(logsStorageKey);
      if (saved) return JSON.parse(saved) as TerminalLogEntry[];
    } catch {
      // ignore
    }
    return [
      {
        id: 'boot-1',
        type: 'code',
        text: `WORKSTATION READY // ${session.hackerName} (${session.ip})`,
        timestamp: new Date().toISOString(),
      },
      {
        id: 'boot-2',
        type: 'info',
        text: 'استخدم تبويب "المواجهة" للعبة تضييق وتوسيع الدائرة وتبويب "الأنظمة" لحل ألغاز كل نظام بشكل مستقل.',
        timestamp: new Date().toISOString(),
      },
    ];
  });
  const [commandInput, setCommandInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Client-side 1s clock (zero Firestore reads)
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [selectedMapLocId, setSelectedMapLocId] = useState<string | null>(null);
  const [puzzleModal, setPuzzleModal] = useState<{
    systemId: CyberSystemId;
    mode: 'restore' | 'sabotage';
  } | null>(null);
  const [roundSubmitting, setRoundSubmitting] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Hacker Chat
  const [chatInput, setChatInput] = useState('');
  const [hijackNodeId, setHijackNodeId] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const logsEndRef = useRef<HTMLDivElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const lastTimeoutResolvedRef = useRef<string>('');
  const lastPresenceBeatRef = useRef<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(logsStorageKey, JSON.stringify(logs.slice(-50)));
    } catch {
      // ignore
    }
  }, [logs, logsStorageKey]);

  // 1-second local clock
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Announce presence on open, clear on close/switch (no high-frequency polling)
  useEffect(() => {
    if (!phonesHacked) return;
    let active = true;

    void fetchCyberWarfareStateOnce().then((initial) => {
      if (active) setWarfareState(initial);
    });

    if (session.role === 'police' || session.role === 'hacker') {
      lastPresenceBeatRef.current = Date.now();
      void announceCyberPresence(
        session.role,
        session.displayName,
        session.locationId
      ).then((updated) => {
        if (active) setWarfareState(updated);
      });
    }

    const unsub = subscribeToCyberWarfareLive(
      (nextState) => {
        if (active) setWarfareState(nextState);
      },
      (nextChat) => {
        if (active) setChatMessages(nextChat);
      }
    );

    return () => {
      active = false;
      unsub();
      if (session.role === 'police' || session.role === 'hacker') {
        void clearCyberPresence(session.role, session.locationId);
      }
    };
  }, [phonesHacked, session.role, session.locationId, session.displayName]);

  // Gentle presence refresh once every 75s only while terminal stays open
  useEffect(() => {
    if (!phonesHacked) return;
    if (session.role !== 'police' && session.role !== 'hacker') return;
    if (nowMs - lastPresenceBeatRef.current >= 75_000) {
      lastPresenceBeatRef.current = nowMs;
      void announceCyberPresence(session.role, session.displayName, session.locationId);
    }
  }, [nowMs, phonesHacked, session.role, session.displayName, session.locationId]);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [logs]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chatMessages]);

  const policePresent = isSidePresent(warfareState.presence, 'police', nowMs);
  const hackerPresent = isSidePresent(warfareState.presence, 'hacker', nowMs);
  const bothSidesPresent = areBothSidesPresent(warfareState, nowMs);

  const policeLockRemaining =
    warfareState.policeLockoutUntil > nowMs
      ? formatRemainingSeconds(warfareState.policeLockoutUntil, nowMs)
      : null;
  const hackerLockRemaining =
    warfareState.hackerLockoutUntil > nowMs
      ? formatRemainingSeconds(warfareState.hackerLockoutUntil, nowMs)
      : null;

  const isMySideLocked =
    (session.role === 'police' && Boolean(policeLockRemaining)) ||
    (session.role === 'hacker' && Boolean(hackerLockRemaining));
  const myLockCountdown =
    session.role === 'police'
      ? policeLockRemaining
      : session.role === 'hacker'
        ? hackerLockRemaining
        : null;

  const seizedDevice = isSeizedHackerDevice(session, warfareState);
  const visibleMapLocations: HackerLocationNode[] = useMemo(
    () => getVisibleLocationsForSession(warfareState, session),
    [warfareState, session]
  );
  const selectedLoc =
    visibleMapLocations.find((l) => l.id === selectedMapLocId) ??
    visibleMapLocations[0] ??
    null;

  const activeHunt = warfareState.activeHunt ?? null;
  const isHuntRoundActive = Boolean(activeHunt && activeHunt.status === 'active_round');
  const roundSecondsLeft = activeHunt
    ? Math.max(0, Math.ceil((activeHunt.roundExpiresAt - nowMs) / 1000))
    : 0;

  const appendLocalLogs = (
    entries: { type: TerminalLogEntry['type']; text: string }[]
  ) => {
    const ts = new Date().toISOString();
    setLogs((prev) => [
      ...prev.slice(-45),
      ...entries.map((e, idx) => ({
        id: `log-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        type: e.type,
        text: e.text,
        timestamp: ts,
      })),
    ]);
  };

  const commitRoundWinner = async (roundWinner: 'police' | 'hacker') => {
    if (!activeHunt || activeHunt.status !== 'active_round' || roundSubmitting) return;
    setRoundSubmitting(true);
    try {
      const res = applyCircleRoundOutcome({
        state: warfareState,
        roundWinner,
        actorName: session.displayName,
        nowMs: Date.now(),
      });
      if (!res.ok || !res.nextState) return;

      setWarfareState(res.nextState);
      await saveCyberWarfareState(res.nextState);

      const nextRadius = res.nextState.activeHunt?.circleRadiusPct ?? 0;
      if (res.finalOutcome === 'revealed') {
        setActionFeedback(
          'تم تضييق الدائرة وكشف موقع الهكر بالكامل! حُظر الهكر لمدة 01:00 دقيقة.'
        );
        const nextChat = await appendCyberChatMessage({
          senderAlias: 'RADAR_CORE',
          senderRole: 'police',
          text: `CIRCLE_LOCKED // انكشف موقع (${activeHunt.targetName}) وتم حظر أوامر الهكر 60 ثانية.`,
          systemEvent: true,
        });
        setChatMessages(nextChat);
      } else if (res.finalOutcome === 'signal_lost') {
        setActionFeedback(
          'توسّعت الدائرة وضاعت الإشارة! انتصر الهكر وحُظرت أوامر الشرطة 01:00 دقيقة.'
        );
        const nextChat = await appendCyberChatMessage({
          senderAlias: 'RADAR_CORE',
          senderRole: 'hacker',
          text: `SIGNAL_LOST // اتسعت الدائرة وفشل التتبع — تم حظر أوامر الشرطة 60 ثانية.`,
          systemEvent: true,
        });
        setChatMessages(nextChat);
      } else {
        setActionFeedback(
          roundWinner === 'police'
            ? `تقلّصت دائرة البحث إلى ${nextRadius}% — استمر لتضييقها أكثر!`
            : `نجح الهكر في توسيع الدائرة إلى ${nextRadius}%!`
        );
      }
    } finally {
      setRoundSubmitting(false);
    }
  };

  // Auto-resolve expired round in favor of Defender (Hacker)
  useEffect(() => {
    if (!isHuntRoundActive || !activeHunt) return;
    const roundKey = `${activeHunt.huntId}:${activeHunt.roundNumber}`;
    if (
      nowMs >= activeHunt.roundExpiresAt &&
      lastTimeoutResolvedRef.current !== roundKey
    ) {
      lastTimeoutResolvedRef.current = roundKey;
      void commitRoundWinner('hacker');
    }
  }, [isHuntRoundActive, activeHunt, nowMs]);

  const handleStartCircleHunt = async (targetLocId?: string) => {
    setActionFeedback(null);
    const res = startCircleHunt({
      state: warfareState,
      role: session.role,
      locationId: session.locationId,
      actorName: session.displayName,
      targetLocationId: targetLocId,
      requireBothSides: true,
      nowMs: Date.now(),
    });
    if (!res.ok || !res.nextState) {
      setActionFeedback(res.reason ?? 'تعذر بدء مواجهة الدائرة.');
      return;
    }
    setWarfareState(res.nextState);
    await saveCyberWarfareState(res.nextState);
    setActionFeedback('بدأت مواجهة الدائرة! أكمل التحدي قبل خصمك.');
  };

  const handleSystemPuzzleSolved = async (systemId: CyberSystemId) => {
    const mode = puzzleModal?.mode ?? 'restore';
    setPuzzleModal(null);

    if (mode === 'restore') {
      const res = restoreSystemDirectly({
        state: warfareState,
        systemId,
        actorName: session.displayName,
        nowMs: Date.now(),
      });
      if (!res.ok || !res.nextState) {
        setActionFeedback(res.reason ?? 'تعذرت استعادة النظام.');
        return;
      }
      setWarfareState(res.nextState);
      await saveCyberWarfareState(res.nextState);
      setActionFeedback(`تمت استعادة نظام ${systemId} بنجاح!`);
      appendLocalLogs([
        { type: 'success', text: `✓ تم حل لغز واستعادة [${systemId}] بنجاح!` },
      ]);
      if (res.unlockPhonesTriggered && onRestorePhonesGrid) {
        onRestorePhonesGrid();
      }
    } else {
      const res = sabotageSystemDirectly({
        state: warfareState,
        systemId,
        actorName: session.displayName,
        nowMs: Date.now(),
      });
      if (!res.ok || !res.nextState) {
        setActionFeedback(res.reason ?? 'تعذر تعطيل النظام.');
        return;
      }
      setWarfareState(res.nextState);
      await saveCyberWarfareState(res.nextState);
      setActionFeedback(`تم إعادة اختراق وتعطيل ${systemId}!`);
      appendLocalLogs([
        { type: 'warning', text: `⚡ تم إعادة تعطيل وتشفير [${systemId}]!` },
      ]);
    }
  };

  const handleRunCommand = async (rawToRun: string) => {
    const trimmed = rawToRun.trim();
    if (!trimmed) return;

    setCmdHistory((prev) => [trimmed, ...prev.filter((c) => c !== trimmed)].slice(0, 25));
    setHistoryIndex(-1);
    setCommandInput('');

    appendLocalLogs([{ type: 'input', text: `> ${trimmed}` }]);

    const res = executeArabicCyberCommand({
      rawCommand: trimmed,
      state: warfareState,
      role: session.role,
      locationId: session.locationId,
      actorName: session.displayName,
      nowMs,
    });

    if (res.outputLines.length > 0) {
      appendLocalLogs(res.outputLines);
    }

    if (res.stateChanged && res.nextState) {
      setWarfareState(res.nextState);
      await saveCyberWarfareState(res.nextState);
    }

    if (res.openedBattleLocationId) {
      setSelectedMapLocId(res.openedBattleLocationId);
      setMobileTab('hunt');
    }

    if (res.unlockPhonesTriggered && onRestorePhonesGrid) {
      onRestorePhonesGrid();
    }
  };

  // Compromised nodes available for Police impersonation (isolated when on seized device)
  const compromisedHackerLocs = useMemo(
    () =>
      warfareState.hackerLocations.filter((loc) => {
        if (loc.role === 'police') return false;
        const isComp =
          Boolean(loc.compromised) ||
          (warfareState.compromisedHackerAccountIds ?? []).includes(loc.id);
        if (!isComp) return false;
        if (seizedDevice) return loc.id === session.locationId;
        return true;
      }),
    [warfareState.hackerLocations, warfareState.compromisedHackerAccountIds, seizedDevice, session.locationId]
  );

  useEffect(() => {
    if (compromisedHackerLocs.length > 0 && !hijackNodeId) {
      setHijackNodeId(compromisedHackerLocs[0].id);
    }
  }, [compromisedHackerLocs, hijackNodeId]);

  const canSendInHackerChat =
    session.role === 'admin' ||
    (session.role === 'hacker' && !hackerLockRemaining) ||
    (session.role === 'police' && compromisedHackerLocs.length > 0 && !policeLockRemaining);

  const handleSendHackerChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = chatInput.trim();
    if (!cleanText || !canSendInHackerChat) return;

    let alias = session.hackerName;
    let hijackedId: string | undefined;

    if (session.role === 'police') {
      const target =
        compromisedHackerLocs.find((l) => l.id === hijackNodeId) ?? compromisedHackerLocs[0];
      if (!target) return;
      alias = `${target.hackerName} [مسيطر عليه]`;
      hijackedId = target.id;
    } else if (session.role === 'admin') {
      alias = 'ADMIN_OVERWATCH';
    }

    setChatInput('');
    const nextChat = await appendCyberChatMessage({
      senderAlias: alias,
      senderRole: session.role,
      text: cleanText,
      hijackedFromId: hijackedId,
    });
    setChatMessages(nextChat);
  };

  const handleExitApp = (targetFn: () => void) => {
    if (session.role === 'police' || session.role === 'hacker') {
      void clearCyberPresence(session.role, session.locationId);
    }
    targetFn();
  };

  if (!phonesHacked) {
    return (
      <div className="min-h-[100dvh] bg-[#020503] text-[#4ade80] flex items-center justify-center p-4 pb-[max(16px,env(safe-area-inset-bottom))] relative">
        <div className="max-w-md w-full border border-[#22c55e]/40 bg-[#040B06] p-6 text-center space-y-4">
          <Lock className="w-10 h-10 text-[#4ade80] mx-auto" />
          <h2 className="text-lg font-black text-white">انتهى حدث التهكير وتم إغلاق الطرفية</h2>
          <p className="text-xs text-slate-400">
            تم إيقاف وضع التهكير وعادت أنظمة المدينة للعمل بشكل طبيعي.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="w-full min-h-[44px] bg-[#22c55e] text-slate-950 font-black text-xs"
          >
            العودة للنظام
          </button>
        </div>
      </div>
    );
  }

  const restoredCount = CYBER_SYSTEM_ORDER.filter(
    (id) => warfareState.systems[id]?.status === 'restored'
  ).length;
  const effectiveMapUrl = cityMapUrl?.trim() ? cityMapUrl.trim() : CITY_MAP_IMAGE_URL;

  const roleInfo =
    session.role === 'police'
      ? { label: seizedDevice ? 'الشرطة (جهاز هكر معزول)' : 'الشرطة (مهاجم)', cls: 'text-sky-300 border-sky-400/50 bg-sky-500/15' }
      : session.role === 'hacker'
        ? { label: 'الهكر (مدافع)', cls: 'text-emerald-300 border-emerald-400/50 bg-emerald-500/15' }
        : { label: 'الأدمن (مراقبة)', cls: 'text-violet-300 border-violet-400/50 bg-violet-500/15' };

  if (isDesktop) {
    return (
      <>
        <HackerDesktopWorkspace
          cityName={cityName}
          effectiveMapUrl={effectiveMapUrl}
          session={session}
          warfareState={warfareState}
          chatMessages={chatMessages}
          logs={logs}
          commandInput={commandInput}
          cmdHistory={cmdHistory}
          historyIndex={historyIndex}
          nowMs={nowMs}
          policePresent={policePresent}
          hackerPresent={hackerPresent}
          bothSidesPresent={bothSidesPresent}
          policeLockRemaining={policeLockRemaining}
          hackerLockRemaining={hackerLockRemaining}
          isMySideLocked={isMySideLocked}
          myLockCountdown={myLockCountdown}
          seizedDevice={seizedDevice}
          visibleMapLocations={visibleMapLocations}
          selectedLoc={selectedLoc}
          activeHunt={activeHunt}
          isHuntRoundActive={isHuntRoundActive}
          roundSecondsLeft={roundSecondsLeft}
          roundSubmitting={roundSubmitting}
          actionFeedback={actionFeedback}
          restoredCount={restoredCount}
          compromisedHackerLocs={compromisedHackerLocs}
          hijackNodeId={hijackNodeId}
          canSendInHackerChat={canSendInHackerChat}
          chatInput={chatInput}
          quickCliExamples={QUICK_CLI_EXAMPLES}
          onSetCommandInput={setCommandInput}
          onSetHistoryIndex={setHistoryIndex}
          onRunCommand={(cmd) => void handleRunCommand(cmd)}
          onSelectMapLoc={(id) => setSelectedMapLocId(id)}
          onStartCircleHunt={(locId) => void handleStartCircleHunt(locId)}
          onWinCircleRound={(winner) => void commitRoundWinner(winner)}
          onOpenSystemPuzzle={(systemId, mode) => setPuzzleModal({ systemId, mode })}
          onSetHijackNodeId={setHijackNodeId}
          onSetChatInput={setChatInput}
          onSendHackerChat={(e) => void handleSendHackerChat(e)}
          onSwitchSession={() => handleExitApp(onSwitchSession)}
          onBack={() => handleExitApp(onBack)}
        />
        {puzzleModal && (
          <SystemPuzzleModal
            system={warfareState.systems[puzzleModal.systemId]}
            mode={puzzleModal.mode}
            onClose={() => setPuzzleModal(null)}
            onSolved={(sysId) => void handleSystemPuzzleSolved(sysId)}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#020503] text-slate-100 flex flex-col relative overflow-x-hidden">
      <div className="fixed inset-0 hacker-pixel-grid opacity-45 pointer-events-none" />

      {/* Compact Sticky Top Header (Never overflows on narrow phones) */}
      <header className="sticky top-0 z-30 border-b border-[#22c55e]/35 bg-[#040B06]/95 backdrop-blur-md px-3 sm:px-5 py-2.5 shrink-0">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 border border-[#22c55e]/60 bg-[#06180B] flex items-center justify-center shrink-0">
              <Terminal className="w-4 h-4 text-[#4ade80]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-xs sm:text-sm font-black text-white truncate">
                  جهاز فك التهكير — {cityName}
                </h1>
                <span className={`px-2 py-0.5 border text-[10px] font-bold whitespace-nowrap ${roleInfo.cls}`}>
                  {roleInfo.label}
                </span>
              </div>
              <p className="text-[10.5px] font-mono-tabular text-[#86efac]/85 truncate">
                {session.hackerName} • {session.ip} • المستعاد: {restoredCount}/6
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleExitApp(onSwitchSession)}
              className="min-h-[44px] px-2.5 sm:px-3 border border-[#22c55e]/35 bg-[#051409] hover:bg-[#092410] text-[11px] font-bold text-[#86efac] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>تبديل</span>
            </button>
            <button
              type="button"
              onClick={() => handleExitApp(onBack)}
              className="min-h-[44px] px-2.5 sm:px-3 border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] font-bold text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              <span>رجوع</span>
            </button>
          </div>
        </div>
      </header>

      {/* Penalty Lockout / Feedback Status Strip */}
      {(isMySideLocked || policeLockRemaining || hackerLockRemaining || actionFeedback) && (
        <div className="relative z-20 shrink-0 border-b border-[#22c55e]/25 bg-[#040D07]/95 px-3 sm:px-5 py-2 space-y-1.5">
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            {(policeLockRemaining || hackerLockRemaining) && (
              <div className="flex flex-wrap items-center gap-2">
                {policeLockRemaining && (
                  <span className="px-2.5 py-1 border border-rose-500/60 bg-rose-950/60 text-rose-200 font-mono-tabular font-black inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-rose-400" />
                    <span>تقييد الشرطة: {policeLockRemaining}</span>
                  </span>
                )}
                {hackerLockRemaining && (
                  <span className="px-2.5 py-1 border border-amber-500/60 bg-amber-950/60 text-amber-200 font-mono-tabular font-black inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>تقييد الهكر: {hackerLockRemaining}</span>
                  </span>
                )}
              </div>
            )}

            {actionFeedback && (
              <p className="text-xs font-bold text-[#86efac] flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-[#4ade80] shrink-0" />
                <span>{actionFeedback}</span>
              </p>
            )}
          </div>
        </div>
      )}

      {/* Main Responsive Workspace (Bottom-padded on mobile so fixed nav never covers anything) */}
      <main className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto p-3 sm:p-4 lg:p-5 pb-[calc(82px+env(safe-area-inset-bottom))] lg:pb-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* COLUMN A: Circle Hunt Radar Map & Attacker-vs-Defender Mini-Games */}
        <section
          className={`${
            mobileTab === 'hunt' ? 'block' : 'hidden lg:block'
          } lg:col-span-6 space-y-4`}
        >
          {/* Dual-Presence Gate Bar */}
          <div className="border border-[#22c55e]/40 bg-[#030A05]/95 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-black text-white">
                <Users className="w-4 h-4 text-[#4ade80]" />
                <span>حالة التواجد للمواجهة المباشرة</span>
              </div>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 border whitespace-nowrap ${
                  bothSidesPresent
                    ? 'border-emerald-400/60 bg-emerald-950/50 text-emerald-300'
                    : 'border-amber-400/50 bg-amber-950/40 text-amber-200'
                }`}
              >
                {bothSidesPresent ? 'الطرفان متصلان — جاهز للعب' : 'بانتظار دخول الطرف الآخر'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div
                className={`p-2 border ${
                  policePresent
                    ? 'border-sky-400/55 bg-sky-950/35 text-sky-200'
                    : 'border-white/10 bg-black/40 text-slate-400'
                }`}
              >
                <p className="font-black">فريق الشرطة</p>
                <p className="text-[11px] truncate">
                  {policePresent
                    ? `متصل (${warfareState.presence?.police?.alias || 'وحدة الأمن'})`
                    : 'غير متصل بالطرفية'}
                </p>
              </div>
              <div
                className={`p-2 border ${
                  hackerPresent
                    ? 'border-emerald-400/55 bg-emerald-950/35 text-emerald-200'
                    : 'border-white/10 bg-black/40 text-slate-400'
                }`}
              >
                <p className="font-black">فريق الهكر</p>
                <p className="text-[11px] truncate">
                  {hackerPresent
                    ? `متصل (${warfareState.presence?.hacker?.alias || 'عقدة مظلمة'})`
                    : 'غير متصل بالطرفية'}
                </p>
              </div>
            </div>

            {seizedDevice && (
              <div className="p-2.5 border border-amber-400/45 bg-amber-950/35 text-[11px] font-bold text-amber-200 flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0 text-amber-300" />
                <span>
                  عزل الجهاز نشط: تُعرض بيانات وموقع هذا الجهاز فقط ({session.hackerName}) دون كشف بقية الأوكار.
                </span>
              </div>
            )}
          </div>

          {/* Radar Search Circle Map */}
          <div className="border border-[#22c55e]/45 bg-[#030A05]/95 overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-[#22c55e]/30 bg-[#051309] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black text-[#4ade80]">
                <Crosshair className="w-4 h-4" />
                <span>رادار الخريطة ونظام الدائرة</span>
              </div>
              <span className="text-[11px] font-mono-tabular text-[#86efac]">
                {activeHunt
                  ? `القطر: ${activeHunt.circleRadiusPct}%`
                  : `${visibleMapLocations.length} عقدة ظاهرة`}
              </span>
            </div>

            <HackerLocationsMapViewport
              mapUrl={effectiveMapUrl}
              locations={visibleMapLocations}
              selectedLocationId={selectedLoc?.id}
              onSelectLocation={(loc) => setSelectedMapLocId(loc.id)}
              activeHunt={activeHunt}
              variant="cyber"
              viewportHeightClass="h-[270px] sm:h-[320px]"
            />

            {/* Selected Node Summary (Strictly isolated when Police entered a hacker device) */}
            {selectedLoc && (
              <div className="p-3 border-t border-[#22c55e]/25 bg-[#040E07] space-y-2">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="min-w-0">
                    <p className="text-xs font-black text-white truncate">
                      {selectedLoc.hackerName}
                    </p>
                    <p className="text-[11px] font-mono-tabular text-[#4ade80]">
                      IP: {selectedLoc.ip} • ({selectedLoc.x}%, {selectedLoc.y}%)
                      {selectedLoc.compromised ? ' • تم الكشف والسيطرة' : ''}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  ملاحظة الجهاز: {selectedLoc.raidNote || 'عقدة نشطة في الشبكة.'}
                </p>
              </div>
            )}

            {/* Active Hunt Mini-Game OR Start New Circle Hunt Button */}
            <div className="p-3 border-t border-[#22c55e]/30 bg-[#041007]">
              {isHuntRoundActive && activeHunt ? (
                <CircleRoundMiniGame
                  hunt={activeHunt}
                  role={session.role}
                  isMySideLocked={isMySideLocked}
                  roundSecondsLeft={roundSecondsLeft}
                  submitting={roundSubmitting}
                  onWinRound={() =>
                    void commitRoundWinner(
                      session.role === 'hacker' ? 'hacker' : 'police'
                    )
                  }
                />
              ) : (
                <div className="space-y-2.5">
                  {activeHunt && activeHunt.status === 'revealed' && (
                    <div className="p-3 border border-emerald-400/55 bg-emerald-950/35 text-xs font-bold text-emerald-200 space-y-1">
                      <p className="text-white font-black">
                        تم كشف الوكر بنجاح: {activeHunt.targetName}
                      </p>
                      <p className="font-mono-tabular text-[11px] text-emerald-300">
                        IP: {activeHunt.targetIp} — تم فتح حسابه في تبويب الشات وتقييد الهكر 01:00 دقيقة.
                      </p>
                    </div>
                  )}

                  {activeHunt && activeHunt.status === 'signal_lost' && (
                    <div className="p-3 border border-rose-500/50 bg-rose-950/35 text-xs font-bold text-rose-200">
                      توسعت دائرة البحث وضاعت الإشارة! حُظرت أوامر الشرطة لمدة 01:00 دقيقة.
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isMySideLocked || !bothSidesPresent}
                    onClick={() =>
                      void handleStartCircleHunt(
                        seizedDevice ? session.locationId : undefined
                      )
                    }
                    className="w-full min-h-[46px] px-4 bg-[#22c55e] hover:bg-[#4ade80] disabled:opacity-45 text-[#020603] text-xs font-black flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <Crosshair className="w-4 h-4 shrink-0" />
                    <span>
                      {!bothSidesPresent
                        ? !hackerPresent
                          ? 'بانتظار دخول طرف الهكر للبدء'
                          : 'بانتظار دخول طرف الشرطة للبدء'
                        : isMySideLocked
                          ? `مقيد مؤقتاً (${myLockCountdown})`
                          : activeHunt
                            ? 'بدء جولة دائرة بحث جديدة'
                            : 'بدء مواجهة الدائرة (مهاجم ومدافع)'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* COLUMN B: 6 Independent Systems + Interactive Puzzles + Hacker Chat + Simplified CLI */}
        <section className="lg:col-span-6 space-y-4">
          {/* 6 Independent Systems (Interactive Puzzle-First) */}
          <div
            className={`${
              mobileTab === 'systems' ? 'block' : 'hidden lg:block'
            } border border-[#22c55e]/35 bg-[#030A05]/95 p-3.5 sm:p-4 space-y-3`}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#4ade80]" />
                <h2 className="text-xs sm:text-sm font-black text-white">
                  الأنظمة الـ 6 المستقلة (ألغاز فورية)
                </h2>
              </div>
              <span className="px-2 py-0.5 border border-[#22c55e]/40 bg-[#05160A] text-[11px] font-mono-tabular font-bold text-[#86efac]">
                {restoredCount} / 6 مستعاد
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CYBER_SYSTEM_ORDER.map((sysId: CyberSystemId) => {
                const sys = warfareState.systems[sysId];
                const isRestored = sys.status === 'restored';
                const canPoliceRestore =
                  !isRestored &&
                  (session.role === 'police' || session.role === 'admin') &&
                  !isMySideLocked;
                const canHackerSabotage =
                  isRestored &&
                  (session.role === 'hacker' || session.role === 'admin') &&
                  !isMySideLocked;

                return (
                  <div
                    key={sysId}
                    className={`p-3 border space-y-2.5 ${
                      isRestored
                        ? 'border-emerald-500/50 bg-emerald-950/25'
                        : 'border-rose-500/40 bg-rose-950/15'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-white truncate">
                        {sys.id}
                      </span>
                      {isRestored ? (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-300 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>يعمل</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-rose-300 shrink-0">
                          <Lock className="w-3.5 h-3.5" />
                          <span>مخترق</span>
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-300 truncate">{sys.label}</p>

                    {canPoliceRestore && (
                      <button
                        type="button"
                        onClick={() => setPuzzleModal({ systemId: sys.id, mode: 'restore' })}
                        className="w-full min-h-[44px] px-3 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Unlock className="w-3.5 h-3.5 shrink-0" />
                        <span>حل اللغز واستعادة النظام</span>
                      </button>
                    )}

                    {canHackerSabotage && (
                      <button
                        type="button"
                        onClick={() => setPuzzleModal({ systemId: sys.id, mode: 'sabotage' })}
                        className="w-full min-h-[44px] px-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        <span>إعادة تشفير وتعطيل</span>
                      </button>
                    )}

                    {isMySideLocked && (
                      <p className="text-[10.5px] font-mono-tabular text-rose-300 font-bold text-center py-1">
                        مقيد مؤقتاً ({myLockCountdown})
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Hacker Chat Panel */}
          <div
            className={`${
              mobileTab === 'hacker_chat' ? 'flex' : 'hidden lg:flex'
            } flex-col border border-[#22c55e]/45 bg-[#030A05]/95`}
          >
            <div className="px-3.5 py-2.5 border-b border-[#22c55e]/30 bg-[#051309] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black text-[#4ade80]">
                <Radio className="w-4 h-4" />
                <span>شات الهاكرز السري</span>
              </div>
              <span className="text-[10px] font-mono-tabular text-[#86efac]/75">
                {compromisedHackerLocs.length > 0 && session.role === 'police'
                  ? 'حساب مسيطر عليه متاح'
                  : 'قناة مشفرة'}
              </span>
            </div>

            <div className="h-[230px] overflow-y-auto p-3 space-y-2 bg-[#020503] text-xs">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-2.5 border ${
                    msg.systemEvent
                      ? 'border-amber-500/35 bg-amber-950/20 text-amber-200'
                      : msg.hijackedFromId
                        ? 'border-sky-500/45 bg-sky-950/25 text-sky-100'
                        : 'border-[#22c55e]/30 bg-[#041007] text-[#86efac]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular mb-1">
                    <span className="font-bold text-white">{msg.senderAlias}</span>
                    <span className="text-slate-400">{msg.createdAt.slice(11, 19)}</span>
                  </div>
                  <p className="leading-relaxed break-words">{msg.text}</p>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <div className="p-2.5 border-t border-[#22c55e]/30 bg-[#040E07] space-y-2">
              {session.role === 'police' && compromisedHackerLocs.length === 0 && (
                <p className="text-[11px] text-amber-300 leading-relaxed flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    اكشف موقع هكر بتضييق الدائرة حتى 8% للسيطرة على حسابه وإرسال رسائل هنا.
                  </span>
                </p>
              )}

              {session.role === 'police' && compromisedHackerLocs.length > 0 && (
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="text-sky-300 font-bold shrink-0">بهوية:</span>
                  <select
                    value={hijackNodeId}
                    onChange={(e) => setHijackNodeId(e.target.value)}
                    className="flex-1 min-h-[40px] px-2.5 py-1.5 bg-[#020503] border border-sky-500/45 text-xs text-sky-200"
                  >
                    {compromisedHackerLocs.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.hackerName} ({loc.ip})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <form onSubmit={handleSendHackerChat} className="flex items-center gap-2">
                <input
                  type="text"
                  disabled={!canSendInHackerChat}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={
                    isMySideLocked
                      ? `الإرسال موقوف (${myLockCountdown})...`
                      : canSendInHackerChat
                        ? 'اكتب رسالة في شات الهاكرز...'
                        : 'اكشف وكر هكر أولاً لتفعيل الإرسال...'
                  }
                  className="flex-1 min-w-0 min-h-[44px] px-3 py-2 bg-[#020503] border border-[#22c55e]/40 text-xs text-[#4ade80] placeholder:text-[#22c55e]/45 disabled:opacity-50 focus:outline-none focus:border-[#4ade80]"
                />
                <button
                  type="submit"
                  disabled={!canSendInHackerChat || !chatInput.trim()}
                  className="min-h-[44px] px-3.5 bg-[#22c55e] hover:bg-[#4ade80] disabled:opacity-40 text-[#020603] text-xs font-black inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>إرسال</span>
                </button>
              </form>
            </div>
          </div>

          {/* Simplified Arabic Terminal CLI + Quick Command Guide */}
          <div
            className={`${
              mobileTab === 'terminal' ? 'flex' : 'hidden lg:flex'
            } flex-col border border-[#22c55e]/40 bg-[#030A05]/95`}
          >
            <div className="px-3.5 py-2.5 border-b border-[#22c55e]/30 bg-[#051309] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black text-[#4ade80]">
                <Code2 className="w-4 h-4" />
                <span>الطرفية العربية المبسطة</span>
              </div>
              <span className="text-[10px] font-mono-tabular text-[#86efac]/75">
                أوامر مختصرة
              </span>
            </div>

            <div className="p-2.5 border-b border-[#22c55e]/20 bg-[#030C06] grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {QUICK_CLI_EXAMPLES.map((item) => (
                <div
                  key={item.syntax}
                  className="p-2 border border-[#22c55e]/25 bg-[#041007] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-white truncate">{item.title}</p>
                    <p className="text-[10px] font-mono-tabular text-[#4ade80] truncate">
                      {item.syntax}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        void copyTextToClipboard(item.syntax);
                        setCopiedKey(item.syntax);
                        window.setTimeout(() => setCopiedKey(null), 1200);
                      }}
                      className="min-h-[36px] px-2 border border-slate-700 bg-slate-900 text-[10px] font-bold text-slate-200 inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copiedKey === item.syntax ? 'نُسخ' : 'نسخ'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.autoRun) {
                          void handleRunCommand(item.syntax);
                        } else {
                          setCommandInput(item.syntax);
                        }
                      }}
                      className="min-h-[36px] px-2.5 border border-[#22c55e]/50 bg-[#082410] text-[10px] font-bold text-[#86efac]"
                    >
                      {item.autoRun ? 'تشغيل' : 'إدراج'}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="h-[200px] overflow-y-auto p-3 space-y-1.5 font-mono-tabular text-xs bg-[#020603]">
              {logs.map((entry) => {
                const cls =
                  entry.type === 'input'
                    ? 'text-white font-bold bg-white/[0.04] px-2 py-1 border-r-2 border-[#4ade80]'
                    : entry.type === 'success'
                      ? 'text-[#4ade80]'
                      : entry.type === 'warning'
                        ? 'text-amber-300'
                        : entry.type === 'error'
                          ? 'text-rose-400 font-bold'
                          : entry.type === 'code'
                            ? 'text-sky-300 font-bold pt-1'
                            : 'text-[#86efac]/90';
                return (
                  <div key={entry.id} className={`leading-relaxed break-words ${cls}`}>
                    {entry.text}
                  </div>
                );
              })}
              <div ref={logsEndRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleRunCommand(commandInput);
              }}
              className="p-2.5 border-t border-[#22c55e]/35 bg-[#040E07] flex items-center gap-2"
            >
              <input
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp' && cmdHistory.length > 0) {
                    e.preventDefault();
                    const nextIdx = Math.min(cmdHistory.length - 1, historyIndex + 1);
                    setHistoryIndex(nextIdx);
                    setCommandInput(cmdHistory[nextIdx]);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    if (historyIndex <= 0) {
                      setHistoryIndex(-1);
                      setCommandInput('');
                    } else {
                      const nextIdx = historyIndex - 1;
                      setHistoryIndex(nextIdx);
                      setCommandInput(cmdHistory[nextIdx]);
                    }
                  }
                }}
                placeholder='اكتب أمراً مثل: افحص_النظام أو فحص_سجل'
                className="flex-1 min-w-0 min-h-[44px] px-3 py-2 bg-[#020503] border border-[#22c55e]/40 text-xs font-mono-tabular text-[#4ade80] placeholder:text-[#22c55e]/45 focus:outline-none focus:border-[#4ade80]"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 bg-[#22c55e] hover:bg-[#4ade80] text-[#020603] text-xs font-black inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                <span>تنفيذ</span>
              </button>
            </form>
          </div>
        </section>
      </main>

      {/* Mobile Fixed Thumb-Zone Bottom Navigation (< lg) */}
      <nav
        aria-label="التنقل السريع"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#22c55e]/40 bg-[#030A05]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 gap-1 p-1.5">
          {(
            [
              {
                id: 'hunt',
                label: isHuntRoundActive ? 'المواجهة!' : 'المواجهة',
                icon: <Crosshair className="w-4 h-4 shrink-0" />,
              },
              {
                id: 'systems',
                label: `الأنظمة (${restoredCount}/6)`,
                icon: <Cpu className="w-4 h-4 shrink-0" />,
              },
              {
                id: 'hacker_chat',
                label: 'الشات',
                icon: <MessageSquare className="w-4 h-4 shrink-0" />,
              },
              {
                id: 'terminal',
                label: 'الطرفية',
                icon: <Terminal className="w-4 h-4 shrink-0" />,
              },
            ] as { id: MobileTabId; label: string; icon: React.ReactNode }[]
          ).map((tab) => {
            const active = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobileTab(tab.id)}
                className={`min-h-[48px] px-1.5 py-1.5 border flex flex-col items-center justify-center gap-1 text-[10.5px] font-black transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#22c55e] border-[#4ade80] text-[#020603]'
                    : 'bg-[#051208] border-[#22c55e]/25 text-[#86efac]'
                }`}
              >
                {tab.icon}
                <span className="truncate max-w-full">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Interactive System Restore / Sabotage Puzzle Modal */}
      {puzzleModal && (
        <SystemPuzzleModal
          system={warfareState.systems[puzzleModal.systemId]}
          mode={puzzleModal.mode}
          onClose={() => setPuzzleModal(null)}
          onSolved={(sysId) => void handleSystemPuzzleSolved(sysId)}
        />
      )}
    </div>
  );
};
