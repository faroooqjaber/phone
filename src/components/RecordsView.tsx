import React, { useState } from 'react';
import { FilePlus2, Gavel, FileText, Search, Trash2, X } from 'lucide-react';
import {
  AgencyType,
  Citizen,
  CriminalRecord,
  RecordStatus,
  RecordType,
} from '../types/mdt';
import { formatCurrency, formatDateTime, getCitizenFullName } from '../utils/mdtHelpers';
import { getRecordStatusStyle } from '../utils/statusStyles';

interface RecordsViewProps {
  cityName: string;
  records: CriminalRecord[];
  citizens: Citizen[];
  currentAgency: AgencyType;
  canIssueCitations: boolean;
  canManageVerdicts: boolean;
  canDeleteRecords: boolean;
  onOpenCitizen: (citizenId: string) => void;
  onAddRecord: (payload: {
    citizenId: string;
    charge: string;
    type: RecordType;
    fineAmount: number;
    jailMonths: number;
    status: RecordStatus;
  }) => void;
  onUpdateRecordStatus: (recordId: string, status: RecordStatus) => void;
  onDeleteRecord: (recordId: string) => void;
}

export const RecordsView: React.FC<RecordsViewProps> = ({
  cityName,
  records,
  citizens,
  currentAgency,
  canIssueCitations,
  canManageVerdicts,
  canDeleteRecords,
  onOpenCitizen,
  onAddRecord,
  onUpdateRecordStatus,
  onDeleteRecord,
}) => {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | RecordType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | RecordStatus>('all');
  const [showAddModal, setShowAddModal] = useState(false);

  // Modal fields
  const [selectedCitizenId, setSelectedCitizenId] = useState(citizens[0]?.id ?? '');
  const [recType, setRecType] = useState<RecordType>(
    canManageVerdicts && currentAgency === 'justice' ? 'verdict' : 'citation'
  );
  const [charge, setCharge] = useState('');
  const [fineAmount, setFineAmount] = useState(1000);
  const [jailMonths, setJailMonths] = useState(0);
  const [recStatus, setRecStatus] = useState<RecordStatus>('غير مدفوعة');

  const sortedRecords = [...records].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const filtered = sortedRecords.filter((rec) => {
    const citizen = citizens.find((c) => c.id === rec.citizenId);
    const fullName = getCitizenFullName(citizen).toLowerCase();
    const natId = citizen?.nationalId ?? '';
    const q = query.trim().toLowerCase();
    const matchesSearch =
      !q ||
      rec.charge.toLowerCase().includes(q) ||
      fullName.includes(q) ||
      natId.includes(q) ||
      rec.issuerName.toLowerCase().includes(q);
    const matchesType = typeFilter === 'all' || rec.type === typeFilter;
    const matchesStatus = statusFilter === 'all' || rec.status === statusFilter;
    return matchesSearch && matchesType && matchesStatus;
  });

  const openModal = (initialType: RecordType) => {
    setSelectedCitizenId(citizens[0]?.id ?? '');
    setRecType(initialType);
    setRecStatus(initialType === 'verdict' ? 'سارية' : 'غير مدفوعة');
    setCharge('');
    setFineAmount(initialType === 'verdict' ? 5000 : 1000);
    setJailMonths(initialType === 'verdict' ? 12 : 0);
    setShowAddModal(true);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCitizenId || !charge.trim()) return;
    onAddRecord({
      citizenId: selectedCitizenId,
      charge: charge.trim(),
      type: recType,
      fineAmount: Number(fineAmount) || 0,
      jailMonths: Number(jailMonths) || 0,
      status: recStatus,
    });
    setShowAddModal(false);
  };

  const canEditStatus = (rec: CriminalRecord) => {
    if (currentAgency === 'admin') return true;
    if (canManageVerdicts) return true;
    if (currentAgency === 'police' && rec.type === 'citation') return true;
    return false;
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-white">سجل المخالفات والأحكام القضائية</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            الترويسة الرسمية المعتمدة لـ {cityName} — متابعة الغرامات وفترات العقوبة
          </p>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
          {canIssueCitations && (
            <button
              type="button"
              onClick={() => openModal('citation')}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>تسجيل مخالفة</span>
            </button>
          )}
          {canManageVerdicts && (
            <button
              type="button"
              onClick={() => openModal('verdict')}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
            >
              <Gavel className="w-4 h-4" />
              <span>إصدار حكم قضائي</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="p-3 sm:p-4 rounded-xl bg-[#111827] border border-slate-800 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث بالمواطن، الرقم الوطني، التهمة، أو اسم المُصدر..."
            className="w-full min-h-[44px] sm:min-h-0 pr-10 pl-4 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | RecordType)}
          className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
        >
          <option value="all">كل الأنواع</option>
          <option value="citation">المخالفات</option>
          <option value="verdict">الأحكام القضائية</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | RecordStatus)}
          className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
        >
          <option value="all">كل الحالات</option>
          <option value="غير مدفوعة">غير مدفوعة</option>
          <option value="مدفوعة">مدفوعة</option>
          <option value="سارية">سارية</option>
          <option value="منتهية">منتهية</option>
        </select>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="p-8 rounded-xl bg-[#111827] border border-slate-800 text-center text-sm text-slate-400">
            لا توجد قيود مطابقة للبحث.
          </div>
        ) : (
          filtered.map((rec) => {
            const citizen = citizens.find((c) => c.id === rec.citizenId);
            return (
              <div
                key={rec.id}
                className="p-4 rounded-xl bg-[#111827] border border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                    {rec.type === 'verdict' ? (
                      <>
                        <Gavel className="w-4 h-4 text-amber-400" />
                        <span className="text-amber-300">حكم قضائي</span>
                      </>
                    ) : (
                      <>
                        <FileText className="w-4 h-4 text-blue-400" />
                        <span className="text-blue-300">مخالفة</span>
                      </>
                    )}
                  </span>

                  {canEditStatus(rec) ? (
                    <select
                      value={rec.status}
                      onChange={(e) =>
                        onUpdateRecordStatus(rec.id, e.target.value as RecordStatus)
                      }
                      className={`min-h-[38px] px-2.5 py-1 rounded-md border text-xs font-semibold bg-[#0B0F19] ${getRecordStatusStyle(
                        rec.status
                      )}`}
                    >
                      <option value="غير مدفوعة">غير مدفوعة</option>
                      <option value="مدفوعة">مدفوعة</option>
                      <option value="سارية">سارية</option>
                      <option value="منتهية">منتهية</option>
                    </select>
                  ) : (
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-md border text-xs font-semibold ${getRecordStatusStyle(
                        rec.status
                      )}`}
                    >
                      {rec.status}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => citizen && onOpenCitizen(citizen.id)}
                      className="text-sm font-bold text-white hover:text-blue-400 transition-colors text-right"
                    >
                      {getCitizenFullName(citizen)}
                    </button>
                    {citizen && (
                      <span className="text-xs font-mono-tabular text-blue-300">
                        #{citizen.nationalId}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">{rec.charge}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-xs">
                  <div>
                    <span className="text-slate-400">الغرامة: </span>
                    <span className="font-mono-tabular font-semibold text-white">
                      {formatCurrency(rec.fineAmount)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">الحبس: </span>
                    <span className="font-mono-tabular text-slate-200">
                      {rec.jailMonths > 0 ? `${rec.jailMonths} شهر` : '—'}
                    </span>
                  </div>
                  <div className="col-span-2 text-slate-400">
                    المُصدر: <span className="text-slate-200">{rec.issuerName}</span> ({rec.issuerRank})
                  </div>
                  <div className="col-span-2 font-mono-tabular text-slate-500">
                    {formatDateTime(rec.createdAt)}
                  </div>
                </div>

                {canDeleteRecords && (
                  <button
                    type="button"
                    onClick={() => onDeleteRecord(rec.id)}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-red-500/30 bg-red-500/5 text-xs font-semibold text-red-400 hover:bg-red-500/15 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>حذف السجل</span>
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Records Table (md+) */}
      <div className="hidden md:block rounded-xl bg-[#111827] border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-[#0B0F19] border-b border-slate-800 text-xs font-semibold text-slate-400">
                <th className="py-3.5 px-4">النوع</th>
                <th className="py-3.5 px-4">المواطن</th>
                <th className="py-3.5 px-4">التهمة / البند القانوني</th>
                <th className="py-3.5 px-4">الغرامة</th>
                <th className="py-3.5 px-4">الحبس</th>
                <th className="py-3.5 px-4">المُصدر</th>
                <th className="py-3.5 px-4">التاريخ</th>
                <th className="py-3.5 px-4">الحالة</th>
                {canDeleteRecords && <th className="py-3.5 px-4 text-left">حذف</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={canDeleteRecords ? 9 : 8} className="py-10 text-center text-slate-400">
                    لا توجد قيود مطابقة للبحث.
                  </td>
                </tr>
              ) : (
                filtered.map((rec) => {
                  const citizen = citizens.find((c) => c.id === rec.citizenId);
                  return (
                    <tr key={rec.id} className="hover:bg-slate-800/35 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                          {rec.type === 'verdict' ? (
                            <>
                              <Gavel className="w-3.5 h-3.5 text-amber-400" />
                              <span className="text-amber-300">حكم قضائي</span>
                            </>
                          ) : (
                            <>
                              <FileText className="w-3.5 h-3.5 text-blue-400" />
                              <span className="text-blue-300">مخالفة</span>
                            </>
                          )}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => citizen && onOpenCitizen(citizen.id)}
                          className="font-semibold text-white hover:text-blue-400 transition-colors"
                        >
                          {getCitizenFullName(citizen)}
                        </button>
                        {citizen && (
                          <span className="block text-xs font-mono-tabular text-slate-400">
                            {citizen.nationalId}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-200 max-w-xs">{rec.charge}</td>
                      <td className="py-3 px-4 font-mono-tabular text-slate-200 whitespace-nowrap">
                        {formatCurrency(rec.fineAmount)}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-slate-300 whitespace-nowrap">
                        {rec.jailMonths > 0 ? `${rec.jailMonths} شهر` : '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-300">
                        <span className="block font-medium text-slate-200">{rec.issuerName}</span>
                        <span className="text-slate-500">{rec.issuerRank}</span>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono-tabular text-slate-400 whitespace-nowrap">
                        {formatDateTime(rec.createdAt)}
                      </td>
                      <td className="py-3 px-4">
                        {canEditStatus(rec) ? (
                          <select
                            value={rec.status}
                            onChange={(e) =>
                              onUpdateRecordStatus(rec.id, e.target.value as RecordStatus)
                            }
                            className={`px-2.5 py-1 rounded-md border text-xs font-semibold bg-[#0B0F19] ${getRecordStatusStyle(
                              rec.status
                            )}`}
                          >
                            <option value="غير مدفوعة">غير مدفوعة</option>
                            <option value="مدفوعة">مدفوعة</option>
                            <option value="سارية">سارية</option>
                            <option value="منتهية">منتهية</option>
                          </select>
                        ) : (
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-md border text-xs font-semibold ${getRecordStatusStyle(
                              rec.status
                            )}`}
                          >
                            {rec.status}
                          </span>
                        )}
                      </td>
                      {canDeleteRecords && (
                        <td className="py-3 px-4 text-left">
                          <button
                            type="button"
                            onClick={() => onDeleteRecord(rec.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                            title="حذف السجل"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Record Modal */}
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
                  {recType === 'verdict' ? 'إصدار حكم قضائي رسمي' : 'تسجيل مخالفة جديدة'}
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

            <form onSubmit={handleCreate} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  المواطن المعني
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

              {(currentAgency === 'admin' || (canIssueCitations && canManageVerdicts)) && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    نوع الإجراء
                  </label>
                  <select
                    value={recType}
                    onChange={(e) => {
                      const next = e.target.value as RecordType;
                      setRecType(next);
                      setRecStatus(next === 'verdict' ? 'سارية' : 'غير مدفوعة');
                    }}
                    className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  >
                    <option value="citation">مخالفة</option>
                    <option value="verdict">حكم قضائي</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  التهمة / البند القانوني
                </label>
                <textarea
                  required
                  rows={2}
                  value={charge}
                  onChange={(e) => setCharge(e.target.value)}
                  placeholder="أدخل نص التهمة أو البند القانوني..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    الغرامة ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={fineAmount}
                    onChange={(e) => setFineAmount(Number(e.target.value))}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    مدة الحبس (شهر)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={jailMonths}
                    onChange={(e) => setJailMonths(Number(e.target.value))}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    الحالة
                  </label>
                  <select
                    value={recStatus}
                    onChange={(e) => setRecStatus(e.target.value as RecordStatus)}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  >
                    <option value="غير مدفوعة">غير مدفوعة</option>
                    <option value="مدفوعة">مدفوعة</option>
                    <option value="سارية">سارية</option>
                    <option value="منتهية">منتهية</option>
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
                  className={`w-full sm:w-auto min-h-[44px] sm:min-h-0 px-5 py-2 rounded-lg text-xs font-semibold text-white ${
                    recType === 'verdict'
                      ? 'bg-amber-600 hover:bg-amber-500'
                      : 'bg-blue-600 hover:bg-blue-500'
                  }`}
                >
                  اعتماد وحفظ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
