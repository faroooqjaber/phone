import React, { useMemo, useState } from 'react';
import {
  HeartPulse,
  Plus,
  Search,
  Trash2,
  X,
  UserCheck,
  Clock,
} from 'lucide-react';
import { Citizen, HealthReport } from '../types/mdt';
import { formatDateTime, getCitizenFullName } from '../utils/mdtHelpers';

interface HealthReportsViewProps {
  healthReports: HealthReport[];
  citizens: Citizen[];
  canDeleteReports: boolean;
  onOpenCitizen: (citizenId: string) => void;
  onCreateHealthReport: (payload: {
    citizenId: string;
    reportType: string;
    diagnosis: string;
    treatment: string;
    notes: string;
  }) => string | null;
  onDeleteHealthReport: (reportId: string) => void;
}

export const HealthReportsView: React.FC<HealthReportsViewProps> = ({
  healthReports,
  citizens,
  canDeleteReports,
  onOpenCitizen,
  onCreateHealthReport,
  onDeleteHealthReport,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);

  const [citizenId, setCitizenId] = useState(citizens[0]?.id ?? '');
  const [nationalIdInput, setNationalIdInput] = useState('');
  const [reportType, setReportType] = useState('فحص سريري وإسعاف أولي');
  const [diagnosis, setDiagnosis] = useState('');
  const [treatment, setTreatment] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...healthReports]
      .filter((r) => {
        const cit = citizens.find((c) => c.id === r.citizenId);
        const name = getCitizenFullName(cit).toLowerCase();
        return (
          !q ||
          name.includes(q) ||
          r.citizenNationalId.includes(q) ||
          r.reportType.toLowerCase().includes(q) ||
          r.diagnosis.toLowerCase().includes(q) ||
          r.doctorName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [healthReports, citizens, searchQuery]);

  const handleOpenCreate = () => {
    setFormError(null);
    const first = citizens[0];
    setCitizenId(first?.id ?? '');
    setNationalIdInput(first?.nationalId ?? '');
    setReportType('فحص سريري وإسعاف أولي');
    setDiagnosis('');
    setTreatment('');
    setNotes('');
    setShowModal(true);
  };

  const handleNationalIdChange = (val: string) => {
    const cleaned = val.replace(/\D/g, '');
    setNationalIdInput(cleaned);
    const match = citizens.find((c) => c.nationalId === cleaned);
    if (match) {
      setCitizenId(match.id);
    }
  };

  const handleCitizenSelect = (cid: string) => {
    setCitizenId(cid);
    const match = citizens.find((c) => c.id === cid);
    if (match) setNationalIdInput(match.nationalId);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const targetCitizen =
      citizens.find((c) => c.nationalId === nationalIdInput.trim()) ??
      citizens.find((c) => c.id === citizenId);

    if (!targetCitizen) {
      setFormError('لم يتم العثور على مواطن بهذا الرقم الوطني.');
      return;
    }
    if (!reportType.trim() || !diagnosis.trim() || !treatment.trim()) {
      setFormError('يرجى تعبئة نوع التقرير والتشخيص والعلاج.');
      return;
    }

    const err = onCreateHealthReport({
      citizenId: targetCitizen.id,
      reportType: reportType.trim(),
      diagnosis: diagnosis.trim(),
      treatment: treatment.trim(),
      notes: notes.trim(),
    });
    if (err) {
      setFormError(err);
      return;
    }
    setShowModal(false);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-white">
            التقارير الصحية والملفات الطبية
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            رفع وإصدار التقارير الطبية المرتبطة بالرقم الوطني للمواطن وتظهر مباشرة في ملفه وهاتفه
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>رفع تقرير صحي جديد</span>
        </button>
      </div>

      {/* Search */}
      <div className="p-3 sm:p-4 rounded-xl bg-[#111827] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالاسم، الرقم الوطني، التشخيص، أو الطبيب..."
            className="w-full min-h-[44px] sm:min-h-0 pr-10 pl-4 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
        <span className="text-xs text-slate-400 font-mono-tabular">
          إجمالي التقارير: {filteredReports.length}
        </span>
      </div>

      {/* Reports Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredReports.length === 0 ? (
          <div className="lg:col-span-2 p-10 rounded-xl bg-[#111827] border border-slate-800 text-center text-sm text-slate-400">
            لا توجد تقارير صحية مسجلة مطابقة للبحث.
          </div>
        ) : (
          filteredReports.map((rep) => {
            const cit = citizens.find((c) => c.id === rep.citizenId);
            return (
              <div
                key={rep.id}
                className="p-4 sm:p-5 rounded-xl bg-[#111827] border border-slate-800 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shrink-0">
                        <HeartPulse className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-white truncate">{rep.reportType}</h3>
                        <button
                          type="button"
                          onClick={() => cit && onOpenCitizen(cit.id)}
                          className="text-xs text-emerald-300 hover:underline inline-flex items-center gap-1"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>
                            {getCitizenFullName(cit)} (#{rep.citizenNationalId})
                          </span>
                        </button>
                      </div>
                    </div>

                    {canDeleteReports && (
                      <button
                        type="button"
                        onClick={() => onDeleteHealthReport(rep.id)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0"
                        title="حذف التقرير الصحي"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="p-3 rounded-lg bg-[#0B0F19] border border-slate-800/80 space-y-1.5 text-xs">
                    <p className="text-slate-200">
                      <span className="text-slate-400 font-semibold">التشخيص: </span>
                      {rep.diagnosis}
                    </p>
                    <p className="text-slate-200">
                      <span className="text-slate-400 font-semibold">العلاج والإجراء: </span>
                      {rep.treatment}
                    </p>
                    {rep.notes && (
                      <p className="text-slate-400">
                        <span className="font-semibold">ملاحظات: </span>
                        {rep.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span>
                    الطبيب: <strong className="text-slate-200">{rep.doctorName}</strong> (
                    {rep.doctorRank})
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-tabular">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    <span>{formatDateTime(rep.createdAt)}</span>
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create Health Report Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-[95vw] sm:w-full max-w-xl max-h-[88vh] flex flex-col rounded-xl bg-[#111827] border border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 bg-[#0B0F19] border-b border-slate-800 shrink-0">
              <h3 className="text-sm sm:text-base font-bold text-white">رفع تقرير صحي جديد</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-800"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    اختيار المواطن
                  </label>
                  <select
                    value={citizenId}
                    onChange={(e) => handleCitizenSelect(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  >
                    {citizens.map((c) => (
                      <option key={c.id} value={c.id}>
                        {getCitizenFullName(c)} (#{c.nationalId})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    الرقم الوطني للمريض (6 أرقام)
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    required
                    value={nationalIdInput}
                    onChange={(e) => handleNationalIdChange(e.target.value)}
                    dir="ltr"
                    placeholder="100421"
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm font-mono-tabular text-white text-right"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  نوع التقرير الطبي
                </label>
                <input
                  type="text"
                  required
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                  placeholder="مثال: فحص لياقة أمنية / تقرير إصابة ميدانية / شهادة خلو أمراض..."
                  className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  التشخيص الطبي
                </label>
                <textarea
                  rows={2}
                  required
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="اكتب نتائج الفحص والتشخيص..."
                  className="w-full px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  العلاج والتوصيات الطبية
                </label>
                <textarea
                  rows={2}
                  required
                  value={treatment}
                  onChange={(e) => setTreatment(e.target.value)}
                  placeholder="الأدوية المصروفة، فترة الراحة، أو الإجراء الجراحي..."
                  className="w-full px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  ملاحظات إضافية (اختياري)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="ملاحظات الطبيب..."
                  className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                />
              </div>

              {formError && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                  {formError}
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] sm:min-h-0 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                >
                  اعتماد ورفع التقرير الصحي
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
