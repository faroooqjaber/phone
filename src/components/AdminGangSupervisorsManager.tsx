import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Megaphone,
  Plus,
  Power,
  Search,
  ShieldCheck,
  Skull,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  Citizen,
  Gang,
  GangAnnouncementPriority,
  GangBroadcastLog,
  GangSupervisor,
} from '../types/mdt';
import { formatDateTime, getCitizenFullName } from '../utils/mdtHelpers';
import { AvatarBadge } from './phone/AvatarBadge';

interface AdminGangSupervisorsManagerProps {
  gangs: Gang[];
  citizens: Citizen[];
  gangSupervisors: GangSupervisor[];
  gangBroadcastLogs: GangBroadcastLog[];
  actorName: string;
  onSaveSupervisor: (supervisor: GangSupervisor, isNew: boolean) => Promise<void> | void;
  onDeleteSupervisor: (supervisorId: string) => Promise<void> | void;
}

const PRIORITY_BADGES: Record<
  GangAnnouncementPriority,
  { label: string; badgeClass: string }
> = {
  normal: {
    label: 'عادي',
    badgeClass: 'bg-slate-700/60 border-slate-600/70 text-slate-200',
  },
  important: {
    label: 'هام',
    badgeClass: 'bg-amber-500/15 border-amber-500/40 text-amber-300',
  },
  urgent: {
    label: 'عاجل',
    badgeClass: 'bg-red-500/20 border-red-500/45 text-red-300',
  },
};

export const AdminGangSupervisorsManager: React.FC<AdminGangSupervisorsManagerProps> = ({
  gangs,
  citizens,
  gangSupervisors,
  gangBroadcastLogs,
  actorName,
  onSaveSupervisor,
  onDeleteSupervisor,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [nationalIdInput, setNationalIdInput] = useState('');
  const [selectedCitizenId, setSelectedCitizenId] = useState('');
  const [assignedGangIds, setAssignedGangIds] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [notesInput, setNotesInput] = useState('');
  const [editingSupervisorId, setEditingSupervisorId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const selectedCitizen = useMemo(() => {
    const trimmedNid = nationalIdInput.trim();
    if (/^\d{6}$/.test(trimmedNid)) {
      const byNid = citizens.find((c) => c.nationalId === trimmedNid);
      if (byNid) return byNid;
    }
    return citizens.find((c) => c.id === selectedCitizenId) ?? null;
  }, [citizens, nationalIdInput, selectedCitizenId]);

  const existingRecordForSelected = useMemo(() => {
    if (!selectedCitizen) return null;
    return (
      gangSupervisors.find(
        (s) => s.citizenId === selectedCitizen.id || s.id === `gsup-${selectedCitizen.id}`
      ) ?? null
    );
  }, [gangSupervisors, selectedCitizen]);

  const handlePickCitizenByDropdown = (cid: string) => {
    setFormError(null);
    setSelectedCitizenId(cid);
    const cit = citizens.find((c) => c.id === cid);
    setNationalIdInput(cit?.nationalId ?? '');
    if (cit) {
      const existing = gangSupervisors.find(
        (s) => s.citizenId === cit.id || s.id === `gsup-${cit.id}`
      );
      if (existing) {
        setEditingSupervisorId(existing.id);
        setAssignedGangIds(
          existing.assignedGangIds.filter((gid) => gangs.some((g) => g.id === gid))
        );
        setIsActive(existing.active);
        setNotesInput(existing.notes ?? '');
      } else {
        setEditingSupervisorId(null);
        setAssignedGangIds([]);
        setIsActive(true);
        setNotesInput('');
      }
    }
  };

  const handleNationalIdChange = (raw: string) => {
    const clean = raw.replace(/\D/g, '').slice(0, 6);
    setNationalIdInput(clean);
    setFormError(null);
    if (clean.length === 6) {
      const matched = citizens.find((c) => c.nationalId === clean);
      if (matched) {
        setSelectedCitizenId(matched.id);
        const existing = gangSupervisors.find(
          (s) => s.citizenId === matched.id || s.id === `gsup-${matched.id}`
        );
        if (existing) {
          setEditingSupervisorId(existing.id);
          setAssignedGangIds(
            existing.assignedGangIds.filter((gid) => gangs.some((g) => g.id === gid))
          );
          setIsActive(existing.active);
          setNotesInput(existing.notes ?? '');
        } else {
          setEditingSupervisorId(null);
        }
      }
    }
  };

  const startEditingSupervisor = (sup: GangSupervisor) => {
    setFormError(null);
    setEditingSupervisorId(sup.id);
    setSelectedCitizenId(sup.citizenId);
    setNationalIdInput(sup.nationalId);
    setAssignedGangIds(
      sup.assignedGangIds.filter((gid) => gangs.some((g) => g.id === gid))
    );
    setIsActive(sup.active);
    setNotesInput(sup.notes ?? '');
  };

  const resetForm = () => {
    setEditingSupervisorId(null);
    setSelectedCitizenId('');
    setNationalIdInput('');
    setAssignedGangIds([]);
    setIsActive(true);
    setNotesInput('');
    setFormError(null);
  };

  const toggleGangAssignment = (gangId: string) => {
    setFormError(null);
    setAssignedGangIds((prev) =>
      prev.includes(gangId) ? prev.filter((id) => id !== gangId) : [...prev, gangId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!selectedCitizen) {
      setFormError('يرجى إدخال رقم وطني صحيح (6 أرقام) أو اختيار المواطن من القائمة.');
      return;
    }
    if (assignedGangIds.length === 0) {
      setFormError('يجب تحديد عصابة واحدة على الأقل ضمن نطاق مسؤول العصابات.');
      return;
    }
    const existing =
      gangSupervisors.find((s) => s.id === editingSupervisorId) ?? existingRecordForSelected;
    const now = new Date().toISOString();
    const record: GangSupervisor = {
      id: existing ? existing.id : `gsup-${selectedCitizen.id}`,
      citizenId: selectedCitizen.id,
      nationalId: selectedCitizen.nationalId,
      citizenName: getCitizenFullName(selectedCitizen),
      assignedGangIds: assignedGangIds.filter((gid) => gangs.some((g) => g.id === gid)),
      active: isActive,
      notes: notesInput.trim() || undefined,
      assignedBy: actorName || 'الأدمن',
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    setSaving(true);
    try {
      await onSaveSupervisor(record, !existing);
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const filteredSupervisors = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return [...gangSupervisors]
      .filter((sup) => {
        if (!q) return true;
        return (
          sup.citizenName.toLowerCase().includes(q) ||
          sup.nationalId.toLowerCase().includes(q) ||
          (sup.notes ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [gangSupervisors, searchTerm]);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="p-4 sm:p-5 rounded-xl bg-[#111827] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">إدارة مسؤولي العصابات</h2>
            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
              تعيين مشرفين من اللاعبين عبر الرقم الوطني أو الحساب وتحديد العصابات المصرح لكل مسؤول بمتابعتها وإرسال التعميمات الجماعية لها فقط.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono-tabular shrink-0">
          <span className="px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-amber-300 font-bold">
            المسؤولون: {gangSupervisors.length}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-emerald-300 font-bold">
            النشطون: {gangSupervisors.filter((s) => s.active).length}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Assignment & Edit Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 p-4 sm:p-5 rounded-xl bg-[#111827] border border-slate-800 space-y-4 h-fit"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-white">
                {editingSupervisorId || existingRecordForSelected
                  ? 'تعديل صلاحية مسؤول العصابات'
                  : 'تعيين مسؤول عصابات جديد'}
              </h3>
            </div>
            {(editingSupervisorId || selectedCitizenId || nationalIdInput) && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300"
              >
                <X className="w-3.5 h-3.5" />
                <span>إلغاء</span>
              </button>
            )}
          </div>

          {/* Search by National ID + Dropdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                البحث بالرقم الوطني (6 أرقام)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                dir="ltr"
                value={nationalIdInput}
                onChange={(e) => handleNationalIdChange(e.target.value)}
                placeholder="مثال: 102030"
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm font-mono-tabular text-white text-right focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                أو اختيار حساب المواطن
              </label>
              <select
                value={selectedCitizen?.id ?? selectedCitizenId}
                onChange={(e) => handlePickCitizenByDropdown(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
              >
                <option value="">— اختر المواطن —</option>
                {citizens.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getCitizenFullName(c)} — #{c.nationalId}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Selected Citizen Preview */}
          {selectedCitizen ? (
            <div className="p-3 rounded-xl bg-[#0B0F19] border border-amber-500/30 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <AvatarBadge
                  avatarUrl={selectedCitizen.avatarUrl}
                  name={getCitizenFullName(selectedCitizen)}
                  sizeClass="w-10 h-10"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    {getCitizenFullName(selectedCitizen)}
                  </p>
                  <p className="text-[11px] font-mono-tabular text-amber-300">
                    الرقم الوطني: #{selectedCitizen.nationalId}
                  </p>
                </div>
              </div>
              {existingRecordForSelected && (
                <span className="px-2 py-1 rounded-md bg-amber-500/15 border border-amber-500/35 text-[10px] font-bold text-amber-300 shrink-0">
                  مسؤول حالي — سيتم التحديث
                </span>
              )}
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-[#0B0F19] border border-slate-800 text-[11px] text-slate-400">
              أدخل الرقم الوطني المكون من 6 أرقام أو اختر لاعباً من القائمة لتحديد العصابات التابعة له.
            </div>
          )}

          {/* Gang Multi-select Checkboxes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-300">
                العصابات التابعة للمسؤول ({assignedGangIds.length} / {gangs.length})
              </label>
              {gangs.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAssignedGangIds(gangs.map((g) => g.id))}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300"
                  >
                    تحديد الكل
                  </button>
                  <button
                    type="button"
                    onClick={() => setAssignedGangIds([])}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-400"
                  >
                    إلغاء الكل
                  </button>
                </div>
              )}
            </div>

            {gangs.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#0B0F19] border border-slate-800 text-center text-xs text-slate-500">
                لا توجد عصابات مضافة في النظام بعد. قم بإنشاء العصابات من تبويب "إدارة العصابات والخريطة" أولاً.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-1">
                {gangs.map((gang) => {
                  const checked = assignedGangIds.includes(gang.id);
                  return (
                    <button
                      key={gang.id}
                      type="button"
                      onClick={() => toggleGangAssignment(gang.id)}
                      className={`p-2.5 rounded-xl border text-right flex items-center justify-between gap-2 transition-colors ${
                        checked
                          ? 'bg-amber-500/12 border-amber-500/50 text-white'
                          : 'bg-[#0B0F19] border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {gang.logoUrl ? (
                          <img
                            src={gang.logoUrl}
                            alt={gang.name}
                            className="w-7 h-7 rounded-lg object-cover border border-slate-700 shrink-0"
                          />
                        ) : (
                          <span
                            className="w-7 h-7 rounded-lg flex items-center justify-center border shrink-0"
                            style={{
                              backgroundColor: `${gang.color}22`,
                              borderColor: `${gang.color}66`,
                            }}
                          >
                            <Skull className="w-3.5 h-3.5" style={{ color: gang.color }} />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{gang.name}</p>
                          <span
                            className="inline-block w-3 h-1 rounded-full"
                            style={{ backgroundColor: gang.color }}
                          />
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-amber-500 border-amber-400 text-slate-950'
                            : 'border-slate-700 bg-slate-900'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Toggle + Optional Notes */}
          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#0B0F19] border border-slate-800 cursor-pointer">
            <div>
              <p className="text-xs font-bold text-white">تفعيل صلاحية مسؤول العصابات</p>
              <p className="text-[11px] text-slate-400">
                عند التعطيل يتم إخفاء قسم مسؤول العصابات فوراً مع بقاء سجل التكليف محفوظاً.
              </p>
            </div>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 accent-amber-500"
            />
          </label>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              ملاحظات التكليف (اختياري)
            </label>
            <input
              type="text"
              maxLength={250}
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
              placeholder="مثال: مسؤول متابعة عصابات المنطقة الشرقية..."
              className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          {formError && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/35 text-xs text-red-300">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={saving || gangs.length === 0}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-45 text-xs font-bold text-white transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>
              {saving
                ? 'جارٍ الحفظ...'
                : editingSupervisorId || existingRecordForSelected
                  ? 'حفظ تعديلات مسؤول العصابات'
                  : 'اعتماد وتعيين مسؤول العصابات'}
            </span>
          </button>
        </form>

        {/* Assigned Supervisors Directory + Recent Broadcast Logs */}
        <div className="xl:col-span-7 space-y-5">
          <div className="rounded-xl bg-[#111827] border border-slate-800 overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-white">
                قائمة مسؤولي العصابات ({filteredSupervisors.length})
              </h3>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="بحث بالاسم أو الرقم الوطني..."
                  className="w-full min-h-[36px] pr-8 pl-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                />
              </div>
            </div>

            {filteredSupervisors.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                لا يوجد مسؤولو عصابات مضافون حالياً.
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {filteredSupervisors.map((sup) => {
                  const cit = citizens.find((c) => c.id === sup.citizenId);
                  const assignedGangs = gangs.filter((g) => sup.assignedGangIds.includes(g.id));
                  return (
                    <div key={sup.id} className="p-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarBadge
                            avatarUrl={cit?.avatarUrl}
                            name={sup.citizenName}
                            sizeClass="w-10 h-10"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold text-white truncate">
                                {sup.citizenName}
                              </span>
                              <span className="text-xs font-mono-tabular text-amber-300">
                                #{sup.nationalId}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                  sup.active
                                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                    : 'bg-slate-800 border-slate-700 text-slate-400'
                                }`}
                              >
                                {sup.active ? 'نشط' : 'موقوف مؤقتاً'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              بواسطة {sup.assignedBy} · آخر تحديث: {formatDateTime(sup.updatedAt)}
                            </p>
                            {sup.notes && (
                              <p className="text-[11px] text-slate-300 mt-1">{sup.notes}</p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditingSupervisor(sup)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-white"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-amber-300" />
                            <span>تعديل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onSaveSupervisor(
                                {
                                  ...sup,
                                  active: !sup.active,
                                  assignedBy: actorName || sup.assignedBy,
                                  updatedAt: new Date().toISOString(),
                                },
                                false
                              )
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold ${
                              sup.active
                                ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700'
                                : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>{sup.active ? 'تعطيل' : 'تفعيل'}</span>
                          </button>

                          {confirmDeleteId === sup.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteSupervisor(sup.id);
                                  setConfirmDeleteId(null);
                                  if (editingSupervisorId === sup.id) resetForm();
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-[11px] font-bold text-white"
                              >
                                تأكيد الإزالة
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1.5 rounded-lg bg-slate-800 text-[11px] text-slate-300"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(sup.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-[11px] font-semibold text-red-300"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>إزالة</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Assigned Gangs Chips */}
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        <span className="text-[11px] text-slate-400 ml-1">
                          العصابات التابعة ({assignedGangs.length}):
                        </span>
                        {assignedGangs.length === 0 ? (
                          <span className="text-[11px] text-amber-400">
                            لم تعد هناك عصابات نشطة ضمن هذه القائمة — يرجى التحديث.
                          </span>
                        ) : (
                          assignedGangs.map((g) => (
                            <span
                              key={g.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B0F19] border text-[11px] font-bold text-white"
                              style={{ borderColor: `${g.color}66` }}
                            >
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: g.color }}
                              />
                              <span>{g.name}</span>
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Audit Log of Mass Announcements */}
          <div className="rounded-xl bg-[#111827] border border-slate-800 overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white">
                  سجل التعميمات الجماعية الصادرة ({gangBroadcastLogs.length})
                </h3>
              </div>
            </div>
            {gangBroadcastLogs.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">
                لم يتم إرسال أي تعميمات جماعية من مسؤولي العصابات بعد.
              </p>
            ) : (
              <div className="divide-y divide-slate-800/80 max-h-80 overflow-y-auto">
                {[...gangBroadcastLogs]
                  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                  .slice(0, 30)
                  .map((log) => {
                    const pr = PRIORITY_BADGES[log.priority] ?? PRIORITY_BADGES.normal;
                    return (
                      <div key={log.id} className="p-3.5 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${pr.badgeClass}`}>
                              {pr.label}
                            </span>
                            <span className="font-bold text-white">
                              {log.supervisorName} (#{log.supervisorNationalId})
                            </span>
                            {log.title && (
                              <span className="text-amber-300 font-semibold">— {log.title}</span>
                            )}
                          </div>
                          <span className="text-[10px] font-mono-tabular text-slate-500">
                            {formatDateTime(log.createdAt)}
                          </span>
                        </div>
                        <p className="text-slate-200 leading-relaxed break-words">{log.content}</p>
                        <p className="text-[10px] text-slate-400">
                          الجهات المستهدفة ({log.targetGangNames.length}):{' '}
                          {log.targetGangNames.join('، ')}
                        </p>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
