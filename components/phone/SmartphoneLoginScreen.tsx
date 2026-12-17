import React, { useState } from 'react';
import {
  Lock,
  Settings2,
  LogIn,
  Hash,
  KeyRound,
  ArrowRight,
  Skull,
  Terminal,
} from 'lucide-react';

import { getWallpaperClass, getWallpaperImageUrl } from '../../utils/phoneThemes';
import { PhoneWallpaperId } from '../../types/mdt';
import { CityLogo } from '../CityLogo';

interface SmartphoneLoginScreenProps {
  cityName: string;
  cityLogoUrl?: string;
  wallpaperId?: PhoneWallpaperId;
  phonesHacked?: boolean;
  onOpenHackerTerminal?: () => void;
  onCitizenLogin: (nationalId: string, password: string) => string | null;
  onAdminLogin: (username: string, password: string) => string | null;
}

type AuthMode = 'login' | 'admin';

export const SmartphoneLoginScreen: React.FC<SmartphoneLoginScreenProps> = ({
  cityName,
  cityLogoUrl,
  wallpaperId,
  phonesHacked = false,
  onOpenHackerTerminal,
  onCitizenLogin,
  onAdminLogin,
}) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [nationalId, setNationalId] = useState('');
  const [password, setPassword] = useState('');

  // Admin fields
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');

  const [error, setError] = useState<string | null>(null);
  const wallpaperImg = getWallpaperImageUrl(wallpaperId);

  const handleCitizenSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!nationalId.trim() || !password) {
      setError('يرجى إدخال الرقم الوطني وكلمة السر.');
      return;
    }
    const err = onCitizenLogin(nationalId.trim(), password);
    if (err) setError(err);
  };

  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!adminUser.trim() || !adminPass) {
      setError('يرجى إدخال اسم المستخدم وكلمة المرور.');
      return;
    }
    const err = onAdminLogin(adminUser.trim(), adminPass);
    if (err) setError(err);
  };

  return (
    <div
      className={`flex-1 flex flex-col overflow-y-auto px-5 py-6 relative ${getWallpaperClass(
        wallpaperId
      )}`}
    >
      {wallpaperImg && (
        <img
          src={wallpaperImg}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none brightness-[0.84] contrast-[1.06]"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/38 to-black/78 pointer-events-none" />

      {/* Sleek iOS Lock/Welcome Header */}
      <div className="relative z-10 flex flex-col items-center text-center pt-5 pb-6">
        {mode === 'login' ? (
          <div className="relative w-16 h-16 rounded-[20px] bg-white/12 backdrop-blur-xl border border-white/20 flex items-center justify-center shadow-xl mb-3.5 p-1.5">
            <CityLogo
              logoUrl={cityLogoUrl}
              cityName={cityName}
              size={48}
              fallbackVariant="mdt"
              roundedClass="rounded-2xl"
            />
            <span className="absolute -bottom-1 -left-1 w-6 h-6 rounded-full bg-black/80 border border-white/20 flex items-center justify-center shadow">
              <Lock className="w-3 h-3 text-sky-400" />
            </span>
          </div>
        ) : (
          <div className="relative w-16 h-16 rounded-[20px] bg-violet-950/60 backdrop-blur-xl border border-violet-400/35 flex items-center justify-center shadow-xl mb-3.5">
            <Settings2 className="w-7 h-7 text-violet-300" />
          </div>
        )}

        <h1 className="text-xl font-extrabold text-white tracking-tight drop-shadow">{cityName}</h1>
        <p className="text-[11px] text-white/75 mt-1 drop-shadow">
          {mode === 'login'
            ? phonesHacked
              ? 'الشبكة مخترقة حالياً — أدخل بياناتك أو افتح جهاز فك التهكير'
              : 'أدخل رقمك الوطني وكلمة السر لفتح الآيفون'
            : 'بوابة الإدارة العليا والتحكم العام'}
        </p>

        {phonesHacked && mode === 'login' && (
          <div className="mt-3 w-full px-3 py-2 border border-emerald-500/50 bg-[#031207]/90 text-emerald-300 text-[11px] font-bold flex items-center justify-center gap-2">
            <Skull className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>انقطاع الكهرباء والاختراق السيبراني نشط الآن</span>
          </div>
        )}
      </div>

      {/* Mode Banner for Admin */}
      {mode === 'admin' && (
        <div className="relative z-10 flex items-center justify-between p-3 rounded-2xl bg-violet-600/20 backdrop-blur-xl border border-violet-400/35 mb-4">
          <div className="flex items-center gap-2.5">
            <Settings2 className="w-5 h-5 text-violet-300 shrink-0" />
            <div>
              <p className="text-xs font-bold text-white">دخول المسؤول العام (Admin)</p>
              <p className="text-[11px] text-slate-300">صلاحيات الإدارة الكاملة للنظام</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-[11px] font-semibold text-white hover:bg-white/20"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>رجوع</span>
          </button>
        </div>
      )}

      {/* Citizen Login Form */}
      {mode === 'login' && (
        <form key="citizen-login-form" onSubmit={handleCitizenSignIn} className="relative z-10 space-y-4">
          <div className="p-4 rounded-[26px] bg-black/45 backdrop-blur-2xl border border-white/15 space-y-4 shadow-2xl">
            <div>
              <label className="block text-xs font-semibold text-white/85 mb-1.5">
                الرقم الوطني (6 أرقام)
              </label>
              <div className="relative">
                <Hash className="w-4 h-4 text-white/45 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  key="citizen-national-id"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value.replace(/\D/g, ''))}
                  placeholder="أدخل الرقم الوطني"
                  dir="ltr"
                  className="w-full min-h-[46px] pr-10 pl-4 py-2.5 rounded-2xl bg-black/40 border border-white/15 text-sm font-mono-tabular text-white text-right placeholder:text-white/40 focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-white/85 mb-1.5">
                كلمة السر
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-white/45 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  key="citizen-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  dir="ltr"
                  className="w-full min-h-[46px] pr-10 pl-4 py-2.5 rounded-2xl bg-black/40 border border-white/15 text-sm text-white text-right placeholder:text-white/40 focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/20 border border-red-400/35 text-xs text-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-2xl bg-sky-500 hover:bg-sky-400 text-sm font-bold text-white transition-colors shadow-lg"
            >
              <LogIn className="w-4 h-4" />
              <span>فتح الهاتف</span>
            </button>
          </div>
        </form>
      )}

      {/* Exclusive Admin Login Form */}
      {mode === 'admin' && (
        <form key="admin-login-form" onSubmit={handleAdminSubmit} className="relative z-10 space-y-4">
          <div className="p-4 rounded-[26px] bg-black/45 backdrop-blur-2xl border border-white/15 space-y-4 shadow-2xl">
            <div>
              <label className="block text-xs font-semibold text-white/85 mb-1.5">
                اسم مستخدم المسؤول
              </label>
              <input
                key="admin-username"
                type="text"
                value={adminUser}
                onChange={(e) => setAdminUser(e.target.value)}
                placeholder="أدخل اسم المستخدم"
                dir="ltr"
                autoComplete="username"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-black/40 border border-white/15 text-sm text-white text-right focus:outline-none focus:border-violet-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-white/85 mb-1.5">
                كلمة المرور
              </label>
              <input
                key="admin-password"
                type="password"
                value={adminPass}
                onChange={(e) => setAdminPass(e.target.value)}
                placeholder="••••••••"
                dir="ltr"
                autoComplete="current-password"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-black/40 border border-white/15 text-sm text-white text-right focus:outline-none focus:border-violet-400"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/20 border border-red-400/35 text-xs text-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-2xl bg-violet-600 hover:bg-violet-500 text-sm font-bold text-white shadow-lg"
            >
              <LogIn className="w-4 h-4" />
              <span>دخول الإدارة العليا</span>
            </button>
          </div>
        </form>
      )}

      {/* Footer Actions: Hacker PC Terminal (only when hacked) + Admin Login */}
      {mode !== 'admin' && (
        <div className="relative z-10 mt-auto pt-5 space-y-2 text-center">
          {phonesHacked && onOpenHackerTerminal && (
            <button
              type="button"
              onClick={onOpenHackerTerminal}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-emerald-400/60 bg-[#051C0B]/95 hover:bg-[#082B11] text-xs font-black text-emerald-300 transition-colors shadow-[0_0_24px_rgba(34,197,94,0.28)]"
            >
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span>دخول جهاز فك التهكير والمواجهة</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setMode('admin');
              setError(null);
            }}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl border border-white/15 bg-black/35 backdrop-blur-xl text-xs font-semibold text-white/85 hover:bg-black/55 transition-colors"
          >
            <Settings2 className="w-4 h-4 text-violet-300" />
            <span>دخول المسؤول العام (Admin)</span>
          </button>
        </div>
      )}
    </div>
  );
};
