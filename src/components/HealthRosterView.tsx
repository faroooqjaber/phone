import React, { useRef, useState } from 'react';
import {
  UserPlus,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
  Download,
  Upload,
  Building2,
  Search,
  X,
  Lock,
} from 'lucide-react';
import {
  ALL_HEALTH_SPECIALTIES,
  Citizen,
  Department,
  HealthOfficer,
  HealthRank,
  OfficerDutyStatus,
} from '../types/mdt';
import { getCitizenFullName } from '../utils/mdtHelpers';
import { getDutyStatusArabic, getDutyStatusStyle } from '../utils/statusStyles';
import { ConfirmDialog } from './ConfirmDialog';
import { CityEmblem } from './CityEmblem';

interface HealthRosterViewProps {
  roster: HealthOfficer[];
  citizens: Citizen[];
  healthRanks: HealthRank[];
  healthDepartments: Department[];
  canManageRoster: boolean; // true ONLY when Health Command Mode unlocked or Admin
  isHealthUser: boolean;
  onOpenHealthCommandModal?: () => void;
  onOpenCitizen: (citizenId: string) => void;
  onHireHealthOfficer: (payload: {
    citizenId: string;
    rankId: string;
    departmentId: string;
    unit: string;
    position: string;
    status: OfficerDutyStatus;
    points: number;
    specialties: string[];
    comments: string;
    createLoginAccount?: boolean;
  }) => string | null;
  onUpdateHealthOfficer: (
    officerId: string,
    updates: Partial<Omit<HealthOfficer, 'id' | 'citizenId' | 'hiredAt'>>
  ) => string | null;
  onPromoteDemoteHealth: (officerId: string, direction: 'up' | 'down') => void;
  onFireHealthOfficer: (officerId: string) => void;
  onAddHealthDepartment: (payload: {
    code: string;
    name: string;
    description: string;
  }) => string | null;
  onUpdateHealthDepartment: (
    id: string,
    payload: { code: string; name: string; description: string }
  ) => string | null;
  onDeleteHealthDepartment: (id: string) => string | null;
  onExportHealthCsv: () => void;
  onImportHealthCsvText: (csvText: string) => void;
}

export const HealthRosterView: React.FC<HealthRosterViewProps> = ({
  roster,
  citizens,
  healthRanks,
  healthDepartments,
  canManageRoster,
  isHealthUser,
  onOpenHealthCommandModal,
  onOpenCitizen,
  onHireHealthOfficer,
  onUpdateHealthOfficer,
  onPromoteDemoteHealth,
  onFireHealthOfficer,
  onAddHealthDepartment,
  onUpdateHealthDepartment,
  onDeleteHealthDepartment,
  onExportHealthCsv,
  onImportHealthCsvText,
}) => {
  const [selectedDeptId, setSelectedDeptId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showOfficerModal, setShowOfficerModal] = useState(false);
  const [editingOfficer, setEditingOfficer] = useState<HealthOfficer | null>(null);
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [fireTarget, setFireTarget] = useState<HealthOfficer | null>(null);

  // Officer form state
  const [citizenId, setCitizenId] = useState('');
  const [status, setStatus] = useState<OfficerDutyStatus>('Available');
  const [rankId, setRankId] = useState('');
  const [position, setPosition] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [unit, setUnit] = useState('');
  const [points, setPoints] = useState(0);
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [w1, setW1] = useState(false);
  const [w2, setW2] = useState(false);
  const [w3, setW3] = useState(false);
  const [comments, setComments] = useState('');
  const [createAccount, setCreateAccount] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  // Department form state
  const [deptEditId, setDeptEditId] = useState<string | null>(null);
  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [deptError, setDeptError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const sortedRanks = [...healthRanks].sort((a, b) => a.order - b.order);
  const rankOrderMap = new Map(sortedRanks.map((r) => [r.id, r.order]));

  const rosterCitizenIds = new Set(roster.map((o) => o.citizenId));
  const availableCitizensToHire = citizens.filter((c) => !rosterCitizenIds.has(c.id));

  const filteredRoster = [...roster]
    .filter((o) => {
      const matchesDept = selectedDeptId === 'all' || o.departmentId === selectedDeptId;
      const citizen = citizens.find((c) => c.id === o.citizenId);
      const name = getCitizenFullName(citizen).toLowerCase();
      const natId = citizen?.nationalId ?? '';
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        name.includes(q) ||
        natId.includes(q) ||
        o.unit.toLowerCase().includes(q) ||
        o.position.toLowerCase().includes(q);
      return matchesDept && matchesSearch;
    })
    .sort((a, b) => {
      const orderA = rankOrderMap.get(a.rankId) ?? 999;
      const orderB = rankOrderMap.get(b.rankId) ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      return a.unit.localeCompare(b.unit);
    });

  const openHireModal = () => {
    setEditingOfficer(null);
    setFormError(null);
    setCitizenId(availableCitizensToHire[0]?.id ?? '');
    setStatus('Available');
    setRankId(sortedRanks[sortedRanks.length - 1]?.id ?? '');
    setPosition('');
    setDepartmentId(healthDepartments[0]?.id ?? '');
    setUnit('');
    setPoints(0);
    setSpecialties([]);
    setW1(false);
    setW2(false);
    setW3(false);
    setComments('');
    setCreateAccount(true);
    setShowOfficerModal(true);
  };

  const openEditModal = (officer: HealthOfficer) => {
    setEditingOfficer(officer);
    setFormError(null);
    setCitizenId(officer.citizenId ?? '');
    setStatus(officer.status ?? 'Available');
    setRankId(officer.rankId ?? '');
    setPosition(officer.position ?? '');
    setDepartmentId(officer.departmentId ?? '');
    setUnit(officer.unit ?? '');
    setPoints(officer.points ?? 0);
    setSpecialties(officer.specialties ?? []);
    setW1(Boolean(officer.warnings?.w1));
    setW2(Boolean(officer.warnings?.w2));
    setW3(Boolean(officer.warnings?.w3));
    setComments(officer.comments ?? '');
    setCreateAccount(false);
    setShowOfficerModal(true);
  };

  const toggleSpecialty = (sp: string) => {
    setSpecialties((prev) =>
      prev.includes(sp) ? prev.filter((item) => item !== sp) : [...prev, sp]
    );
  };

  const handleSaveOfficer = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!unit.trim()) {
      setFormError('رمز الوحدة الطبية (Unit) مطلوب.');
      return;
    }

    if (editingOfficer) {
      const err = onUpdateHealthOfficer(editingOfficer.id, {
        status,
        rankId,
        position: position.trim(),
        departmentId,
        unit: unit.trim(),
        points: Number(points) || 0,
        specialties,
        warnings: { w1, w2, w3 },
        comments: comments.trim(),
      });
      if (err) {
        setFormError(err);
        return;
      }
      setShowOfficerModal(false);
    } else {
      if (!citizenId) {
        setFormError('يرجى اختيار مواطن لتوظيفه في الكادر الطبي.');
        return;
      }
      const err = onHireHealthOfficer({
        citizenId,
        rankId,
        departmentId,
        unit: unit.trim(),
        position: position.trim(),
        status,
        points: Number(points) || 0,
        specialties,
        comments: comments.trim(),
        createLoginAccount: createAccount,
      });
      if (err) {
        setFormError(err);
        return;
      }
      setShowOfficerModal(false);
    }
  };

  const handleSaveDept = (e: React.FormEvent) => {
    e.preventDefault();
    setDeptError(null);
    if (!deptCode.trim() || !deptName.trim()) {
      setDeptError('رمز القسم واسم القسم مطلوبان.');
      return;
    }
    const err = deptEditId
      ? onUpdateHealthDepartment(deptEditId, {
          code: deptCode.trim().toUpperCase(),
          name: deptName.trim(),
          description: deptDesc.trim(),
        })
      : onAddHealthDepartment({
          code: deptCode.trim().toUpperCase(),
          name: deptName.trim(),
          description: deptDesc.trim(),
        });
    if (err) {
      setDeptError(err);
      return;
    }
    setDeptEditId(null);
    setDeptCode('');
    setDeptName('');
    setDeptDesc('');
  };

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportHealthCsvText(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-white">
              كشف المسعفين والأطباء (EMS Roster)
            </h1>
            {!canManageRoster && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded border border-slate-700 bg-[#111827] text-xs text-slate-400">
                <Lock className="w-3 h-3" />
                <span>للقراءة فقط</span>
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            إدارة كادر وزارة الصحة، الرتب الطبية، أرقام الوحدات الإسعافية، التخصصات والإنذارات
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
          <button
            type="button"
            onClick={onExportHealthCsv}
            className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#111827] hover:bg-slate-800 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>تصدير CSV</span>
          </button>

          {canManageRoster ? (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#111827] hover:bg-slate-800 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span>استيراد CSV</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => setShowDeptModal(true)}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#111827] hover:bg-slate-800 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap"
              >
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span>الأقسام الطبية</span>
              </button>

              <button
                type="button"
                onClick={openHireModal}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>توظيف مسعف / طبيب</span>
              </button>
            </>
          ) : (
            isHealthUser &&
            onOpenHealthCommandModal && (
              <button
                type="button"
                onClick={onOpenHealthCommandModal}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-500/40 bg-emerald-600/10 hover:bg-emerald-600/20 text-xs font-semibold text-emerald-300 transition-colors whitespace-nowrap"
              >
                <CityEmblem variant="health" size={16} className="shrink-0" />
                <span>فتح قيادة الصحة</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Department Tabs & Search */}
      <div className="p-3 sm:p-4 rounded-xl bg-[#111827] border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-lg bg-[#0B0F19] border border-slate-800 overflow-x-auto">
          <button
            type="button"
            onClick={() => setSelectedDeptId('all')}
            className={`px-3.5 min-h-[38px] sm:min-h-0 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              selectedDeptId === 'all'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            الكل ({roster.length})
          </button>
          {healthDepartments.map((dept) => {
            const count = roster.filter((o) => o.departmentId === dept.id).length;
            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => setSelectedDeptId(dept.id)}
                className={`px-3.5 min-h-[38px] sm:min-h-0 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  selectedDeptId === dept.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {dept.code} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative md:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث باسم المسعف، الكود الطبي، أو المنصب..."
            className="w-full min-h-[44px] sm:min-h-0 pr-10 pl-4 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="md:hidden space-y-3">
        {filteredRoster.length === 0 ? (
          <div className="p-8 rounded-xl bg-[#111827] border border-slate-800 text-center text-sm text-slate-400">
            لا يوجد مسعفون مسجلون في هذا القسم حالياً.
          </div>
        ) : (
          filteredRoster.map((officer) => {
            const citizen = citizens.find((c) => c.id === officer.citizenId);
            const rank = healthRanks.find((r) => r.id === officer.rankId);
            const dept = healthDepartments.find((d) => d.id === officer.departmentId);

            return (
              <div
                key={officer.id}
                className="p-4 rounded-xl bg-[#111827] border border-slate-800 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => citizen && onOpenCitizen(citizen.id)}
                      className="text-base font-bold text-white hover:text-emerald-400 transition-colors text-right block truncate max-w-full"
                    >
                      {getCitizenFullName(citizen)}
                    </button>
                    {citizen && (
                      <p className="text-xs font-mono-tabular text-slate-400 mt-0.5">
                        #{citizen.nationalId}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono-tabular text-xs font-bold text-white bg-[#0B0F19] border border-slate-700 px-2.5 py-1 rounded">
                      {officer.unit}
                    </span>
                    <span
                      className={`inline-flex px-2 py-1 rounded border text-xs font-semibold ${getDutyStatusStyle(
                        officer.status
                      )}`}
                    >
                      {getDutyStatusArabic(officer.status)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-xs">
                  <div>
                    <span className="text-slate-400">الرتبة: </span>
                    <span className="text-slate-100 font-semibold">{rank?.name ?? 'غير محدد'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">القسم: </span>
                    <span className="font-mono-tabular font-bold text-emerald-300">
                      {dept?.code ?? '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">المنصب: </span>
                    <span className="text-slate-200">{officer.position || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">النقاط: </span>
                    <span className="font-mono-tabular font-bold text-amber-300">
                      {officer.points}
                    </span>
                  </div>
                </div>

                {canManageRoster && (
                  <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => onPromoteDemoteHealth(officer.id, 'up')}
                      className="min-h-[44px] inline-flex flex-col items-center justify-center gap-0.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-emerald-400 text-[11px] font-semibold"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      <span>ترقية</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onPromoteDemoteHealth(officer.id, 'down')}
                      className="min-h-[44px] inline-flex flex-col items-center justify-center gap-0.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-amber-400 text-[11px] font-semibold"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                      <span>تنزيل</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(officer)}
                      className="min-h-[44px] inline-flex flex-col items-center justify-center gap-0.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-blue-400 text-[11px] font-semibold"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>تعديل</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFireTarget(officer)}
                      className="min-h-[44px] inline-flex flex-col items-center justify-center gap-0.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-red-400 text-[11px] font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>فصل</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Roster Table (md+) */}
      <div className="hidden md:block rounded-xl bg-[#111827] border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-[#0B0F19] border-b border-slate-800 text-xs font-semibold text-slate-400">
                <th className="py-3.5 px-3">المسعف / الطبيب</th>
                <th className="py-3.5 px-3">الحالة الميدانية</th>
                <th className="py-3.5 px-3">الرتبة الطبية</th>
                <th className="py-3.5 px-3">المنصب</th>
                <th className="py-3.5 px-3">القسم</th>
                <th className="py-3.5 px-3">الكود الطبي</th>
                <th className="py-3.5 px-3">النقاط</th>
                <th className="py-3.5 px-3">التخصصات</th>
                <th className="py-3.5 px-3">الإنذارات</th>
                <th className="py-3.5 px-3">الملاحظات</th>
                {canManageRoster && <th className="py-3.5 px-3 text-left">إدارة القيادة</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-sm">
              {filteredRoster.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManageRoster ? 11 : 10}
                    className="py-10 text-center text-slate-400"
                  >
                    لا يوجد مسعفون مسجلون في هذا القسم حالياً.
                  </td>
                </tr>
              ) : (
                filteredRoster.map((officer) => {
                  const citizen = citizens.find((c) => c.id === officer.citizenId);
                  const rank = healthRanks.find((r) => r.id === officer.rankId);
                  const dept = healthDepartments.find((d) => d.id === officer.departmentId);

                  return (
                    <tr key={officer.id} className="hover:bg-slate-800/35 transition-colors">
                      <td className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => citizen && onOpenCitizen(citizen.id)}
                          className="font-semibold text-white hover:text-emerald-400 transition-colors"
                        >
                          {getCitizenFullName(citizen)}
                        </button>
                        {citizen && (
                          <span className="block text-xs font-mono-tabular text-slate-500">
                            #{citizen.nationalId}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded border text-xs font-semibold ${getDutyStatusStyle(
                            officer.status
                          )}`}
                        >
                          {getDutyStatusArabic(officer.status)}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-slate-200 whitespace-nowrap font-medium">
                        {rank?.name ?? 'غير محدد'}
                      </td>

                      <td className="py-3 px-3 text-xs text-slate-300 whitespace-nowrap">
                        {officer.position || '—'}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="font-mono-tabular text-xs font-bold text-emerald-300">
                          {dept?.code ?? '—'}
                        </span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="font-mono-tabular font-bold text-white bg-[#0B0F19] border border-slate-700 px-2.5 py-0.5 rounded">
                          {officer.unit}
                        </span>
                      </td>

                      <td className="py-3 px-3 font-mono-tabular font-semibold text-amber-300 whitespace-nowrap">
                        {officer.points}
                      </td>

                      <td className="py-3 px-3">
                        {officer.specialties.length === 0 ? (
                          <span className="text-xs text-slate-500">—</span>
                        ) : (
                          <div className="flex flex-wrap gap-1 max-w-[180px]">
                            {officer.specialties.map((sp) => (
                              <span
                                key={sp}
                                className="px-1.5 py-0.5 rounded bg-slate-800 text-[11px] font-medium text-slate-200"
                              >
                                {sp}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1 font-mono-tabular text-xs">
                          <span
                            className={`px-1.5 py-0.5 rounded border ${
                              officer.warnings.w1
                                ? 'bg-red-500/20 border-red-500/50 text-red-300'
                                : 'bg-[#0B0F19] border-slate-800 text-slate-600'
                            }`}
                          >
                            W1
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded border ${
                              officer.warnings.w2
                                ? 'bg-red-500/20 border-red-500/50 text-red-300'
                                : 'bg-[#0B0F19] border-slate-800 text-slate-600'
                            }`}
                          >
                            W2
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded border ${
                              officer.warnings.w3
                                ? 'bg-red-500/20 border-red-500/50 text-red-300'
                                : 'bg-[#0B0F19] border-slate-800 text-slate-600'
                            }`}
                          >
                            W3
                          </span>
                        </div>
                      </td>

                      <td
                        className="py-3 px-3 text-xs text-slate-400 max-w-[180px] truncate"
                        title={officer.comments}
                      >
                        {officer.comments || '—'}
                      </td>

                      {canManageRoster && (
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onPromoteDemoteHealth(officer.id, 'up')}
                              className="p-1.5 rounded bg-[#0B0F19] border border-slate-800 text-emerald-400 hover:bg-emerald-500/10"
                              title="ترقية للرتبة الأعلى"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onPromoteDemoteHealth(officer.id, 'down')}
                              className="p-1.5 rounded bg-[#0B0F19] border border-slate-800 text-amber-400 hover:bg-amber-500/10"
                              title="تنزيل للرتبة الأدنى"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(officer)}
                              className="p-1.5 rounded bg-[#0B0F19] border border-slate-800 text-blue-400 hover:bg-blue-500/10"
                              title="تعديل بيانات المسعف"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setFireTarget(officer)}
                              className="p-1.5 rounded bg-[#0B0F19] border border-slate-800 text-red-400 hover:bg-red-500/10"
                              title="فصل المسعف"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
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

      {/* Hire / Edit Health Officer Modal */}
      {showOfficerModal && canManageRoster && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-[95vw] sm:w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl bg-[#111827] border border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 bg-[#0B0F19] border-b border-slate-800 shrink-0">
              <h3 className="text-sm sm:text-base font-bold text-white truncate">
                {editingOfficer ? 'تعديل بيانات الكادر الطبي' : 'توظيف مسعف أو طبيب جديد'}
              </h3>
              <button
                type="button"
                onClick={() => setShowOfficerModal(false)}
                className="text-slate-400 hover:text-white min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveOfficer} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
              {!editingOfficer ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    اختيار المواطن
                  </label>
                  {availableCitizensToHire.length === 0 ? (
                    <p className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/30 p-3 rounded-lg">
                      جميع المواطنين المسجلين موظفون في وزارة الصحة حالياً.
                    </p>
                  ) : (
                    <select
                      required
                      value={citizenId}
                      onChange={(e) => setCitizenId(e.target.value)}
                      className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                    >
                      {availableCitizensToHire.map((c) => (
                        <option key={c.id} value={c.id}>
                          {getCitizenFullName(c)} — الرقم الوطني: {c.nationalId}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-slate-200">
                  المسعف:{' '}
                  <strong>
                    {getCitizenFullName(citizens.find((c) => c.id === editingOfficer.citizenId))}
                  </strong>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    الرتبة الطبية
                  </label>
                  <select
                    value={rankId}
                    onChange={(e) => setRankId(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  >
                    {sortedRanks.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    القسم الطبي
                  </label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  >
                    {healthDepartments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} — {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    الكود الطبي (Unit) — فريد
                  </label>
                  <input
                    type="text"
                    required
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="مثال: M-105"
                    dir="ltr"
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm font-mono-tabular text-white text-right"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    الحالة الميدانية
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as OfficerDutyStatus)}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  >
                    <option value="Available">Available</option>
                    <option value="Busy">Busy</option>
                    <option value="Off Duty">Off Duty</option>
                    <option value="Exception">Exception</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    المنصب (اختياري)
                  </label>
                  <input
                    type="text"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    placeholder="EMS Director / Surgeon..."
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    النقاط (Points)
                  </label>
                  <input
                    type="number"
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value))}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm font-mono-tabular text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">
                    التخصصات الطبية
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ALL_HEALTH_SPECIALTIES.map((sp) => (
                      <label
                        key={sp}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-slate-200 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={specialties.includes(sp)}
                          onChange={() => toggleSpecialty(sp)}
                        />
                        <span>{sp}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">
                    سجل الإنذارات
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-slate-200 cursor-pointer">
                      <input type="checkbox" checked={w1} onChange={(e) => setW1(e.target.checked)} />
                      <span>W1</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-slate-200 cursor-pointer">
                      <input type="checkbox" checked={w2} onChange={(e) => setW2(e.target.checked)} />
                      <span>W2</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-slate-200 cursor-pointer">
                      <input type="checkbox" checked={w3} onChange={(e) => setW3(e.target.checked)} />
                      <span>W3</span>
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  الملاحظات
                </label>
                <textarea
                  rows={2}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                />
              </div>

              {!editingOfficer && (
                <div className="p-3.5 rounded-lg bg-[#0B0F19] border border-slate-800 space-y-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300 cursor-pointer min-h-[36px]">
                    <input
                      type="checkbox"
                      checked={createAccount}
                      onChange={(e) => setCreateAccount(e.target.checked)}
                    />
                    <span>تفعيل صلاحية دخول MDT لوزارة الصحة تلقائياً</span>
                  </label>
                  {createAccount && (
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      سيتم ربط صلاحية الدخول بالرقم الوطني للمواطن:{' '}
                      <span className="font-mono-tabular font-bold text-emerald-300">
                        {citizens.find((c) => c.id === citizenId)?.nationalId ?? '—'}
                      </span>{' '}
                      وبنفس كلمة السر الشخصية الموحدة المسجلة في ملفه.
                    </p>
                  )}
                </div>
              )}

              {formError && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                  {formError}
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowOfficerModal(false)}
                  className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={!editingOfficer && availableCitizensToHire.length === 0}
                  className="min-h-[44px] sm:min-h-0 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-semibold text-white"
                >
                  {editingOfficer ? 'حفظ التعديلات' : 'اعتماد التوظيف'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Health Departments Modal */}
      {showDeptModal && canManageRoster && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-[95vw] sm:w-full max-w-xl max-h-[88vh] flex flex-col rounded-xl bg-[#111827] border border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 bg-[#0B0F19] border-b border-slate-800 shrink-0">
              <h3 className="text-sm sm:text-base font-bold text-white">إدارة الأقسام الطبية</h3>
              <button
                type="button"
                onClick={() => setShowDeptModal(false)}
                className="text-slate-400 hover:text-white min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-5 overflow-y-auto flex-1">
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {healthDepartments.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-lg bg-[#0B0F19] border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="font-mono-tabular text-xs font-bold text-emerald-300 ml-2">
                        {d.code}
                      </span>
                      <span className="text-sm font-semibold text-white">{d.name}</span>
                      {d.description && <p className="text-xs text-slate-400">{d.description}</p>}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setDeptEditId(d.id);
                          setDeptCode(d.code);
                          setDeptName(d.name);
                          setDeptDesc(d.description ?? '');
                          setDeptError(null);
                        }}
                        className="p-1.5 rounded border border-slate-700 text-blue-400"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeptError(onDeleteHealthDepartment(d.id))}
                        className="p-1.5 rounded border border-slate-700 text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSaveDept} className="pt-3 border-t border-slate-800 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="الرمز (EMS)"
                    value={deptCode}
                    onChange={(e) => setDeptCode(e.target.value)}
                    dir="ltr"
                    className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white text-right"
                  />
                  <input
                    type="text"
                    placeholder="اسم القسم الطبي"
                    value={deptName}
                    onChange={(e) => setDeptName(e.target.value)}
                    className="sm:col-span-2 min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  />
                </div>
                <input
                  type="text"
                  placeholder="وصف مختصر"
                  value={deptDesc}
                  onChange={(e) => setDeptDesc(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                />
                {deptError && <p className="text-xs text-red-400">{deptError}</p>}
                <button
                  type="submit"
                  className="min-h-[44px] sm:min-h-0 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                >
                  {deptEditId ? 'تحديث القسم الطبي' : 'إضافة قسم طبي'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(fireTarget)}
        title="تأكيد فصل المسعف"
        message={`هل أنت متأكد من فصل (${getCitizenFullName(
          citizens.find((c) => c.id === fireTarget?.citizenId)
        )}) من كادر وزارة الصحة؟`}
        confirmLabel="نعم، فصل"
        onConfirm={() => {
          if (fireTarget) onFireHealthOfficer(fireTarget.id);
          setFireTarget(null);
        }}
        onCancel={() => setFireTarget(null)}
      />
    </div>
  );
};
