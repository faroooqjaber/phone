import React, { useState } from 'react';
import {
  Settings2,
  Lock,
  User,
  LogIn,
  ArrowRight,
  Smartphone,
} from 'lucide-react';
import { AgencyType } from '../types/mdt';
import { CityEmblem } from './CityEmblem';
import { CityLogo } from './CityLogo';

interface LoginScreenProps {
  cityName: string;
  cityLogoUrl?: string;
  onLogin: (agency: AgencyType, username: string, password: string) => string | null;
  onBackToPhone?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  cityName,
  cityLogoUrl,
  onLogin,
  onBackToPhone,
}) => {
  const [selectedAgency, setSelectedAgency] = useState<AgencyType>('police');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const isMinistryMode = selectedAgency !== 'admin';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError(
        isMinistryMode
          ? 'يرجى إدخال الرقم الوطني وكلمة السر الموحدة.'
          : 'يرجى إدخال اسم المستخدم وكلمة المرور.'
      );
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
    },
    justice: {
      title: 'وزارة العدل - القضاء',
      subtitle: 'البوابة القضائية لإصدار الأحكام والمذكرات وإدارة السجلات المدنية',
      accentBtn: 'bg-amber-600 hover:bg-amber-500 focus-visible:ring-amber-500',
      ring: 'focus:border-amber-500',
    },
    health: {
      title: 'وزارة الصحة - الإسعاف والطوارئ',
      subtitle: 'بوابة الطوارئ الطبية، البلاغات الإسعافية، والتقارير الصحية وكشف المسعفين',
      accentBtn: 'bg-emerald-600 hover:bg-emerald-500 focus-visible:ring-emerald-500',
      ring: 'focus:border-emerald-500',
    },
    admin: {
      title: 'لوحة تحكم المسؤول العام',
      subtitle: 'إدارة إعدادات المدينة، الرمز الموحد للقيادة، الرتب، الحسابات، والبنك',
      accentBtn: 'bg-violet-600 hover:bg-violet-500 focus-visible:ring-violet-500',
      ring: 'focus:border-violet-500',
    },
  }[selectedAgency];

  return (
    <div className="flex-1 max-w-full bg-[#0B0F19] text-slate-100 flex flex-col justify-between relative overflow-x-hidden">
      {/* Top Bar with Back-to-Phone & Admin Switch */}
      <header className="w-full px-3 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0B0F19]/90 backdrop-blur-sm z-10">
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
          {onBackToPhone && (
            <button
              type="button"
              onClick={onBackToPhone}
              className="flex items-center gap-1.5 px-3 min-h-[40px] sm:min-h-0 py-2 rounded-lg border border-slate-700 bg-[#111827] text-slate-200 hover:bg-slate-800 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Smartphone className="w-4 h-4 shrink-0 text-blue-400" />
              <span>العودة للهاتف</span>
            </button>
          )}

          {selectedAgency !== 'admin' ? (
            <button
              type="button"
              onClick={() => {
                setSelectedAgency('admin');
                setUsername('');
                setPassword('');
                setError(null);
              }}
              className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 min-h-[40px] sm:min-h-0 py-2 rounded-lg border border-violet-500/40 bg-violet-600/10 text-violet-300 hover:bg-violet-600/20 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Settings2 className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">دخول مسؤول النظام (Admin)</span>
              <span className="sm:hidden">Admin</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSelectedAgency('police');
                setUsername('');
                setPassword('');
                setError(null);
              }}
              className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 min-h-[40px] sm:min-h-0 py-2 rounded-lg border border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowRight className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">العودة لبوابة الوزارات</span>
              <span className="sm:hidden">العودة</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Centered Auth Card */}
      <main className="flex-1 flex items-center justify-center px-3 py-6 sm:p-8 z-10">
        <div className="w-full max-w-2xl">
          <div className="text-center mb-5 sm:mb-6">
            <div className="inline-flex items-center justify-center mb-3">
              <CityEmblem variant={selectedAgency} size={56} />
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight">
              {cityName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1.5 px-2">{agencyTheme.subtitle}</p>
          </div>

          <div className="rounded-xl bg-[#111827] border border-slate-800 shadow-2xl p-4 sm:p-8">
            {/* Primary Agency Switcher (Police vs Justice vs Health) */}
            {selectedAgency !== 'admin' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 mb-5 sm:mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAgency('police');
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-2 px-3 min-h-[44px] py-3 rounded-lg border text-xs sm:text-sm font-semibold transition-all ${
                    selectedAgency === 'police'
                      ? 'bg-blue-600/15 border-blue-500 text-blue-300'
                      : 'bg-[#0B0F19] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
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
                  className={`flex items-center justify-center gap-2 px-3 min-h-[44px] py-3 rounded-lg border text-xs sm:text-sm font-semibold transition-all ${
                    selectedAgency === 'justice'
                      ? 'bg-amber-600/15 border-amber-500 text-amber-300'
                      : 'bg-[#0B0F19] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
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
                  className={`flex items-center justify-center gap-2 px-3 min-h-[44px] py-3 rounded-lg border text-xs sm:text-sm font-semibold transition-all ${
                    selectedAgency === 'health'
                      ? 'bg-emerald-600/15 border-emerald-500 text-emerald-300'
                      : 'bg-[#0B0F19] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <CityEmblem variant="health" size={20} className="shrink-0" />
                  <span className="whitespace-nowrap">وزارة الصحة (EMS)</span>
                </button>
              </div>
            )}

            {selectedAgency === 'admin' && (
              <div className="mb-5 sm:mb-6 pb-4 border-b border-slate-800 flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-violet-600/15 border border-violet-500/40 text-violet-300 shrink-0">
                  <Settings2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-white">
                    دخول المسؤول العام (Admin)
                  </h2>
                  <p className="text-xs text-slate-400">صلاحيات الإدارة الكاملة للنظام والمدينة</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {isMinistryMode
                    ? 'الرقم الوطني (اسم المستخدم الموحد — 6 أرقام)'
                    : 'اسم المستخدم (Username)'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode={isMinistryMode ? 'numeric' : 'text'}
                    maxLength={isMinistryMode ? 6 : 80}
                    value={username}
                    onChange={(e) =>
                      setUsername(
                        isMinistryMode ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value
                      )
                    }
                    placeholder={
                      isMinistryMode ? 'أدخل الرقم الوطني المكون من 6 أرقام' : 'أدخل اسم المستخدم'
                    }
                    dir="ltr"
                    className={`w-full min-h-[44px] pr-10 pl-4 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none ${
                      isMinistryMode ? 'font-mono-tabular ' : ''
                    }${agencyTheme.ring} text-right`}
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {isMinistryMode
                    ? 'كلمة السر الموحدة (نفس كلمة سر الهاتف)'
                    : 'كلمة المرور (Password)'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    className={`w-full min-h-[44px] pr-10 pl-4 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none ${agencyTheme.ring} text-right`}
                    autoComplete="current-password"
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className={`w-full min-h-[46px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold text-white transition-colors focus:outline-none focus-visible:ring-2 ${agencyTheme.accentBtn}`}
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
