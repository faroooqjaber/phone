import React, { useRef, useState } from 'react';
import {
  UserPlus,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
  Download,
  Upload,
  RefreshCw,
  Building2,
  Search,
  X,
  Link2,
  Lock,
} from 'lucide-react';
import {
  ALL_SPECIALTIES,
  Citizen,
  Department,
  OfficerDutyStatus,
  OfficerSpecialty,
  PoliceOfficer,
  PoliceRank,
} from '../types/mdt';
import { getCitizenFullName } from '../utils/mdtHelpers';
import { getDutyStatusArabic, getDutyStatusStyle } from '../utils/statusStyles';
import { ConfirmDialog } from './ConfirmDialog';
import { CityEmblem } from './CityEmblem';

interface PoliceRosterViewProps {
  roster: PoliceOfficer[];
  citizens: Citizen[];
  policeRanks: PoliceRank[];
  departments: Department[];
  googleSheetsCsvUrl: string;
  canManageRoster: boolean; // true ONLY when Command Mode unlocked or Admin
  isPoliceUser: boolean;
  onOpenCommandModal?: () => void;
  onOpenCitizen: (citizenId: string) => void;
  onHireOfficer: (payload: {
    citizenId: string;
    rankId: string;
    departmentId: string;
    unit: string;
    position: string;
    status: OfficerDutyStatus;
    points: number;
    specialties: OfficerSpecialty[];
    comments: string;
    createLoginAccount?: boolean;
  }) => string | null;
  onUpdateOfficer: (
    officerId: string,
    updates: Partial<Omit<PoliceOfficer, 'id' | 'citizenId' | 'hiredAt'>>
  ) => string | null;
  onPromoteDemote: (officerId: string, direction: 'up' | 'down') => void;
  onFireOfficer: (officerId: string) => void;
  onAddDepartment: (payload: { code: string; name: string; description: string }) => string | null;
  onUpdateDepartment: (id: string, payload: { code: string; name: string; description: string }) => string | null;
  onDeleteDepartment: (id: string) => string | null;
  onExportCsv: () => void;
  onImportCsvText: (csvText: string) => void;
  onSyncGoogleSheetsUrl: (url: string) => Promise<void>;
}

export const PoliceRosterView: React.FC<PoliceRosterViewProps> = ({
  roster,
  citizens,
  policeRanks,
  departments,
  googleSheetsCsvUrl,
  canManageRoster,
  isPoliceUser,
  onOpenCommandModal,
  onOpenCitizen,
  onHireOfficer,
  onUpdateOfficer,
  onPromoteDemote,
  onFireOfficer,
  onAddDepartment,
  onUpdateDepartment,
  onDeleteDepartment,
  onExportCsv,
  onImportCsvText,
  onSyncGoogleSheetsUrl,
}) => {
  const [selectedDeptId, setSelectedDeptId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showOfficerModal, setShowOfficerModal] = useState(false);
  const [editingOfficer, setEditingOfficer] = useState<PoliceOfficer | null>(null);
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [showSheetsModal, setShowSheetsModal] = useState(false);
  const [fireTarget, setFireTarget] = useState<PoliceOfficer | null>(null);

  // Officer form state
  const [citizenId, setCitizenId] = useState('');
  const [status, setStatus] = useState<OfficerDutyStatus>('Available');
  const [rankId, setRankId] = useState('');
  const [position, setPosition] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [unit, setUnit] = useState('');
  const [points, setPoints] = useState(0);
  const [specialties, setSpecialties] = useState<OfficerSpecialty[]>([]);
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

  // Google Sheets state
  const [sheetsUrl, setSheetsUrl] = useState(googleSheetsCsvUrl ?? '');
  const [syncing, setSyncing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sortedRanks = [...policeRanks].sort((a, b) => a.order - b.order);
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
    setDepartmentId(departments[0]?.id ?? '');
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

  const openEditModal = (officer: PoliceOfficer) => {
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

  const toggleSpecialty = (sp: OfficerSpecialty) => {
    setSpecialties((prev) =>
      prev.includes(sp) ? prev.filter((item) => item !== sp) : [...prev, sp]
    );
  };

  const handleSaveOfficer = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!unit.trim()) {
      setFormError('رقم اليونت (Unit) مطلوب ولا يمكن تركه فارغاً.');
      return;
    }

    if (editingOfficer) {
      const err = onUpdateOfficer(editingOfficer.id, {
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
        setFormError('يرجى اختيار مواطن لتوظيفه في السلك العسكري.');
        return;
      }
      const err = onHireOfficer({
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
      ? onUpdateDepartment(deptEditId, {
          code: deptCode.trim().toUpperCase(),
          name: deptName.trim(),
          description: deptDesc.trim(),
        })
      : onAddDepartment({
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
        onImportCsvText(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleSyncSheets = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheetsUrl.trim()) return;
    setSyncing(true);
    await onSyncGoogleSheetsUrl(sheetsUrl.trim());
    setSyncing(false);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-white">قائمة العساكر (Police Roster)</h1>
            {!canManageRoster && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded border border-slate-700 bg-[#111827] text-xs text-slate-400">
                <Lock className="w-3 h-3" />
                <span>للقراءة فقط</span>
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            بيانات العساكر، الرتب المعتمدة، أرقام اليونت الفريدة، التخصصات والإنذارات
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
          <button
            type="button"
            onClick={onExportCsv}
            className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#111827] hover:bg-slate-800 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>تصدير CSV</span>
          </button>

          {canManageRoster ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setSheetsUrl(googleSheetsCsvUrl ?? '');
                  setShowSheetsModal(true);
                }}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-500/40 bg-emerald-600/10 hover:bg-emerald-600/20 text-xs font-semibold text-emerald-300 transition-colors whitespace-nowrap"
              >
                <Link2 className="w-3.5 h-3.5 shrink-0" />
                <span>مزامنة Sheets</span>
              </button>

              <button
                type="button"
                onClick={() => setShowDeptModal(true)}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#111827] hover:bg-slate-800 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap"
              >
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span>إدارة الأقسام</span>
              </button>

              <button
                type="button"
                onClick={openHireModal}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>توظيف عسكري</span>
              </button>
            </>
          ) : (
            isPoliceUser &&
            onOpenCommandModal && (
              <button
                type="button"
                onClick={onOpenCommandModal}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-500/40 bg-blue-600/10 hover:bg-blue-600/20 text-xs font-semibold text-blue-300 transition-colors whitespace-nowrap"
              >
                <CityEmblem variant="police" size={16} className="shrink-0" />
                <span>فتح إدارة القيادة</span>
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
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            الكل ({roster.length})
          </button>
          {departments.map((dept) => {
            const count = roster.filter((o) => o.departmentId === dept.id).length;
            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => setSelectedDeptId(dept.id)}
                className={`px-3.5 min-h-[38px] sm:min-h-0 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  selectedDeptId === dept.id
                    ? 'bg-blue-600 text-white'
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
            placeholder="بحث باسم العسكري، رقم اليونت، أو المنصب..."
            className="w-full min-h-[44px] sm:min-h-0 pr-10 pl-4 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Mobile Officer Cards (< md) */}
      <div className="md:hidden space-y-3">
        {filteredRoster.length === 0 ? (
          <div className="p-8 rounded-xl bg-[#111827] border border-slate-800 text-center text-sm text-slate-400">
            لا يوجد عساكر مسجلون في هذا القسم حالياً.
          </div>
        ) : (
          filteredRoster.map((officer) => {
            const citizen = citizens.find((c) => c.id === officer.citizenId);
            const rank = policeRanks.find((r) => r.id === officer.rankId);
            const dept = departments.find((d) => d.id === officer.departmentId);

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
                      className="text-base font-bold text-white hover:text-blue-400 transition-colors text-right block truncate max-w-full"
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
                    <span className="font-mono-tabular font-bold text-blue-300">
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

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1">
                    {officer.specialties.length === 0 ? (
                      <span className="text-xs text-slate-500">بدون تخصصات</span>
                    ) : (
                      officer.specialties.map((sp) => (
                        <span
                          key={sp}
                          className="px-2 py-0.5 rounded bg-slate-800 text-[11px] font-medium text-slate-200"
                        >
                          {sp}
                        </span>
                      ))
                    )}
                  </div>

                  <div className="flex items-center gap-1 font-mono-tabular text-xs shrink-0">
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
                </div>

                {officer.comments && (
                  <p className="text-xs text-slate-400 bg-[#0B0F19] border border-slate-800/80 rounded-lg p-2.5 leading-relaxed">
                    {officer.comments}
                  </p>
                )}

                {canManageRoster && (
                  <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => onPromoteDemote(officer.id, 'up')}
                      className="min-h-[44px] inline-flex flex-col items-center justify-center gap-0.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-emerald-400 hover:bg-emerald-500/10 text-[11px] font-semibold"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      <span>ترقية</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onPromoteDemote(officer.id, 'down')}
                      className="min-h-[44px] inline-flex flex-col items-center justify-center gap-0.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-amber-400 hover:bg-amber-500/10 text-[11px] font-semibold"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                      <span>تنزيل</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(officer)}
                      className="min-h-[44px] inline-flex flex-col items-center justify-center gap-0.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-blue-400 hover:bg-blue-500/10 text-[11px] font-semibold"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>تعديل</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFireTarget(officer)}
                      className="min-h-[44px] inline-flex flex-col items-center justify-center gap-0.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-red-400 hover:bg-red-500/10 text-[11px] font-semibold"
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
                <th className="py-3.5 px-3">العسكري</th>
                <th className="py-3.5 px-3">الحالة الميدانية</th>
                <th className="py-3.5 px-3">الرتبة</th>
                <th className="py-3.5 px-3">المنصب</th>
                <th className="py-3.5 px-3">القسم</th>
                <th className="py-3.5 px-3">اليونت</th>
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
                    لا يوجد عساكر مسجلون في هذا القسم حالياً.
                  </td>
                </tr>
              ) : (
                filteredRoster.map((officer) => {
                  const citizen = citizens.find((c) => c.id === officer.citizenId);
                  const rank = policeRanks.find((r) => r.id === officer.rankId);
                  const dept = departments.find((d) => d.id === officer.departmentId);

                  return (
                    <tr key={officer.id} className="hover:bg-slate-800/35 transition-colors">
                      <td className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => citizen && onOpenCitizen(citizen.id)}
                          className="font-semibold text-white hover:text-blue-400 transition-colors"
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
                        <span className="font-mono-tabular text-xs font-bold text-blue-300">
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
                            title="Warning 1"
                            className={`px-1.5 py-0.5 rounded border ${
                              officer.warnings.w1
                                ? 'bg-red-500/20 border-red-500/50 text-red-300'
                                : 'bg-[#0B0F19] border-slate-800 text-slate-600'
                            }`}
                          >
                            W1
                          </span>
                          <span
                            title="Warning 2"
                            className={`px-1.5 py-0.5 rounded border ${
                              officer.warnings.w2
                                ? 'bg-red-500/20 border-red-500/50 text-red-300'
                                : 'bg-[#0B0F19] border-slate-800 text-slate-600'
                            }`}
                          >
                            W2
                          </span>
                          <span
                            title="Warning 3"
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

                      <td className="py-3 px-3 text-xs text-slate-400 max-w-[200px] truncate" title={officer.comments}>
                        {officer.comments || '—'}
                      </td>

                      {canManageRoster && (
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onPromoteDemote(officer.id, 'up')}
                              className="p-1.5 rounded bg-[#0B0F19] border border-slate-800 text-emerald-400 hover:bg-emerald-500/10"
                              title="ترقية للرتبة الأعلى"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onPromoteDemote(officer.id, 'down')}
                              className="p-1.5 rounded bg-[#0B0F19] border border-slate-800 text-amber-400 hover:bg-amber-500/10"
                              title="تنزيل للرتبة الأدنى"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(officer)}
                              className="p-1.5 rounded bg-[#0B0F19] border border-slate-800 text-blue-400 hover:bg-blue-500/10"
                              title="تعديل بيانات العسكري"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setFireTarget(officer)}
                              className="p-1.5 rounded bg-[#0B0F19] border border-slate-800 text-red-400 hover:bg-red-500/10"
                              title="فصل العسكري"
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

      {/* Hire / Edit Officer Modal */}
      {showOfficerModal && canManageRoster && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-[95vw] sm:w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl bg-[#111827] border border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 bg-[#0B0F19] border-b border-slate-800 shrink-0">
              <h3 className="text-sm sm:text-base font-bold text-white truncate">
                {editingOfficer ? 'تعديل بيانات العسكري' : 'توظيف عسكري جديد من قاعدة المواطنين'}
              </h3>
              <button
                type="button"
                onClick={() => setShowOfficerModal(false)}
                className="text-slate-400 hover:text-white min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-800 shrink-0"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveOfficer}
              className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1"
            >
              {!editingOfficer ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    اختيار المواطن
                  </label>
                  {availableCitizensToHire.length === 0 ? (
                    <p className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/30 p-3 rounded-lg">
                      جميع المواطنين المسجلين في القاعدة موظفون حالياً في قائمة العساكر. يجب إضافة مواطن جديد عبر القضاء أو المسؤول أولاً.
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
                  العسكري:{' '}
                  <strong>
                    {getCitizenFullName(citizens.find((c) => c.id === editingOfficer.citizenId))}
                  </strong>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    الرتبة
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
                    القسم الشرطي
                  </label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} — {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    رقم اليونت (Unit) — فريد
                  </label>
                  <input
                    type="text"
                    required
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="مثال: P-105"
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
                    placeholder="Police chief / Academy..."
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

              {/* Specialties & Warnings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">
                    التخصصات المعتمدة
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ALL_SPECIALTIES.map((sp) => (
                      <label
                        key={sp}
                        className="inline-flex items-center gap-2 px-3 min-h-[40px] sm:min-h-0 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-slate-200 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={specialties.includes(sp)}
                          onChange={() => toggleSpecialty(sp)}
                          className="rounded border-slate-600 text-blue-600"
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
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 min-h-[40px] sm:min-h-0 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={w1}
                        onChange={(e) => setW1(e.target.checked)}
                      />
                      <span>Warning 1</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 min-h-[40px] sm:min-h-0 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={w2}
                        onChange={(e) => setW2(e.target.checked)}
                      />
                      <span>Warning 2</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 min-h-[40px] sm:min-h-0 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={w3}
                        onChange={(e) => setW3(e.target.checked)}
                      />
                      <span>Warning 3</span>
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  الملاحظات (Comments)
                </label>
                <textarea
                  rows={2}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="ملاحظات القيادة..."
                  className="w-full px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                />
              </div>

              {!editingOfficer && (
                <div className="p-3.5 rounded-lg bg-[#0B0F19] border border-slate-800 space-y-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-blue-300 cursor-pointer min-h-[36px]">
                    <input
                      type="checkbox"
                      checked={createAccount}
                      onChange={(e) => setCreateAccount(e.target.checked)}
                    />
                    <span>تفعيل صلاحية دخول MDT لوزارة الداخلية تلقائياً</span>
                  </label>
                  {createAccount && (
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      سيتم ربط صلاحية الدخول بالرقم الوطني للمواطن:{' '}
                      <span className="font-mono-tabular font-bold text-blue-300">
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

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowOfficerModal(false)}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={!editingOfficer && availableCitizensToHire.length === 0}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-xs font-semibold text-white"
                >
                  {editingOfficer ? 'حفظ التعديلات' : 'اعتماد التوظيف'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Departments Modal */}
      {showDeptModal && canManageRoster && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-[95vw] sm:w-full max-w-xl max-h-[88vh] flex flex-col rounded-xl bg-[#111827] border border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 bg-[#0B0F19] border-b border-slate-800 shrink-0">
              <h3 className="text-sm sm:text-base font-bold text-white">إدارة الأقسام الشرطية</h3>
              <button
                type="button"
                onClick={() => setShowDeptModal(false)}
                className="text-slate-400 hover:text-white min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-800 shrink-0"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-5 overflow-y-auto flex-1">
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {departments.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-lg bg-[#0B0F19] border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-tabular text-xs font-bold text-blue-300">
                          {d.code}
                        </span>
                        <span className="text-sm font-semibold text-white truncate">{d.name}</span>
                      </div>
                      {d.description && (
                        <p className="text-xs text-slate-400 mt-0.5">{d.description}</p>
                      )}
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
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded border border-slate-700 text-slate-300 hover:text-blue-300"
                        aria-label="تعديل القسم"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const err = onDeleteDepartment(d.id);
                          if (err) setDeptError(err);
                        }}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded border border-slate-700 text-slate-300 hover:text-red-400"
                        aria-label="حذف القسم"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSaveDept} className="pt-3 border-t border-slate-800 space-y-3">
                <h4 className="text-xs font-bold text-slate-300">
                  {deptEditId ? 'تعديل القسم المحدد' : 'إضافة قسم شرطي جديد'}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="الرمز (مثل: CID)"
                    value={deptCode}
                    onChange={(e) => setDeptCode(e.target.value)}
                    dir="ltr"
                    className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white text-right"
                  />
                  <input
                    type="text"
                    placeholder="اسم القسم"
                    value={deptName}
                    onChange={(e) => setDeptName(e.target.value)}
                    className="sm:col-span-2 min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  />
                </div>
                <input
                  type="text"
                  placeholder="وصف مختصر (اختياري)"
                  value={deptDesc}
                  onChange={(e) => setDeptDesc(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                />
                {deptError && <p className="text-xs text-red-400">{deptError}</p>}
                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2">
                  {deptEditId && (
                    <button
                      type="button"
                      onClick={() => {
                        setDeptEditId(null);
                        setDeptCode('');
                        setDeptName('');
                        setDeptDesc('');
                      }}
                      className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300"
                    >
                      إلغاء التعديل
                    </button>
                  )}
                  <button
                    type="submit"
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
                  >
                    {deptEditId ? 'تحديث القسم' : 'إضافة القسم'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Google Sheets & CSV Integration Modal */}
      {showSheetsModal && canManageRoster && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-[95vw] sm:w-full max-w-xl max-h-[88vh] flex flex-col rounded-xl bg-[#111827] border border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 bg-[#0B0F19] border-b border-slate-800 shrink-0">
              <h3 className="text-sm sm:text-base font-bold text-white truncate">
                التكامل مع Google Sheets واستيراد/تصدير CSV
              </h3>
              <button
                type="button"
                onClick={() => setShowSheetsModal(false)}
                className="text-slate-400 hover:text-white min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-800 shrink-0"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-5 overflow-y-auto flex-1">
              {/* Upload Local CSV */}
              <div className="p-4 rounded-lg bg-[#0B0F19] border border-slate-800 space-y-2.5">
                <h4 className="text-sm font-bold text-white">1. استيراد أو تصدير ملف CSV</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  يدعم الأعمدة: Name, NationalID, Status, Rank, Position, Department, Unit, Points, Specialties, Warning 1..3, Comments.
                </p>
                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={onExportCsv}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#111827] hover:bg-slate-800 text-xs font-semibold text-slate-200"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تنزيل القائمة الحالية CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>رفع واستيراد ملف CSV</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvFileChange}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Google Sheets Published URL */}
              <form
                onSubmit={handleSyncSheets}
                className="p-4 rounded-lg bg-[#0B0F19] border border-slate-800 space-y-3"
              >
                <h4 className="text-sm font-bold text-white">
                  2. المزامنة المباشرة من رابط Google Sheets منشور (CSV)
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  في Google Sheets اختر: File ← Share ← Publish to web ← اختر الصيغة (CSV) ثم الصق الرابط هنا للمزامنة الفورية.
                </p>
                <input
                  type="url"
                  value={sheetsUrl}
                  onChange={(e) => setSheetsUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/.../pub?output=csv"
                  dir="ltr"
                  className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#111827] border border-slate-700 text-xs text-white"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={syncing || !sheetsUrl.trim()}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-semibold text-white"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                    <span>{syncing ? 'جاري المزامنة...' : 'جلب ومزامنة الآن'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Fire Officer */}
      <ConfirmDialog
        open={Boolean(fireTarget)}
        title="تأكيد فصل العسكري"
        message={`هل أنت متأكد من فصل العسكري (${getCitizenFullName(
          citizens.find((c) => c.id === fireTarget?.citizenId)
        )}) وإزالته من قائمة العساكر وتعطيل حسابه الأمني؟`}
        confirmLabel="نعم، فصل العسكري"
        onConfirm={() => {
          if (fireTarget) {
            onFireOfficer(fireTarget.id);
          }
          setFireTarget(null);
        }}
        onCancel={() => setFireTarget(null)}
      />
    </div>
  );
};
