import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  Radio,
  Send,
  Siren,
} from 'lucide-react';
import {
  Citizen,
  EmergencyReport,
  EmergencyReportAgency,
  PhoneLanguage,
  PhoneThemeMode,
} from '../../types/mdt';
import { formatDateTime } from '../../utils/mdtHelpers';
import { getEmergencyReportStatusStyle } from '../../utils/statusStyles';
import { CityEmblem } from '../CityEmblem';

interface PhoneReportsAppProps {
  currentCitizen: Citizen | null;
  isAdminSession: boolean;
  provinces: string[];
  reports: EmergencyReport[];
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
  onBack: () => void;
  onCreateReport: (payload: {
    agency: EmergencyReportAgency;
    title: string;
    location: string;
    details: string;
  }) => string | null;
}

export const PhoneReportsApp: React.FC<PhoneReportsAppProps> = ({
  currentCitizen,
  isAdminSession,
  provinces,
  reports,
  theme = 'dark',
  language = 'ar',
  onBack,
  onCreateReport,
}) => {
  const isLight = theme === 'light';
  const isEn = language === 'en';
  const [agency, setAgency] = useState<EmergencyReportAgency>('police');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState(
    currentCitizen?.province ?? provinces[0] ?? 'لوس سانتوس'
  );
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState(false);

  const visibleReports = useMemo(() => {
    const list =
      isAdminSession || !currentCitizen
        ? reports
        : reports.filter((r) => r.reporterCitizenId === currentCitizen.id);
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [reports, currentCitizen, isAdminSession]);

  const quickPresets = useMemo(
    () =>
      agency === 'police'
        ? isEn
          ? ['Vehicle Theft', 'Armed Robbery', 'Traffic Accident', 'Disturbance']
          : ['سرقة مركبة', 'سطو مسلح', 'حادث مروري', 'شجار / إزعاج']
        : isEn
          ? ['Traffic Injury', 'Medical Emergency', 'Unconscious Person', 'Fire / Burns']
          : ['إصابة حادث سير', 'حالة إسعافية طارئة', 'حالة إغماء', 'حروق / إنقاذ'],
    [agency, isEn]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSentNotice(false);
    if (!title.trim() || !location.trim() || !details.trim()) {
      setError(
        isEn
          ? 'Please enter incident title, location, and details.'
          : 'يرجى إدخال عنوان البلاغ والموقع والتفاصيل.'
      );
      return;
    }
    const err = onCreateReport({
      agency,
      title: title.trim(),
      location: location.trim(),
      details: details.trim(),
    });
    if (err) {
      setError(err);
      return;
    }
    setTitle('');
    setDetails('');
    setSentNotice(true);
  };

  const cardSurface = isLight
    ? 'bg-white border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.04)]'
    : 'bg-[#1C1C1E] border-white/[0.08]';

  const inputSurface = isLight
    ? 'bg-[#F2F2F7] border-slate-200 text-slate-900 placeholder:text-slate-400'
    : 'bg-black/60 border-white/10 text-white placeholder:text-slate-500';

  return (
    <div
      className={`flex-1 flex flex-col overflow-hidden ${
        isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#000000] text-white'
      }`}
    >
      {/* iOS Frosted Header */}
      <div
        className={`px-4 py-3 border-b flex items-center justify-between shrink-0 backdrop-blur-xl ${
          isLight ? 'bg-white/85 border-slate-200/90' : 'bg-[#1C1C1E]/85 border-white/10'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors ${
              isLight
                ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
            aria-label={isEn ? 'Back' : 'رجوع'}
          >
            <ArrowRight className={`w-4 h-4 ${isEn ? 'rotate-180' : ''}`} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white flex items-center justify-center shadow-sm">
              <Siren className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-black leading-tight">
                {isEn ? '911 Emergency' : 'بلاغات الطوارئ (911)'}
              </h2>
              <p className="text-[10px] opacity-60 font-medium">
                {isEn ? 'Police & EMS Live Dispatch' : 'غرفة عمليات الشرطة والإسعاف'}
              </p>
            </div>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-rose-500/15 text-rose-500 text-[10px] font-extrabold">
          <Radio className="w-3 h-3 animate-pulse" />
          <span>911</span>
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* New Dispatch Card */}
        <form onSubmit={handleSubmit} className={`p-4 rounded-2xl border space-y-3.5 ${cardSurface}`}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold">
              {isEn ? 'New Emergency Dispatch' : 'إرسال بلاغ طوارئ جديد'}
            </p>
            <span className="text-[10px] opacity-55 font-medium">
              {isEn ? 'Instant Routing' : 'توجيه فوري'}
            </span>
          </div>

          {/* Segmented Police / Health Dispatch Cards */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAgency('police')}
              className={`min-h-[48px] p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                agency === 'police'
                  ? 'bg-blue-600 border-blue-500 text-white shadow-md shadow-blue-600/20'
                  : isLight
                    ? 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    : 'bg-black/50 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              <CityEmblem variant="police" size={18} className="shrink-0" />
              <span>{isEn ? 'Police' : 'الشرطة'}</span>
            </button>
            <button
              type="button"
              onClick={() => setAgency('health')}
              className={`min-h-[48px] p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                agency === 'health'
                  ? 'bg-emerald-600 border-emerald-500 text-white shadow-md shadow-emerald-600/20'
                  : isLight
                    ? 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    : 'bg-black/50 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              <CityEmblem variant="health" size={18} className="shrink-0" />
              <span>{isEn ? 'EMS / Health' : 'وزارة الصحة'}</span>
            </button>
          </div>

          {/* Quick Incident Presets */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {quickPresets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTitle(preset)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold border whitespace-nowrap shrink-0 transition-colors ${
                  title === preset
                    ? agency === 'police'
                      ? 'bg-blue-500/15 border-blue-500/40 text-blue-500'
                      : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                    : isLight
                      ? 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200/70'
                      : 'bg-white/[0.06] border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-semibold opacity-65 mb-1">
              {isEn ? 'Incident Title' : 'عنوان البلاغ'}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                agency === 'police'
                  ? isEn
                    ? 'e.g. Vehicle theft / Robbery...'
                    : 'مثال: بلاغ سرقة مركبة / شجار...'
                  : isEn
                    ? 'e.g. Car crash / Medical emergency...'
                    : 'مثال: مصاب بحادث سير / حالة إسعافية...'
              }
              className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-blue-500 ${inputSurface}`}
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold opacity-65 mb-1">
              {isEn ? 'Location / Province' : 'الموقع / المحافظة'}
            </label>
            <input
              type="text"
              required
              list="report-provinces"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={isEn ? 'Street or province name...' : 'اكتب الشارع أو اسم المحافظة...'}
              className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-blue-500 ${inputSurface}`}
            />
            <datalist id="report-provinces">
              {provinces.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-[11px] font-semibold opacity-65 mb-1">
              {isEn ? 'Incident Details' : 'تفاصيل الحالة'}
            </label>
            <textarea
              rows={3}
              required
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={
                isEn ? 'Describe what happened clearly...' : 'صف الحدث بدقة لتسريع الاستجابة...'
              }
              className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-blue-500 ${inputSurface}`}
            />
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] font-semibold text-rose-500">
              {error}
            </div>
          )}

          {sentNotice && (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-500 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isEn
                  ? `Dispatched to ${agency === 'police' ? 'Police' : 'EMS'} command.`
                  : `تم إرسال البلاغ بنجاح إلى غرفة عمليات ${agency === 'police' ? 'الشرطة' : 'الصحة'}.`}
              </span>
            </div>
          )}

          <button
            type="submit"
            className={`w-full min-h-[44px] rounded-xl text-xs font-extrabold text-white flex items-center justify-center gap-1.5 shadow-sm transition-colors ${
              agency === 'police'
                ? 'bg-blue-600 hover:bg-blue-500'
                : 'bg-emerald-600 hover:bg-emerald-500'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isEn ? 'Send 911 Report' : 'إرسال البلاغ فوراً'}</span>
          </button>
        </form>

        {/* Track Submitted Reports */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-extrabold opacity-75">
              {isEn ? `My Reports (${visibleReports.length})` : `متابعة بلاغاتي (${visibleReports.length})`}
            </h3>
          </div>

          {visibleReports.length === 0 ? (
            <div className={`p-6 rounded-2xl border text-center text-xs opacity-60 ${cardSurface}`}>
              {isEn ? 'No active emergency reports.' : 'لا توجد بلاغات مرسلة حالياً.'}
            </div>
          ) : (
            visibleReports.map((rep) => (
              <div key={rep.id} className={`p-3.5 rounded-2xl border space-y-2 ${cardSurface}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold mb-1 ${
                        rep.agency === 'police' ? 'text-blue-500' : 'text-emerald-500'
                      }`}
                    >
                      {rep.agency === 'police' ? (
                        <CityEmblem variant="police" size={14} className="shrink-0" />
                      ) : (
                        <CityEmblem variant="health" size={14} className="shrink-0" />
                      )}
                      <span>
                        {rep.agency === 'police'
                          ? isEn
                            ? 'Police Dispatch'
                            : 'الأمن العام (الشرطة)'
                          : isEn
                            ? 'EMS / Health'
                            : 'وزارة الصحة'}
                      </span>
                    </span>
                    <h4 className="text-xs font-extrabold">{rep.title}</h4>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${getEmergencyReportStatusStyle(
                      rep.status
                    )}`}
                  >
                    {rep.status}
                  </span>
                </div>

                <p className="text-[11px] opacity-80 leading-relaxed">{rep.details}</p>

                <div
                  className={`flex flex-wrap items-center gap-2 text-[10px] opacity-60 pt-1.5 border-t ${
                    isLight ? 'border-slate-200/80' : 'border-white/[0.08]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    <span>{rep.location}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono-tabular">
                    <Clock className="w-3 h-3" />
                    <span>{formatDateTime(rep.createdAt)}</span>
                  </span>
                </div>

                {rep.acceptedBy && (
                  <p className="text-[10px] font-semibold text-sky-500">
                    {isEn ? `Accepted by: ${rep.acceptedBy}` : `تم استلام البلاغ بواسطة: ${rep.acceptedBy}`}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
