import React, { useMemo, useState } from 'react';
import {
  Siren,
  ArrowRight,
  Send,
  MapPin,
  Clock,
  CheckCircle2,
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSentNotice(false);
    if (!title.trim() || !location.trim() || !details.trim()) {
      setError('يرجى إدخال عنوان البلاغ والموقع والتفاصيل.');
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

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#090D16] text-white">
      {/* App Header */}
      <div className="px-4 py-3 border-b flex items-center justify-between shrink-0 backdrop-blur-md bg-[#0F1624]/95 border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full border transition-colors bg-white/10 border-white/10 text-slate-200 hover:text-white"
            aria-label={language === 'en' ? 'Back' : 'رجوع'}
          >
            <ArrowRight className={`w-4 h-4 ${language === 'en' ? 'rotate-180' : ''}`} />
          </button>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-rose-500/15 text-rose-500">
              <Siren className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold">
                {language === 'en' ? '911 Emergency' : 'بلاغات الطوارئ (911)'}
              </h2>
              <p className="text-[10px] opacity-60">
                {language === 'en' ? 'Police & EMS Dispatch' : 'الشرطة أو الإسعاف والطوارئ'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <form
          onSubmit={handleSubmit}
          className="p-4 rounded-2xl bg-[#111827] border border-slate-800 space-y-3"
        >
          <p className="text-xs font-bold text-white">إرسال بلاغ جديد</p>

          {/* Agency Selector: Strictly Police or Health */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAgency('police')}
              className={`min-h-[46px] p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                agency === 'police'
                  ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                  : 'bg-[#0B0F19] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <CityEmblem variant="police" size={18} className="shrink-0" />
              <span>الشرطة</span>
            </button>
            <button
              type="button"
              onClick={() => setAgency('health')}
              className={`min-h-[46px] p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                agency === 'health'
                  ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                  : 'bg-[#0B0F19] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <CityEmblem variant="health" size={18} className="shrink-0" />
              <span>وزارة الصحة</span>
            </button>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">عنوان البلاغ</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                agency === 'police'
                  ? 'مثال: بلاغ سرقة مركبة / شجار...'
                  : 'مثال: مصاب بحادث سير / حالة إسعافية...'
              }
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">الموقع / المحافظة</label>
            <input
              type="text"
              required
              list="report-provinces"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="اكتب الشارع أو اسم المحافظة..."
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white"
            />
            <datalist id="report-provinces">
              {provinces.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">تفاصيل الحالة</label>
            <textarea
              rows={3}
              required
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="صف الحدث بدقة لتسريع الاستجابة..."
              className="w-full px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white"
            />
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-[11px] text-red-300">
              {error}
            </div>
          )}

          {sentNotice && (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>تم إرسال البلاغ بنجاح إلى غرفة عمليات {agency === 'police' ? 'الشرطة' : 'الصحة'}.</span>
            </div>
          )}

          <button
            type="submit"
            className={`w-full min-h-[46px] rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors ${
              agency === 'police'
                ? 'bg-blue-600 hover:bg-blue-500'
                : 'bg-emerald-600 hover:bg-emerald-500'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>إرسال البلاغ فوراً</span>
          </button>
        </form>

        {/* Track Submitted Reports */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold text-slate-300 px-1">
            متابعة بلاغاتي ({visibleReports.length})
          </h3>
          {visibleReports.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#111827] border border-slate-800 text-center text-xs text-slate-400">
              لا توجد بلاغات مرسلة حالياً.
            </div>
          ) : (
            visibleReports.map((rep) => (
              <div
                key={rep.id}
                className="p-3.5 rounded-2xl bg-[#111827] border border-slate-800 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold mb-1 ${
                        rep.agency === 'police' ? 'text-blue-400' : 'text-emerald-400'
                      }`}
                    >
                      {rep.agency === 'police' ? (
                        <CityEmblem variant="police" size={14} className="shrink-0" />
                      ) : (
                        <CityEmblem variant="health" size={14} className="shrink-0" />
                      )}
                      <span>
                        {rep.agency === 'police' ? 'الأمن العام (الشرطة)' : 'وزارة الصحة'}
                      </span>
                    </span>
                    <h4 className="text-xs font-bold text-white">{rep.title}</h4>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${getEmergencyReportStatusStyle(
                      rep.status
                    )}`}
                  >
                    {rep.status}
                  </span>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed">{rep.details}</p>

                <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400 pt-1 border-t border-slate-800/80">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-500" />
                    <span>{rep.location}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono-tabular">
                    <Clock className="w-3 h-3 text-slate-500" />
                    <span>{formatDateTime(rep.createdAt)}</span>
                  </span>
                </div>

                {rep.acceptedBy && (
                  <p className="text-[10px] text-sky-300">
                    تم استلام البلاغ بواسطة: {rep.acceptedBy}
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
