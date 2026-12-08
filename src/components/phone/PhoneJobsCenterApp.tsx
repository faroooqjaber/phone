import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Lock,
  Search,
  X,
} from 'lucide-react';
import {
  JobDefinition,
  JobEntityType,
  PhoneLanguage,
  PhoneThemeMode,
} from '../../types/mdt';
import {
  getJobEntityTypeLabel,
  JOB_CARD_COLORS,
  JOB_ENTITY_TYPES,
  renderJobCardIcon,
  resolveJobDiscordUrl,
  resolveJobVisuals,
} from '../../utils/jobCardTheme';
import { getPhoneCopy } from '../../utils/phoneI18n';

interface PhoneJobsCenterAppProps {
  jobs: JobDefinition[];
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
  onBack: () => void;
}

export const PhoneJobsCenterApp: React.FC<PhoneJobsCenterAppProps> = ({
  jobs,
  theme = 'dark',
  language = 'ar',
  onBack,
}) => {
  const isDark = theme === 'dark';
  const isEn = language === 'en';
  const copy = getPhoneCopy(language);
  const t = copy.jobsCenter;

  const [typeFilter, setTypeFilter] = useState<'all' | JobEntityType>('all');
  const [openOnly, setOpenOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) ?? null,
    [jobs, selectedJobId]
  );

  const sortedJobs = useMemo(
    () => [...jobs].sort((a, b) => a.order - b.order),
    [jobs]
  );

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedJobs.filter((job) => {
      const visuals = resolveJobVisuals(job);
      if (openOnly && job.isOpen === false) return false;
      if (typeFilter !== 'all' && visuals.entityType !== typeFilter) return false;
      if (q) {
        const hay = `${job.name} ${job.sector ?? ''} ${job.description ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [openOnly, searchQuery, sortedJobs, typeFilter]);

  const openCount = useMemo(
    () => jobs.filter((j) => j.isOpen !== false).length,
    [jobs]
  );

  const selectedVisuals = selectedJob ? resolveJobVisuals(selectedJob) : null;
  const selectedDiscordUrl = selectedJob ? resolveJobDiscordUrl(selectedJob) : null;
  const selectedIsOpen = selectedJob ? selectedJob.isOpen !== false : false;

  return (
    <div
      className={`flex-1 flex flex-col overflow-hidden relative ${
        isDark ? 'bg-[#000000] text-white' : 'bg-[#F2F2F7] text-slate-900'
      }`}
    >
      {/* iOS Top Header */}
      <div
        className={`px-4 pt-3 pb-2.5 border-b space-y-2.5 shrink-0 backdrop-blur-xl ${
          isDark ? 'bg-[#1C1C1E]/90 border-white/10' : 'bg-white/90 border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className={`w-10 h-10 flex items-center justify-center rounded-full shrink-0 transition-colors ${
                isDark
                  ? 'bg-white/10 text-slate-200 hover:bg-white/20'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              aria-label="Back"
            >
              <ArrowRight className={`w-4 h-4 ${isEn ? 'rotate-180' : ''}`} />
            </button>
            <div className="min-w-0">
              <h2 className="text-sm font-black truncate">{t.title}</h2>
              <p className="text-[10px] opacity-60 truncate">{t.subtitle}</p>
            </div>
          </div>

          <span className="text-[11px] font-bold tabular-nums opacity-75 whitespace-nowrap shrink-0">
            {openCount} {t.shortOpen} · {jobs.length} {isEn ? 'Total' : 'إجمالي'}
          </span>
        </div>

        {/* Search + Open Toggle */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className={`w-4 h-4 opacity-40 absolute ${
                isEn ? 'left-3' : 'right-3'
              } top-1/2 -translate-y-1/2 pointer-events-none`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isEn ? 'Search jobs, businesses, gangs...' : 'ابحث عن وظيفة، مطعم، عصابة...'}
              className={`w-full min-h-[38px] ${
                isEn ? 'pl-9 pr-3' : 'pr-9 pl-3'
              } rounded-xl border text-xs ${
                isDark
                  ? 'bg-[#0B0F17] border-white/10 text-white placeholder:text-slate-500'
                  : 'bg-slate-100 border-slate-200 text-slate-900 placeholder:text-slate-400'
              }`}
            />
          </div>
          <button
            type="button"
            onClick={() => setOpenOnly((v) => !v)}
            className={`min-h-[38px] px-3 rounded-xl border text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
              openOnly
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : isDark
                ? 'bg-[#0B0F17] border-white/10 text-slate-300 hover:bg-white/5'
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {openOnly ? t.openOnly : t.allJobs}
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <button
            type="button"
            onClick={() => setTypeFilter('all')}
            className={`min-h-[32px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
              typeFilter === 'all'
                ? 'bg-indigo-600 text-white shadow-sm'
                : isDark
                ? 'bg-white/5 text-slate-400 hover:text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.allJobs}
          </button>
          {JOB_ENTITY_TYPES.map((tp) => (
            <button
              key={tp.id}
              type="button"
              onClick={() => setTypeFilter(tp.id)}
              className={`min-h-[32px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                typeFilter === tp.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : isDark
                  ? 'bg-white/5 text-slate-400 hover:text-white'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              {isEn ? tp.labelEn : tp.labelAr}
            </button>
          ))}
        </div>
      </div>

      {/* Square Grid Body */}
      <div className="flex-1 overflow-y-auto p-3.5">
        {filteredJobs.length === 0 ? (
          <div
            className={`p-8 rounded-2xl border text-center space-y-2.5 mt-4 ${
              isDark ? 'bg-[#1C1C1E] border-white/10' : 'bg-white border-slate-200'
            }`}
          >
            <Briefcase className="w-9 h-9 mx-auto opacity-30" />
            <p className="text-xs font-bold opacity-60">{t.emptyJobs}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filteredJobs.map((job) => {
              const visuals = resolveJobVisuals(job);
              const colorMeta = JOB_CARD_COLORS[visuals.color];
              const isOpen = job.isOpen !== false;
              const typeLabel = getJobEntityTypeLabel(visuals.entityType, language);
              const subtitleText =
                job.sector && job.sector.trim() && job.sector.trim() !== typeLabel
                  ? `${typeLabel} · ${job.sector.trim()}`
                  : typeLabel;

              return (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => setSelectedJobId(job.id)}
                  className={`aspect-square w-full text-start p-3.5 rounded-[22px] border flex flex-col justify-between transition-transform duration-150 active:scale-[0.97] ${
                    isDark
                      ? 'bg-[#1C1C1E] border-white/10 hover:border-white/25'
                      : 'bg-white border-slate-200/90 hover:border-slate-300 shadow-sm'
                  }`}
                >
                  {/* Top Row: iOS Squircle Icon + Status */}
                  <div className="flex items-start justify-between gap-2 w-full">
                    <div
                      className={`w-11 h-11 rounded-[14px] bg-gradient-to-br ${colorMeta.gradient} text-white flex items-center justify-center shrink-0 shadow-md`}
                    >
                      {renderJobCardIcon(visuals.icon, 'w-5 h-5')}
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold whitespace-nowrap shrink-0 pt-0.5 ${
                        isOpen ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isOpen ? (
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                      ) : (
                        <Lock className="w-3 h-3 shrink-0" />
                      )}
                      <span>{isOpen ? t.shortOpen : t.shortClosed}</span>
                    </span>
                  </div>

                  {/* Bottom Row: Entity Name & Type */}
                  <div className="w-full min-w-0 space-y-1">
                    <h3 className="text-[13px] font-black leading-snug line-clamp-2">
                      {job.name}
                    </h3>
                    <p className="text-[10px] opacity-60 truncate">{subtitleText}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Entity Detail Sheet (Direct Discord Transition — Zero Form) */}
      {selectedJob && selectedVisuals && (
        <div
          className="absolute inset-0 z-30 bg-black/70 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setSelectedJobId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-h-[85%] overflow-y-auto rounded-t-3xl border-t p-4 pb-5 space-y-4 shadow-2xl ${
              isDark
                ? 'bg-[#1C1C1E] border-white/15 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            {/* Grab Handle */}
            <div
              className={`w-10 h-1 rounded-full mx-auto ${
                isDark ? 'bg-white/20' : 'bg-slate-300'
              }`}
            />

            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-14 h-14 rounded-[18px] bg-gradient-to-br ${
                    JOB_CARD_COLORS[selectedVisuals.color].gradient
                  } text-white flex items-center justify-center shrink-0 shadow-lg`}
                >
                  {renderJobCardIcon(selectedVisuals.icon, 'w-7 h-7')}
                </div>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-base font-black leading-snug break-words">
                    {selectedJob.name}
                  </h3>
                  <p className="text-[11px] opacity-65">
                    {getJobEntityTypeLabel(selectedVisuals.entityType, language)}
                    {selectedJob.sector?.trim() ? ` · ${selectedJob.sector.trim()}` : ''}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedJobId(null)}
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                  isDark ? 'bg-white/10 hover:bg-white/20' : 'bg-slate-100 hover:bg-slate-200'
                }`}
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Short Description */}
            <div
              className={`p-3.5 rounded-2xl border space-y-1.5 ${
                isDark ? 'bg-[#12141A] border-white/10' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <p className="text-xs leading-relaxed opacity-90 whitespace-pre-wrap">
                {selectedJob.description?.trim() ||
                  (isEn
                    ? 'Official recruitment channel for this role or entity.'
                    : 'جهة معتمدة للتوظيف والانضمام عبر قناة الديسكورد المخصصة.')}
              </p>
              {selectedJob.requirements?.trim() && (
                <p className="text-[11px] opacity-65 pt-1 border-t border-white/10 whitespace-pre-wrap">
                  {selectedJob.requirements.trim()}
                </p>
              )}
            </div>

            {/* Application Status Box */}
            {selectedIsOpen ? (
              <div
                className={`p-3.5 rounded-2xl border flex items-start gap-2.5 ${
                  isDark
                    ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-0.5 text-xs">
                  <p className="font-extrabold">{t.openBadge}</p>
                  <p className="text-[11px] opacity-85">{t.openHint}</p>
                </div>
              </div>
            ) : (
              <div
                className={`p-3.5 rounded-2xl border flex items-start gap-2.5 ${
                  isDark
                    ? 'bg-rose-500/10 border-rose-500/25 text-rose-300'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-0.5 text-xs">
                  <p className="font-extrabold">{t.closedBadge}</p>
                  <p className="text-[11px] opacity-85">{t.closedAlert}</p>
                </div>
              </div>
            )}

            {/* Direct Discord Channel Transition CTA */}
            {selectedIsOpen && selectedDiscordUrl ? (
              <a
                href={selectedDiscordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[48px] px-4 rounded-2xl bg-[#5865F2] hover:bg-[#4752C4] active:scale-[0.98] transition-all text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg"
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">{t.joinDiscord}</span>
              </a>
            ) : (
              <button
                type="button"
                disabled
                className={`w-full min-h-[48px] px-4 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 cursor-not-allowed ${
                  isDark
                    ? 'bg-white/10 text-slate-400 border border-white/10'
                    : 'bg-slate-200 text-slate-500 border border-slate-300'
                }`}
              >
                <Lock className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">
                  {selectedIsOpen ? t.noDiscordLink : t.joinDiscord}
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
