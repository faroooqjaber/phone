import React, { useEffect, useState } from 'react';
import { Clock, Lock, LogOut, Scale, ShieldAlert } from 'lucide-react';
import { Citizen } from '../../types/mdt';
import {
  formatDateTime,
  formatRemainingJailCountdown,
  getCitizenFullName,
} from '../../utils/mdtHelpers';

interface PhoneJailedScreenProps {
  citizen: Citizen;
  cityName: string;
  onLogout: () => void;
}

export const PhoneJailedScreen: React.FC<PhoneJailedScreenProps> = ({
  citizen,
  cityName,
  onLogout,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!citizen.jailEndsAt) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [citizen.jailEndsAt]);

  const hasTimedSentence = Boolean(citizen.jailEndsAt && citizen.jailEndsAt.trim());
  const countdownText = formatRemainingJailCountdown(citizen.jailEndsAt, nowMs);
  const fullName = getCitizenFullName(citizen);

  return (
    <div
      dir="rtl"
      data-testid="phone-jailed-screen"
      className="flex-1 flex flex-col justify-between bg-[#07090F] text-slate-100 relative overflow-y-auto px-5 py-6"
    >
      {/* Subtle vertical prison bar ambiance */}
      <div
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, transparent 0px, transparent 36px, rgba(244, 63, 94, 0.08) 36px, rgba(244, 63, 94, 0.08) 40px)',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-rose-950/35 via-[#07090F]/85 to-[#05070B] pointer-events-none" />

      {/* Top Facility Tag */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-rose-500/10 border border-rose-500/30">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-rose-300">
          <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
          <span>منشأة الإصلاح والتوقيف · {cityName}</span>
        </span>
        <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-[10px] font-mono-tabular font-bold text-rose-200">
          #{citizen.nationalId}
        </span>
      </div>

      {/* Central Confinement Notice */}
      <div className="relative z-10 my-auto py-5 space-y-5">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-20 h-20 rounded-3xl bg-rose-500/15 border border-rose-400/40 flex items-center justify-center shadow-[0_0_32px_rgba(244,63,94,0.22)]">
            <Lock className="w-10 h-10 text-rose-400" strokeWidth={2} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">أنت مسجون</h1>
            <p className="text-xs text-rose-200/85 mt-1 leading-relaxed max-w-xs mx-auto">
              تم إيقاف الوصول إلى كافة تطبيقات الجوال والعمليات المالية والتفاعلات مؤقتاً حتى انتهاء مدة السجن أو صدور أمر بالإفراج.
            </p>
          </div>
        </div>

        {/* Detention Details Card */}
        <div className="rounded-2xl bg-[#0D1322]/95 border border-slate-800 p-4 space-y-3 shadow-xl">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
            <div>
              <p className="text-[11px] text-slate-400">اسم المواطن</p>
              <p className="text-sm font-extrabold text-white">{fullName}</p>
            </div>
            <div className="text-left">
              <p className="text-[11px] text-slate-400">الحالة</p>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-rose-500/20 border border-rose-500/35 text-[11px] font-bold text-rose-300">
                قيد الاحتجاز
              </span>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-xl bg-[#080C16] border border-slate-800/90 space-y-1">
              <p className="text-[11px] font-bold text-slate-400">سبب السجن</p>
              <p className="text-slate-100 font-semibold leading-relaxed">
                {citizen.jailReason?.trim() || 'تنفيذ أمر توقيف / حكم قضائي نافذ'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-[#080C16] border border-slate-800/90 space-y-1">
                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>{hasTimedSentence ? 'الوقت المتبقي' : 'مدة السجن'}</span>
                </p>
                <p
                  className="text-sm font-mono-tabular font-black text-amber-300"
                  dir={hasTimedSentence ? 'ltr' : 'rtl'}
                >
                  {countdownText}
                </p>
                {Boolean(citizen.jailDurationMinutes && citizen.jailDurationMinutes > 0) && (
                  <p className="text-[10.5px] text-slate-400">
                    إجمالي الحكم: {citizen.jailDurationMinutes} دقيقة
                  </p>
                )}
              </div>

              <div className="p-3 rounded-xl bg-[#080C16] border border-slate-800/90 space-y-1">
                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Scale className="w-3.5 h-3.5 text-sky-400" />
                  <span>الجهة المُصدِرة</span>
                </p>
                <p className="text-xs font-bold text-slate-100 truncate">
                  {citizen.jailedBy?.trim() || 'القضاء / الإدارة العليا'}
                </p>
                {citizen.jailedAt && (
                  <p className="text-[10px] font-mono-tabular text-slate-400">
                    {formatDateTime(citizen.jailedAt)}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Session Switch Only */}
      <div className="relative z-10 pt-2">
        <button
          type="button"
          onClick={onLogout}
          className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-2xl bg-[#111827] hover:bg-slate-800 border border-slate-700/80 text-xs font-bold text-slate-200 transition-colors"
        >
          <LogOut className="w-4 h-4 text-slate-400" />
          <span>تسجيل الخروج / تبديل الحساب</span>
        </button>
      </div>
    </div>
  );
};
