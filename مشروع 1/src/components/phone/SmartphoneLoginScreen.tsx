import React, { useState } from 'react';
import {
  Lock,
  Settings2,
  LogIn,
  Hash,
  KeyRound,
  ArrowRight,
} from 'lucide-react';

import { getWallpaperClass } from '../../utils/phoneThemes';
import { PhoneWallpaperId } from '../../types/mdt';
import { CityLogo } from '../CityLogo';

interface SmartphoneLoginScreenProps {
  cityName: string;
  cityLogoUrl?: string;
  wallpaperId?: PhoneWallpaperId;
  onCitizenLogin: (nationalId: string, password: string) => string | null;
  onAdminLogin: (username: string, password: string) => string | null;
}

type AuthMode = 'login' | 'admin';

export const SmartphoneLoginScreen: React.FC<SmartphoneLoginScreenProps> = ({
  cityName,
  cityLogoUrl,
  wallpaperId,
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
      className={`flex-1 flex flex-col overflow-y-auto px-5 py-6 ${getWallpaperClass(
        wallpaperId
      )}`}
    >
      {/* Sleek Modern Smartphone Lock Screen Header */}
      <div className="flex flex-col items-center text-center pt-4 pb-6">
        {mode === 'login' ? (
          <div className="relative w-16 h-16 rounded-[22px] bg-gradient-to-br from-slate-800 via-[#111827] to-slate-900 border border-slate-700/80 flex items-center justify-center shadow-[0_12px_32px_rgba(14,165,233,0.18)] mb-3.5 p-1.5">
            <CityLogo
              logoUrl={cityLogoUrl}
              cityName={cityName}
              size={48}
              fallbackVariant="mdt"
              roundedClass="rounded-2xl"
            />
            <span className="absolute -bottom-1 -left-1 w-6 h-6 rounded-full bg-[#0B0F19] border border-slate-700 flex items-center justify-center shadow">
              <Lock className="w-3 h-3 text-sky-400" />
            </span>
          </div>
        ) : (
          <div className="relative w-16 h-16 rounded-[22px] bg-gradient-to-br from-violet-950/80 via-[#111827] to-slate-900 border border-violet-500/40 flex items-center justify-center shadow-[0_12px_32px_rgba(139,92,246,0.22)] mb-3.5">
            <Settings2 className="w-7 h-7 text-violet-400" />
            <span className="absolute -bottom-1 -left-1 w-6 h-6 rounded-full bg-[#0B0F19] border border-violet-500/40 flex items-center justify-center shadow">
              <Lock className="w-3 h-3 text-violet-400" />
            </span>
          </div>
        )}

        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-300/90 mb-1">
          <Lock className="w-3 h-3" />
          <span>نظام الهاتف الذكي الموحد</span>
        </div>
        <h1 className="text-xl font-extrabold text-white tracking-tight">{cityName}</h1>
        <p className="text-[11px] text-slate-400 mt-1">
          {mode === 'login'
            ? 'أدخل رقمك الوطني وكلمة السر الشخصية لفتح الهاتف'
            : 'بوابة الإدارة العليا والتحكم العام'}
        </p>
      </div>

      {/* Mode Banner for Admin */}
      {mode === 'admin' && (
        <div className="flex items-center justify-between p-3 rounded-xl bg-violet-600/10 border border-violet-500/30 mb-5">
          <div className="flex items-center gap-2.5">
            <Settings2 className="w-5 h-5 text-violet-400 shrink-0" />
            <div>
              <p className="text-xs font-bold text-white">دخول المسؤول العام (Admin)</p>
              <p className="text-[11px] text-slate-400">صلاحيات الإدارة الكاملة للنظام</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-[11px] font-semibold text-slate-300 hover:text-white"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>رجوع</span>
          </button>
        </div>
      )}

      {/* Citizen Login Form */}
      {mode === 'login' && (
        <form key="citizen-login-form" onSubmit={handleCitizenSignIn} className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#111827]/90 border border-slate-800/90 space-y-4 shadow-lg">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                الرقم الوطني (National ID — 6 أرقام)
              </label>
              <div className="relative">
                <Hash className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  key="citizen-national-id"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value.replace(/\D/g, ''))}
                  placeholder="أدخل الرقم الوطني (6 أرقام)"
                  dir="ltr"
                  className="w-full min-h-[46px] pr-10 pl-4 py-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-sm font-mono-tabular text-white text-right placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                كلمة السر
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  key="citizen-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  dir="ltr"
                  className="w-full min-h-[46px] pr-10 pl-4 py-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-sm text-white text-right placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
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
              className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-sm font-bold text-white transition-colors shadow-lg shadow-sky-950/40"
            >
              <LogIn className="w-4 h-4" />
              <span>فتح الهاتف</span>
            </button>
          </div>
        </form>
      )}

      {/* Exclusive Admin Login Form */}
      {mode === 'admin' && (
        <form key="admin-login-form" onSubmit={handleAdminSubmit} className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#111827]/90 border border-slate-800/90 space-y-4 shadow-lg">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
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
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-sm text-white text-right focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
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
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-sm text-white text-right focus:outline-none focus:border-violet-500"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-bold text-white"
            >
              <LogIn className="w-4 h-4" />
              <span>دخول الإدارة العليا</span>
            </button>
          </div>
        </form>
      )}

      {/* Footer Switch to Admin Login */}
      {mode !== 'admin' && (
        <div className="mt-auto pt-6 text-center">
          <button
            type="button"
            onClick={() => {
              setMode('admin');
              setError(null);
            }}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-violet-500/30 bg-violet-600/10 text-xs font-semibold text-violet-300 hover:bg-violet-600/20 transition-colors"
          >
            <Settings2 className="w-4 h-4" />
            <span>دخول المسؤول العام (Admin)</span>
          </button>
        </div>
      )}
    </div>
  );
};
