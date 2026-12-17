import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Globe,
  Lock,
  Megaphone,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import {
  MinistryAnnouncement,
  PhoneLanguage,
  PhoneThemeMode,
} from '../../types/mdt';
import { formatDateTime } from '../../utils/mdtHelpers';
import { getPhoneCopy } from '../../utils/phoneI18n';

interface PhoneMinistryBulletinsAppProps {
  cityName: string;
  announcements: MinistryAnnouncement[];
  viewerAgency: 'citizen' | 'police' | 'health' | 'admin';
  theme: PhoneThemeMode;
  language: PhoneLanguage;
  onBack: () => void;
}

export const PhoneMinistryBulletinsApp: React.FC<PhoneMinistryBulletinsAppProps> = ({
  cityName,
  announcements,
  viewerAgency,
  theme,
  language,
  onBack,
}) => {
  const copy = getPhoneCopy(language);
  const isLight = theme === 'light';
  const [agencyFilter, setAgencyFilter] = useState<'all' | 'police' | 'health'>('all');

  const visibleAnnouncements = useMemo(() => {
    return [...announcements]
      .filter((ann) => {
        const canSeeInternal =
          viewerAgency === 'admin' ||
          (viewerAgency === 'police' && ann.agency === 'police') ||
          (viewerAgency === 'health' && ann.agency === 'health');

        if (ann.audience === 'internal' && !canSeeInternal) return false;
        if (agencyFilter !== 'all' && ann.agency !== agencyFilter) return false;
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [announcements, viewerAgency, agencyFilter]);

  const BackIcon = language === 'ar' ? ArrowRight : ArrowLeft;

  return (
    <div
      className={`h-full flex flex-col overflow-hidden ${
        isLight ? 'bg-slate-50 text-slate-900' : 'bg-[#090d16] text-white'
      }`}
    >
      {/* Header */}
      <div
        className={`px-3.5 pt-2.5 pb-2.5 border-b shrink-0 space-y-2.5 ${
          isLight ? 'bg-white border-slate-200' : 'bg-[#0f1623] border-white/10'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
              isLight ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
            aria-label={copy.setup.back}
          >
            <BackIcon className="w-4 h-4" />
          </button>

          <div className="text-center min-w-0">
            <p className="text-xs font-extrabold truncate flex items-center justify-center gap-1.5">
              <Megaphone className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>{copy.bulletins.title}</span>
            </p>
            <p className={`text-[10px] truncate ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              {cityName} · {visibleAnnouncements.length}{' '}
              {language === 'ar' ? 'تعميم' : 'bulletins'}
            </p>
          </div>

          <div className="w-8" />
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5">
          {(
            [
              {
                id: 'all',
                label: language === 'ar' ? 'الكل' : 'All',
              },
              {
                id: 'police',
                label: language === 'ar' ? 'الشرطة' : 'Police',
              },
              {
                id: 'health',
                label: language === 'ar' ? 'الصحة' : 'Health',
              },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setAgencyFilter(f.id)}
              className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
                agencyFilter === f.id
                  ? 'bg-amber-600 text-white border-amber-500'
                  : isLight
                    ? 'bg-slate-100 text-slate-700 border-slate-200'
                    : 'bg-white/5 text-slate-300 border-white/10'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bulletins List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {visibleAnnouncements.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12 space-y-2">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                isLight ? 'bg-slate-200/80 text-slate-400' : 'bg-white/5 text-slate-500'
              }`}
            >
              <Megaphone className="w-6 h-6" />
            </div>
            <p className={`text-xs font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              {copy.bulletins.empty}
            </p>
          </div>
        ) : (
          visibleAnnouncements.map((ann) => {
            const isPoliceAnn = ann.agency === 'police';
            return (
              <div
                key={ann.id}
                className={`rounded-2xl border p-3.5 space-y-2 shadow-sm ${
                  ann.isUrgent
                    ? isLight
                      ? 'bg-red-50/90 border-red-200'
                      : 'bg-red-950/30 border-red-500/35'
                    : isLight
                      ? 'bg-white border-slate-200'
                      : 'bg-[#111827] border-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      isPoliceAnn
                        ? 'bg-blue-500/15 text-blue-500'
                        : 'bg-emerald-500/15 text-emerald-500'
                    }`}
                  >
                    {isPoliceAnn ? (
                      <ShieldCheck className="w-3 h-3" />
                    ) : (
                      <Stethoscope className="w-3 h-3" />
                    )}
                    <span>
                      {isPoliceAnn
                        ? language === 'ar'
                          ? 'وزارة الداخلية (الشرطة)'
                          : 'Police Dept.'
                        : language === 'ar'
                          ? 'وزارة الصحة (EMS)'
                          : 'Health Ministry'}
                    </span>
                  </span>

                  <div className="flex items-center gap-1">
                    {ann.isUrgent && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-extrabold">
                        <AlertTriangle className="w-2.5 h-2.5" />
                        <span>{language === 'ar' ? 'عاجل' : 'URGENT'}</span>
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        ann.audience === 'public'
                          ? 'bg-sky-500/15 text-sky-500'
                          : 'bg-amber-500/15 text-amber-500'
                      }`}
                    >
                      {ann.audience === 'public' ? (
                        <Globe className="w-2.5 h-2.5" />
                      ) : (
                        <Lock className="w-2.5 h-2.5" />
                      )}
                      <span>{ann.audience === 'public' ? copy.bulletins.publicTag : copy.bulletins.internalTag}</span>
                    </span>
                  </div>
                </div>

                <h3 className="text-xs font-extrabold leading-snug">{ann.title}</h3>
                <p
                  className={`text-[11px] leading-relaxed whitespace-pre-wrap ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}
                >
                  {ann.content}
                </p>

                <div
                  className={`pt-2 border-t flex items-center justify-between text-[10px] ${
                    isLight
                      ? 'border-slate-100 text-slate-500'
                      : 'border-white/10 text-slate-400'
                  }`}
                >
                  <span className="truncate max-w-[55%]">
                    {ann.senderName} · {ann.senderRank}
                  </span>
                  <span className="font-mono-tabular shrink-0">
                    {formatDateTime(ann.createdAt)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
