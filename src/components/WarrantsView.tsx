import React, { useState } from 'react';
import { Siren, Search, Check, Ban, Plus, X } from 'lucide-react';
import {
  AgencyType,
  Citizen,
  Warrant,
  WarrantAgency,
  WarrantSeverity,
  WarrantStatus,
} from '../types/mdt';
import { formatDateTime, getCitizenFullName } from '../utils/mdtHelpers';
import { getSeverityStyle, getWarrantStatusStyle } from '../utils/statusStyles';
import { CityEmblem } from './CityEmblem';

interface WarrantsViewProps {
  cityName: string;
  warrants: Warrant[];
  citizens: Citizen[];
  currentAgency: AgencyType;
  canIssuePoliceWarrant: boolean;
  canManageWarrants: boolean;
  onOpenCitizen: (citizenId: string) => void;
  onAddWarrant: (payload: {
    citizenId: string;
    reason: string;
    severity: WarrantSeverity;
    requestingAgency: WarrantAgency;
  }) => void;
  onUpdateWarrantStatus: (warrantId: string, status: WarrantStatus) => void;
}

export const WarrantsView: React.FC<WarrantsViewProps> = ({
  cityName,
  warrants,
  citizens,
  currentAgency,
  canIssuePoliceWarrant,
  canManageWarrants,
  onOpenCitizen,
  onAddWarrant,
  onUpdateWarrantStatus,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | WarrantStatus>('نشط');
  const [agencyFilter, setAgencyFilter] = useState<'all' | WarrantAgency>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | WarrantSeverity>('all');
  const [showAddModal, setShowAddModal] = useState(false);

  const [selectedCitizenId, setSelectedCitizenId] = useState(citizens[0]?.id ?? '');
  const [reason, setReason] = useState('');
  const [severity, setSeverity] = useState<WarrantSeverity>('عالي');
  const [reqAgency, setReqAgency] = useState<WarrantAgency>(
    currentAgency === 'justice' ? 'مطلوب للقضاء' : 'مطلوب للشرطة'
  );

  const sorted = [...warrants].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const filtered = sorted.filter((w) => {
    const citizen = citizens.find((c) => c.id === w.citizenId);
    const fullName = getCitizenFullName(citizen).toLowerCase();
    const natId = citizen?.nationalId ?? '';
    const q = query.trim().toLowerCase();
    const matchesSearch =
      !q ||
      fullName.includes(q) ||
      natId.includes(q) ||
      w.reason.toLowerCase().includes(q) ||
      w.issuerName.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || w.status === statusFilter;
    const matchesAgency = agencyFilter === 'all' || w.requestingAgency === agencyFilter;
    const matchesSeverity = severityFilter === 'all' || w.severity === severityFilter;
    return matchesSearch && matchesStatus && matchesAgency && matchesSeverity;
  });

  const canCreateWarrant =
    currentAgency === 'admin' || canIssuePoliceWarrant || canManageWarrants;

  const openCreate = () => {
    setSelectedCitizenId(citizens[0]?.id ?? '');
    setReason('');
    setSeverity('عالي');
    setReqAgency(currentAgency === 'justice' ? 'مطلوب للقضاء' : 'مطلوب للشرطة');
    setShowAddModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCitizenId || !reason.trim()) return;
    onAddWarrant({
      citizenId: selectedCitizenId,
      reason: reason.trim(),
      severity,
      requestingAgency: reqAgency,
    });
    setShowAddModal(false);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-white">نظام المطلوبين ومذكرات القبض</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            التعاميم الأمنية والقضائية الصادرة في {cityName} مع إجراءات القبض السريعة
          </p>
        </div>

        {canCreateWarrant && (
          <button
            type="button"
            onClick={openCreate}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>إصدار تعميم مطلوب</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="p-3 sm:p-4 rounded-xl bg-[#111827] border border-slate-800 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5 sm:gap-3">
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث باسم المطلوب، الرقم الوطني، أو السبب..."
            className="w-full min-h-[44px] sm:min-h-0 pr-10 pl-4 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | WarrantStatus)}
          className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-slate-200"
        >
          <option value="نشط">النشطون فقط</option>
          <option value="تم القبض">تم القبض</option>
          <option value="ملغى">الملغاة</option>
          <option value="all">جميع الحالات</option>
        </select>

        <select
          value={agencyFilter}
          onChange={(e) => setAgencyFilter(e.target.value as 'all' | WarrantAgency)}
          className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-slate-200"
        >
          <option value="all">كل الجهات</option>
          <option value="مطلوب للشرطة">مطلوب للشرطة</option>
          <option value="مطلوب للقضاء">مطلوب للقضاء</option>
        </select>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as 'all' | WarrantSeverity)}
          className="sm:col-span-2 md:col-span-1 min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-slate-200"
        >
          <option value="all">كل مستويات الخطورة</option>
          <option value="خطير جداً">خطير جداً</option>
          <option value="عالي">عالي</option>
          <option value="متوسط">متوسط</option>
          <option value="منخفض">منخفض</option>
        </select>
      </div>

      {/* Warrants List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="p-8 sm:p-12 rounded-xl bg-[#111827] border border-slate-800 text-center text-sm text-slate-400">
            لا توجد تعاميم مطلوبين مطابقة للفلتر المحدد.
          </div>
        ) : (
          filtered.map((w) => {
            const citizen = citizens.find((c) => c.id === w.citizenId);
            const canCapture =
              currentAgency === 'admin' || currentAgency === 'police' || canManageWarrants;
            const canCancel =
              currentAgency === 'admin' ||
              canManageWarrants ||
              (currentAgency === 'police' && w.requestingAgency === 'مطلوب للشرطة');

            return (
              <div
                key={w.id}
                className="p-4 sm:p-5 rounded-xl bg-[#111827] border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Siren
                      className={`w-4 h-4 shrink-0 ${
                        w.status === 'نشط' ? 'text-red-400' : 'text-slate-500'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => citizen && onOpenCitizen(citizen.id)}
                      className="text-sm sm:text-base font-bold text-white hover:text-blue-400 transition-colors text-right"
                    >
                      {getCitizenFullName(citizen)}
                    </button>
                    {citizen && (
                      <span className="text-xs font-mono-tabular text-blue-300">
                        #{citizen.nationalId}
                      </span>
                    )}
                    <span
                      className={`px-2.5 py-0.5 rounded border text-xs font-semibold ${getSeverityStyle(
                        w.severity
                      )}`}
                    >
                      {w.severity}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-300">
                      <CityEmblem
                        variant={w.requestingAgency === 'مطلوب للقضاء' ? 'justice' : 'police'}
                        size={15}
                        className="shrink-0"
                      />
                      <span>{w.requestingAgency}</span>
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded border text-xs font-semibold ${getWarrantStatusStyle(
                        w.status
                      )}`}
                    >
                      {w.status}
                    </span>
                  </div>

                  <p className="text-sm text-slate-200 leading-relaxed">{w.reason}</p>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>
                      المُعمِّم: {w.issuerName} ({w.issuerRank})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{formatDateTime(w.createdAt)}</span>
                    {w.resolvedAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          تم الإغلاق بواسطة {w.resolvedBy} ({formatDateTime(w.resolvedAt)})
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {w.status === 'نشط' && (
                  <div className="flex items-center gap-2 w-full lg:w-auto shrink-0">
                    {canCapture && (
                      <button
                        type="button"
                        onClick={() => onUpdateWarrantStatus(w.id, 'تم القبض')}
                        className="flex-1 lg:flex-initial min-h-[44px] lg:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>تم القبض</span>
                      </button>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => onUpdateWarrantStatus(w.id, 'ملغى')}
                        className="flex-1 lg:flex-initial min-h-[44px] lg:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#0B0F19] hover:bg-slate-800 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>ملغى</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* New Warrant Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-[95vw] sm:w-full max-w-lg max-h-[88vh] flex flex-col rounded-xl bg-[#111827] border border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 bg-[#0B0F19] border-b border-slate-800 shrink-0">
              <div className="min-w-0">
                <p className="text-xs text-slate-400 truncate">{cityName}</p>
                <h3 className="text-sm sm:text-base font-bold text-white truncate">
                  إصدار مذكرة قبض / تعميم مطلوب
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-800 shrink-0"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  المواطن المطلوب
                </label>
                <select
                  required
                  value={selectedCitizenId}
                  onChange={(e) => setSelectedCitizenId(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                >
                  {citizens.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCitizenFullName(c)} — ({c.nationalId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  سبب المطلوبية بالتفصيل
                </label>
                <textarea
                  required
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="اشرح تفاصيل الواقعة والأوصاف..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    مستوى الخطورة
                  </label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as WarrantSeverity)}
                    className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  >
                    <option value="منخفض">منخفض</option>
                    <option value="متوسط">متوسط</option>
                    <option value="عالي">عالي</option>
                    <option value="خطير جداً">خطير جداً</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    الجهة الطالبة
                  </label>
                  <select
                    value={reqAgency}
                    onChange={(e) => setReqAgency(e.target.value as WarrantAgency)}
                    disabled={currentAgency !== 'admin'}
                    className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white disabled:opacity-70"
                  >
                    <option value="مطلوب للشرطة">مطلوب للشرطة</option>
                    <option value="مطلوب للقضاء">مطلوب للقضاء</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white"
                >
                  تعميم المطلوب الآن
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
