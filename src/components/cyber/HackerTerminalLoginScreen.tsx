import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Fingerprint,
  KeyRound,
  Lock,
  Monitor,
  Power,
  ShieldAlert,
  Skull,
  Terminal,
  User,
  Wifi,
} from 'lucide-react';
import { CyberTerminalSession, CyberWarfareState, HackerLocationNode } from '../../types/cyber';
import { UserAccount } from '../../types/mdt';
import { fetchCyberWarfareStateOnce, loadCachedCyberWarfareState } from '../../services/cyberWarfareService';
import {
  getSavedWindowsWallpaperId,
  getWindowsWallpaperById,
} from '../../utils/windowsWallpapers';

interface HackerTerminalLoginScreenProps {
  cityName: string;
  phonesHacked: boolean;
  accounts: UserAccount[];
  onAuthenticated: (session: CyberTerminalSession) => void;
  onBack: () => void;
}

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

export const HackerTerminalLoginScreen: React.FC<HackerTerminalLoginScreenProps> = ({
  cityName,
  phonesHacked,
  accounts,
  onAuthenticated,
  onBack,
}) => {
  const isDesktop = useIsDesktopViewport();
  const [warfareState, setWarfareState] = useState<CyberWarfareState>(() =>
    loadCachedCyberWarfareState()
  );
  const [wallpaper] = useState(() => getWindowsWallpaperById(getSavedWindowsWallpaperId()));
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [clockTick, setClockTick] = useState(() => new Date());

  // Step 2: Node Check / Digital Fingerprint Scan
  const [pendingNode, setPendingNode] = useState<HackerLocationNode | null>(null);
  const [pendingIsAdmin, setPendingIsAdmin] = useState<UserAccount | null>(null);
  const [dualChoice, setDualChoice] = useState<'police' | 'hacker'>('police');
  const [scanStage, setScanStage] = useState<0 | 1 | 2 | 3>(0);
  const [verifiedToken, setVerifiedToken] = useState('');
  const [expectedToken, setExpectedToken] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => setClockTick(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!phonesHacked) return;
    let active = true;
    void fetchCyberWarfareStateOnce().then((loaded) => {
      if (active) setWarfareState(loaded);
    });
    return () => {
      active = false;
    };
  }, [phonesHacked]);

  if (!phonesHacked) {
    return (
      <div className="min-h-[100dvh] bg-[#020503] text-[#4ade80] font-mono-tabular flex items-center justify-center p-4 pb-[max(16px,env(safe-area-inset-bottom))] relative overflow-y-auto overflow-x-hidden">
        <div className="absolute inset-0 hacker-pixel-grid opacity-45 pointer-events-none" />
        <div className="relative z-10 w-full max-w-md border border-[#22c55e]/35 bg-[#040B06]/95 p-6 space-y-5 shadow-[0_0_40px_rgba(34,197,94,0.14)] text-center">
          <div className="w-16 h-16 mx-auto border border-[#22c55e]/45 bg-[#06180B] flex items-center justify-center">
            <Lock className="w-8 h-8 text-[#4ade80]" />
          </div>
          <div className="space-y-2">
            <h1 className="text-lg font-black text-white font-display">
              جهاز فك التهكير والمواجهة الإلكترونية مقفل حالياً
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              لا يعمل نظام البرمجة والتهكير إلا بعد تفعيل حدث «تهكير الهواتف» من قِبل المسؤول العام (الأدمن).
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="w-full min-h-[44px] px-4 py-2.5 border border-[#22c55e]/45 bg-[#071D0D] hover:bg-[#0D2E16] text-xs font-bold text-[#86efac] flex items-center justify-center gap-2 transition-colors font-sans"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى واجهة الجهاز</span>
          </button>
        </div>
      </div>
    );
  }

  const startNodeHandshake = (node: HackerLocationNode | null, adminAcc: UserAccount | null) => {
    setPendingNode(node);
    setPendingIsAdmin(adminAcc);
    setDualChoice(node?.role === 'hacker' ? 'hacker' : 'police');
    const code = String(1000 + Math.floor(Math.random() * 8999));
    setExpectedToken(code);
    setVerifiedToken('');
    setScanStage(1);

    window.setTimeout(() => setScanStage(2), 380);
    window.setTimeout(() => setScanStage(3), 760);
  };

  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setError('أدخل اسم المستخدم وكلمة المرور الخاصة بالجهاز أو الوكر المكتشف.');
      return;
    }

    const matchedAdmin = accounts.find(
      (a) =>
        a.agency === 'admin' &&
        a.active &&
        a.username.trim().toLowerCase() === cleanUser.toLowerCase() &&
        a.password === password
    );
    if (matchedAdmin) {
      startNodeHandshake(null, matchedAdmin);
      return;
    }

    const matchedNode = warfareState.hackerLocations.find(
      (loc) =>
        loc.username.trim().toLowerCase() === cleanUser.toLowerCase() &&
        loc.password === password
    );
    if (!matchedNode) {
      setError('بيانات الوصول السري غير مطابقة لأي عقدة أو جهاز مسجل على الخريطة.');
      return;
    }

    startNodeHandshake(matchedNode, null);
  };

  const handleCompleteHandshake = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (scanStage < 3) {
      setError('انتظر اكتمال فحص العقدة الرقمي...');
      return;
    }
    if (verifiedToken.trim() !== expectedToken) {
      setError(`رمز التحقق غير متطابق! أدخل رمز العقدة الظاهر: ${expectedToken}`);
      return;
    }

    if (pendingIsAdmin) {
      onAuthenticated({
        locationId: 'admin-root',
        role: 'admin',
        username: pendingIsAdmin.username,
        displayName: `${pendingIsAdmin.fullName} (الأدمن)`,
        hackerName: 'ROOT-ADMIN-CONSOLE',
        ip: '127.0.0.1',
        verifiedAt: new Date().toISOString(),
      });
      return;
    }

    if (pendingNode) {
      const resolvedRole = pendingNode.role === 'dual' ? dualChoice : pendingNode.role;
      onAuthenticated({
        locationId: pendingNode.id,
        role: resolvedRole,
        username: pendingNode.username,
        displayName: pendingNode.hackerName,
        hackerName: pendingNode.hackerName,
        ip: pendingNode.ip,
        verifiedAt: new Date().toISOString(),
      });
    }
  };

  const osTimeStr = clockTick.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const osDateStr = clockTick.toLocaleDateString('ar-SA', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  // Desktop Windows 10 / 11 Lock & Sign-In Screen (Wide Screens >= 1024px)
  if (isDesktop) {
    const activeAccountTitle =
      scanStage === 0
        ? `محطة ${cityName}`
        : pendingIsAdmin
          ? `${pendingIsAdmin.fullName}`
          : pendingNode?.hackerName || 'حساب الجهاز';

    return (
      <div
        data-testid="desktop-os-login"
        style={{ background: wallpaper.fallbackGradient }}
        className="h-[100dvh] w-full text-white flex flex-col justify-between overflow-hidden relative select-none"
      >
        {/* Calm Windows Wallpaper + Subtle Frosted Sign-In Scrim */}
        <img
          src={wallpaper.imageUrl}
          alt={wallpaper.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover scale-105 pointer-events-none"
        />
        <div className="absolute inset-0 bg-slate-950/48 backdrop-blur-xl pointer-events-none" />

        {/* Top Windows Time & Date Readout */}
        <header className="relative z-10 pt-8 px-10 flex flex-col items-center text-center pointer-events-none">
          <div className="text-6xl font-light tracking-tight font-mono-tabular text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.45)]">
            {osTimeStr}
          </div>
          <p className="mt-1.5 text-sm font-medium text-white/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
            {osDateStr}
          </p>
        </header>

        {/* Centered Windows User Avatar & Acrylic Sign-In Panel */}
        <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-4">
          <div className="w-full max-w-[390px] flex flex-col items-center">
            {/* Windows Circular User Avatar */}
            <div className="w-24 h-24 rounded-full bg-white/15 backdrop-blur-md border border-white/30 shadow-[0_16px_40px_rgba(0,0,0,0.45)] flex items-center justify-center mb-4">
              {scanStage === 0 ? (
                <User className="w-11 h-11 text-white/95 stroke-[1.6]" />
              ) : (
                <Fingerprint className="w-11 h-11 text-sky-200 stroke-[1.6]" />
              )}
            </div>

            <h1 className="text-xl font-bold text-white tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
              {activeAccountTitle}
            </h1>
            <p className="mt-1 mb-5 text-xs text-slate-200/90 text-center">
              {scanStage === 0
                ? 'أدخل اسم المستخدم وكلمة المرور لتسجيل الدخول إلى سطح المكتب'
                : 'أدخل رمز التحقق الرباعي لتأكيد فتح الجهاز'}
            </p>

            {/* Frosted Windows Sign-In Card */}
            <div className="w-full rounded-2xl bg-slate-900/72 backdrop-blur-2xl border border-white/18 p-5 shadow-[0_24px_64px_rgba(0,0,0,0.55)]">
              {scanStage === 0 ? (
                <form onSubmit={handleCredentialsSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      اسم المستخدم
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="sec_unit01 / ghost_root"
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-slate-950/75 border border-white/20 text-sm font-mono-tabular text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/25 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      كلمة المرور
                    </label>
                    <input
                      type="password"
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-slate-950/75 border border-white/20 text-sm font-mono-tabular text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/25 transition-all"
                    />
                  </div>

                  {error && (
                    <div className="p-2.5 rounded-lg border border-rose-400/50 bg-rose-950/60 text-xs text-rose-200 font-semibold">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full min-h-[44px] rounded-lg bg-[#0078D4] hover:bg-[#1a86d8] active:bg-[#006cbe] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg transition-colors"
                  >
                    <span>تسجيل الدخول</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleCompleteHandshake} className="space-y-3.5">
                  <div className="rounded-xl border border-white/15 bg-slate-950/65 p-3 space-y-1.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">العقدة:</span>
                      <span className="text-white font-bold font-mono-tabular">
                        {pendingIsAdmin ? 'ROOT_ADMIN' : pendingNode?.hackerName}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">عنوان IP:</span>
                      <span className="text-sky-300 font-mono-tabular">
                        {pendingIsAdmin ? '127.0.0.1' : pendingNode?.ip}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex items-center justify-between text-sky-300 font-bold">
                      <span>رمز التحقق السريع:</span>
                      <span className="text-base font-mono-tabular tracking-widest text-white">
                        {scanStage >= 3 ? expectedToken : '----'}
                      </span>
                    </div>
                  </div>

                  {pendingNode?.role === 'dual' && (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-200">
                        اختيار الفريق على هذه العقدة:
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setDualChoice('police')}
                          className={`min-h-[40px] px-3 rounded-lg border text-xs font-bold transition-colors ${
                            dualChoice === 'police'
                              ? 'bg-[#0078D4] border-sky-300 text-white'
                              : 'bg-slate-950/70 border-white/15 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          فريق الشرطة
                        </button>
                        <button
                          type="button"
                          onClick={() => setDualChoice('hacker')}
                          className={`min-h-[40px] px-3 rounded-lg border text-xs font-bold transition-colors ${
                            dualChoice === 'hacker'
                              ? 'bg-emerald-600 border-emerald-300 text-white'
                              : 'bg-slate-950/70 border-white/15 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          فريق الهاكرز
                        </button>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      أدخل رمز التحقق ({scanStage >= 3 ? expectedToken : '...'})
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      dir="ltr"
                      value={verifiedToken}
                      onChange={(e) => setVerifiedToken(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="----"
                      className="w-full min-h-[44px] px-4 py-2 rounded-lg bg-slate-950/75 border border-white/25 text-center text-base font-mono-tabular tracking-[0.4em] text-white focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/25"
                    />
                  </div>

                  {error && (
                    <div className="p-2.5 rounded-lg border border-rose-400/50 bg-rose-950/60 text-xs text-rose-200 font-semibold">
                      {error}
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setScanStage(0);
                        setError(null);
                      }}
                      className="min-h-[42px] px-4 rounded-lg border border-white/20 bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors"
                    >
                      تبديل
                    </button>
                    <button
                      type="submit"
                      disabled={scanStage < 3}
                      className="flex-1 min-h-[42px] rounded-lg bg-[#0078D4] hover:bg-[#1a86d8] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Monitor className="w-4 h-4" />
                      <span>فتح سطح المكتب</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </main>

        {/* Bottom Windows System Bar (Network + Power/Exit) */}
        <footer className="relative z-10 px-8 pb-6 flex items-center justify-between text-xs text-white/90">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/30 backdrop-blur-md border border-white/10">
            <Wifi className="w-4 h-4 text-sky-300" />
            <span className="font-medium">متصل بالشبكة ({cityName})</span>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-black/35 hover:bg-white/15 backdrop-blur-md border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-2 transition-colors"
            title="إغلاق والعودة"
          >
            <Power className="w-4 h-4 text-rose-300" />
            <span>إغلاق</span>
          </button>
        </footer>
      </div>
    );
  }

  // Mobile Clean Sign-in View (< 1024px)
  return (
    <div className="min-h-[100dvh] bg-[#020503] text-[#4ade80] font-mono-tabular flex flex-col justify-between p-3.5 sm:p-6 pb-[max(18px,env(safe-area-inset-bottom))] relative overflow-y-auto overflow-x-hidden">
      <div className="fixed inset-0 hacker-pixel-grid opacity-65 pointer-events-none" />
      <div className="fixed inset-0 hacker-crt-scanlines pointer-events-none" />

      <header className="relative z-10 max-w-4xl w-full mx-auto flex items-center justify-between gap-2.5 border border-[#22c55e]/35 bg-[#040D06]/90 px-3.5 py-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="w-4 h-4 text-[#4ade80] shrink-0" />
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-[#86efac] truncate">
              جهاز فك التهكير — {cityName}
            </p>
            <p className="text-[10px] text-[#22c55e]/80 truncate font-sans">
              بوابة الوصول السرية أثناء انقطاع الشبكة
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3.5 py-1.5 border border-[#22c55e]/40 bg-[#06180B] hover:bg-[#0B2914] text-xs font-bold text-[#86efac] inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap font-sans"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>رجوع</span>
        </button>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center py-4 sm:py-6">
        <div className="w-full max-w-md border-2 border-[#22c55e]/55 bg-[#030905]/95 p-5 sm:p-6 space-y-5 shadow-[0_0_50px_rgba(34,197,94,0.18)]">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 mx-auto border border-[#22c55e]/70 bg-[#05180A] flex items-center justify-center relative">
              {scanStage === 0 ? (
                <Skull className="w-8 h-8 text-[#4ade80]" />
              ) : (
                <Fingerprint className="w-8 h-8 text-[#4ade80]" />
              )}
            </div>
            <h1 className="text-lg sm:text-xl font-black text-white font-display">
              {scanStage === 0
                ? 'دخول جهاز فك التهكير السري'
                : 'تحقق العقدة والبصمة الرقمية'}
            </h1>
          </div>

          {scanStage === 0 ? (
            <form onSubmit={handleCredentialsSubmit} className="space-y-4 font-sans">
              <div className="p-3 border border-[#22c55e]/30 bg-[#041107] text-[11px] text-[#86efac]/90 leading-relaxed flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-[#4ade80] shrink-0 mt-0.5" />
                <span>
                  أدخل اسم المستخدم وكلمة المرور الخاصة بمحطة الشرطة أو الوكر المكتشف.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#86efac] mb-1.5">
                  اسم المستخدم (العقدة / الجهاز)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#22c55e]/70 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    dir="ltr"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="sec_unit01 / ghost_root"
                    className="w-full min-h-[44px] pr-10 pl-3 py-2 bg-[#020603] border border-[#22c55e]/45 text-sm font-mono-tabular text-[#4ade80] placeholder:text-[#22c55e]/40 focus:outline-none focus:border-[#4ade80]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#86efac] mb-1.5">
                  كلمة المرور السرية
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#22c55e]/70 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[44px] pr-10 pl-3 py-2 bg-[#020603] border border-[#22c55e]/45 text-sm font-mono-tabular text-[#4ade80] placeholder:text-[#22c55e]/40 focus:outline-none focus:border-[#4ade80]"
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 border border-rose-500/50 bg-rose-950/40 text-xs text-rose-300 font-bold">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] bg-[#22c55e] hover:bg-[#4ade80] text-[#020703] text-xs font-black tracking-wide flex items-center justify-center gap-2 transition-colors"
              >
                <Cpu className="w-4 h-4" />
                <span>بدء الفحص والتحقق من العقدة</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleCompleteHandshake} className="space-y-4 font-sans">
              <div className="border border-[#22c55e]/35 bg-[#041007] p-3.5 space-y-2 text-[11px] font-mono-tabular">
                <div className="flex items-center justify-between">
                  <span className="text-[#22c55e]">العقدة:</span>
                  <span className="text-white font-bold">
                    {pendingIsAdmin ? 'ROOT_ADMIN' : pendingNode?.hackerName}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#22c55e]">IP:</span>
                  <span className="text-[#86efac]">
                    {pendingIsAdmin ? '127.0.0.1' : pendingNode?.ip}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#22c55e]/20 space-y-1.5">
                  <p className="flex items-center gap-2 text-[#86efac]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#4ade80]" />
                    <span>[1/3] مطابقة مفاتيح الوصول المشفرة</span>
                  </p>
                  <p className={`flex items-center gap-2 ${scanStage >= 2 ? 'text-[#86efac]' : 'text-[#22c55e]/45'}`}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>[2/3] فحص البصمة الرقمية</span>
                  </p>
                  <p className={`flex items-center gap-2 ${scanStage >= 3 ? 'text-[#4ade80] font-bold' : 'text-[#22c55e]/45'}`}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>[3/3] رمز الوصول: {scanStage >= 3 ? expectedToken : '----'}</span>
                  </p>
                </div>
              </div>

              {pendingNode?.role === 'dual' && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#86efac]">
                    نوع الجلسة في هذه العقدة المزدوجة:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDualChoice('police')}
                      className={`min-h-[40px] px-3 py-2 border text-xs font-bold ${
                        dualChoice === 'police'
                          ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                          : 'bg-[#030A05] border-[#22c55e]/30 text-slate-400'
                      }`}
                    >
                      فريق الشرطة (فك التهكير)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDualChoice('hacker')}
                      className={`min-h-[40px] px-3 py-2 border text-xs font-bold ${
                        dualChoice === 'hacker'
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-[#030A05] border-[#22c55e]/30 text-slate-400'
                      }`}
                    >
                      فريق الهاكرز (التهكير)
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#86efac] mb-1.5">
                  أدخل رمز تحقق العقدة ({scanStage >= 3 ? expectedToken : '...'})
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  dir="ltr"
                  value={verifiedToken}
                  onChange={(e) => setVerifiedToken(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="أدخل الرمز الرباعي"
                  className="w-full min-h-[46px] px-4 py-2 bg-[#020603] border border-[#22c55e]/55 text-center text-base font-mono-tabular tracking-[0.4em] text-[#4ade80] focus:outline-none focus:border-[#4ade80]"
                />
              </div>

              {error && (
                <div className="p-3 border border-rose-500/50 bg-rose-950/40 text-xs text-rose-300 font-bold">
                  {error}
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setScanStage(0);
                    setError(null);
                  }}
                  className="min-h-[44px] px-4 border border-[#22c55e]/35 bg-[#051208] text-xs font-bold text-[#86efac]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={scanStage < 3}
                  className="flex-1 min-h-[44px] bg-[#22c55e] hover:bg-[#4ade80] disabled:opacity-50 text-[#020703] text-xs font-black flex items-center justify-center gap-2 transition-colors"
                >
                  <Terminal className="w-4 h-4" />
                  <span>فتح الطرفية الإلكترونية</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};
