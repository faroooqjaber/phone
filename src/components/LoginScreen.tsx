import React, { useState } from 'react';
import {
  Lock,
  User,
  LogIn,
  Smartphone,
  Terminal,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import { AgencyType } from '../types/mdt';
import { CityEmblem } from './CityEmblem';
import { CityLogo } from './CityLogo';
import { loadCachedCyberWarfareState } from '../services/cyberWarfareService';

type MdtSectorAgency = 'police' | 'justice' | 'health';

interface LoginScreenProps {
  cityName: string;
  cityLogoUrl?: string;
  phonesHacked?: boolean;
  onLogin: (agency: AgencyType, username: string, password: string) => string | null;
  onBackToPhone?: () => void;
  onOpenHackerTerminal?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  cityName,
  cityLogoUrl,
  phonesHacked = false,
  onLogin,
  onBackToPhone,
  onOpenHackerTerminal,
}) => {
  const [selectedAgency, setSelectedAgency] = useState<MdtSectorAgency>('police');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const cyberState = phonesHacked ? loadCachedCyberWarfareState() : null;
  const agencyToCyberId: Record<MdtSectorAgency, 'MDT_الشرطة' | 'MDT_العدل' | 'MDT_الصحة'> = {
    police: 'MDT_الشرطة',
    justice: 'MDT_العدل',
    health: 'MDT_الصحة',
  };
  const selectedSectorKey = agencyToCyberId[selectedAgency];
  const isSelectedSectorBreached = Boolean(
    phonesHacked && cyberState?.systems?.[selectedSectorKey]?.status !== 'restored'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isSelectedSectorBreached) {
      setError(
        `نظام ${selectedSectorKey} مخترق حالياً! يرجى فك التشفير واستعادته أولاً عبر جهاز فك التهكير والمواجهة.`
      );
      return;
    }
    if (!username.trim() || !password) {
      setError('يرجى إدخال الرقم الوطني وكلمة السر الموحدة.');
      return;
    }
    const err = onLogin(selectedAgency, username.trim(), password);
    if (err) {
      setError(err);
    }
  };

  const agencyTheme = {
    police: {
      title: 'وزارة الداخلية - الشرطة',
      subtitle: 'بوابة العمليات الميدانية وإدارة البلاغات والدوريات',
      accentBtn: 'bg-blue-600 hover:bg-blue-500 focus-visible:ring-blue-500',
      ring: 'focus:border-blue-500',
      glow: 'from-blue-600/15 via-transparent to-transparent',
    },
    justice: {
      title: 'وزارة العدل - القضاء',
      subtitle: 'البوابة القضائية لإصدار الأحكام والمذكرات وإدارة السجلات المدنية',
      accentBtn: 'bg-amber-600 hover:bg-amber-500 focus-visible:ring-amber-500',
      ring: 'focus:border-amber-500',
      glow: 'from-amber-600/15 via-transparent to-transparent',
    },
    health: {
      title: 'وزارة الصحة - الإسعاف والطوارئ',
      subtitle: 'بوابة الطوارئ الطبية، البلاغات الإسعافية، والتقارير الصحية وكشف المسعفين',
      accentBtn: 'bg-emerald-600 hover:bg-emerald-500 focus-visible:ring-emerald-500',
      ring: 'focus:border-emerald-500',
      glow: 'from-emerald-600/15 via-transparent to-transparent',
    },
  }[selectedAgency];

  return (
    <div className="flex-1 max-w-full bg-[#070B14] text-slate-100 flex flex-col justify-between relative overflow-x-hidden">
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${agencyTheme.glow}`}
      />

      {/* Top Bar with Back-to-Phone */}
      <header className="w-full px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0B101D]/90 backdrop-blur-md z-10">
        <div className="flex items-center gap-2.5 min-w-0">
          <CityLogo
            logoUrl={cityLogoUrl}
            cityName={cityName}
            size={36}
            fallbackVariant="mdt"
            roundedClass="rounded-lg"
          />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-100 truncate">{cityName}</p>
            <p className="text-[11px] sm:text-xs text-slate-400 truncate">
              محطة البيانات المتنقلة المركزية (MDT Tablet)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {phonesHacked && onOpenHackerTerminal && (
            <button
              type="button"
              onClick={onOpenHackerTerminal}
              className="flex items-center gap-1.5 px-3.5 min-h-[40px] sm:min-h-0 py-2 rounded-xl border border-emerald-500/50 bg-emerald-950/70 text-emerald-300 hover:bg-emerald-900/70 text-xs font-bold transition-colors whitespace-nowrap"
            >
              <Terminal className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>جهاز فك التهكير</span>
            </button>
          )}
          {onBackToPhone && (
            <button
              type="button"
              onClick={onBackToPhone}
              className="flex items-center gap-1.5 px-3.5 min-h-[40px] sm:min-h-0 py-2 rounded-xl border border-slate-700/80 bg-[#111827] text-slate-200 hover:bg-slate-800 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Smartphone className="w-4 h-4 shrink-0 text-blue-400" />
              <span>العودة للهاتف</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Centered Auth Card */}
      <main className="flex-1 flex items-center justify-center px-3 py-6 sm:p-8 z-10">
        <div className="w-full max-w-2xl">
          <div className="text-center mb-5 sm:mb-6">
            <div className="inline-flex items-center justify-center mb-3 p-3 rounded-2xl bg-[#111827]/90 border border-slate-800 shadow-lg">
              <CityEmblem variant={selectedAgency} size={52} />
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight">
              {cityName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1.5 px-2">{agencyTheme.subtitle}</p>
          </div>

          <div className="rounded-2xl bg-[#0F1624]/95 backdrop-blur-xl border border-slate-800/90 shadow-2xl p-4 sm:p-8">
            {/* Agency Switcher: Strictly Police, Justice, Health */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 mb-5 sm:mb-6">
              <button
                type="button"
                onClick={() => {
                  setSelectedAgency('police');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 px-3 min-h-[44px] py-3 rounded-xl border text-xs sm:text-sm font-semibold transition-all ${
                  selectedAgency === 'police'
                    ? 'bg-blue-600/15 border-blue-500 text-blue-300 shadow-sm'
                    : 'bg-[#090E1A] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <CityEmblem variant="police" size={20} className="shrink-0" />
                <span className="whitespace-nowrap">الأمن العام (الشرطة)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedAgency('justice');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 px-3 min-h-[44px] py-3 rounded-xl border text-xs sm:text-sm font-semibold transition-all ${
                  selectedAgency === 'justice'
                    ? 'bg-amber-600/15 border-amber-500 text-amber-300 shadow-sm'
                    : 'bg-[#090E1A] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <CityEmblem variant="justice" size={20} className="shrink-0" />
                <span className="whitespace-nowrap">وزارة العدل (القضاء)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedAgency('health');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 px-3 min-h-[44px] py-3 rounded-xl border text-xs sm:text-sm font-semibold transition-all ${
                  selectedAgency === 'health'
                    ? 'bg-emerald-600/15 border-emerald-500 text-emerald-300 shadow-sm'
                    : 'bg-[#090E1A] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <CityEmblem variant="health" size={20} className="shrink-0" />
                <span className="whitespace-nowrap">وزارة الصحة (EMS)</span>
              </button>
            </div>

            {phonesHacked && (
              <div
                className={`mb-5 p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isSelectedSectorBreached
                    ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
                    : 'bg-sky-950/35 border-sky-500/40 text-sky-200'
                }`}
              >
                <div className="flex items-start gap-2.5 text-xs">
                  {isSelectedSectorBreached ? (
                    <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-bold">
                      {isSelectedSectorBreached
                        ? `نظام ${selectedSectorKey} مخترق ومعطّل حالياً`
                        : `تمت استعادة ${selectedSectorKey} بنجاح — الدخول متاح`}
                    </p>
                    <p className="text-[11px] opacity-80 mt-0.5">
                      كل قطاع من MDT_الشرطة و MDT_العدل و MDT_الصحة يُستعاد بشكل مستقل من جهاز فك التهكير.
                    </p>
                  </div>
                </div>
                {onOpenHackerTerminal && (
                  <button
                    type="button"
                    onClick={onOpenHackerTerminal}
                    className="min-h-[38px] px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>فتح جهاز فك التهكير</span>
                  </button>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  الرقم الوطني (اسم المستخدم الموحد — 6 أرقام)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={username}
                    onChange={(e) => setUsername(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="أدخل الرقم الوطني المكون من 6 أرقام"
                    dir="ltr"
                    className={`w-full min-h-[44px] pr-10 pl-4 py-2.5 rounded-xl bg-[#090E1A] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none font-mono-tabular ${agencyTheme.ring} text-right`}
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  كلمة السر الموحدة (نفس كلمة سر الهاتف)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    className={`w-full min-h-[44px] pr-10 pl-4 py-2.5 rounded-xl bg-[#090E1A] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none ${agencyTheme.ring} text-right`}
                    autoComplete="current-password"
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className={`w-full min-h-[46px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white transition-colors focus:outline-none focus-visible:ring-2 shadow-lg ${agencyTheme.accentBtn}`}
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span className="truncate">تسجيل الدخول إلى {agencyTheme.title}</span>
              </button>
            </form>
          </div>
        </div>
      </main>

      <footer className="px-4 sm:px-6 py-3.5 text-center text-xs text-slate-500 border-t border-slate-800/60">
        {cityName} — النظام الموحد لإدارة العمليات الأمنية والقضائية والصحية
      </footer>
    </div>
  );
};
