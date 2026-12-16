import React, { useState } from 'react';
import {
  X,
  UserCheck,
  FileWarning,
  Gavel,
  Siren,
  Plus,
  Trash2,
  Edit3,
  Check,
  Ban,
  ShieldAlert,
  Car,
  Home,
  Building,
  HeartPulse,
  KeyRound,
  RefreshCw,
  Eye,
  EyeOff,
  IdCard,
  Receipt,
  Lock,
  Unlock,
} from 'lucide-react';
import {
  AgencyType,
  AssetType,
  Citizen,
  CitizenAsset,
  CitizenStatus,
  CityBillCategory,
  CriminalRecord,
  DEFAULT_JOB_TITLE,
  HealthReport,
  JobDefinition,
  Province,
  RecordStatus,
  RecordType,
  Warrant,
  WarrantAgency,
  WarrantSeverity,
  WarrantStatus,
} from '../types/mdt';
import {
  formatCurrency,
  formatDateTime,
  formatRemainingJailCountdown,
  generateCitizenPassword,
  getCitizenFullName,
  isCitizenCurrentlyJailed,
} from '../utils/mdtHelpers';
import { AVATAR_PRESETS } from '../utils/phoneThemes';
import {
  getCitizenStatusStyle,
  getRecordStatusStyle,
  getSeverityStyle,
  getWarrantStatusStyle,
} from '../utils/statusStyles';
import { CityEmblem } from './CityEmblem';
import { CityLogo } from './CityLogo';
import { CitySkylineBackdrop } from './CitySkylineBackdrop';
import { NationalIdCardModal } from './NationalIdCardModal';

interface CitizenProfileModalProps {
  citizen: Citizen | null;
  cityName: string;
  cityLogoUrl?: string;
  provinces: string[];
  jobs: JobDefinition[];
  records: CriminalRecord[];
  warrants: Warrant[];
  assets: CitizenAsset[];
  healthReports: HealthReport[];
  currentAgency: AgencyType;
  canManageCitizens: boolean;
  canManageAssets: boolean;
  canIssueCitations: boolean;
  canManageVerdicts: boolean;
  canManageWarrants: boolean;
  canIssuePoliceWarrant: boolean;
  canDeleteRecords: boolean;
  canManageHealthReports: boolean;
  onClose: () => void;
  onUpdateCitizen: (
    citizenId: string,
    updates: {
      firstName: string;
      secondName: string;
      age: number;
      province: Province;
      generalStatus: CitizenStatus;
      password?: string;
      jobId?: string;
      jobTitle?: string;
    }
  ) => void;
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
  onAddWarrant: (payload: {
    citizenId: string;
    reason: string;
    severity: WarrantSeverity;
    requestingAgency: WarrantAgency;
  }) => void;
  onUpdateWarrantStatus: (warrantId: string, status: WarrantStatus) => void;
  onAddAsset: (payload: {
    citizenId: string;
    type: AssetType;
    name: string;
    notes: string;
  }) => void;
  onUpdateAsset: (
    assetId: string,
    updates: {
      type: AssetType;
      name: string;
      notes: string;
    }
  ) => void;
  onDeleteAsset: (assetId: string) => void;
  onAddHealthReport: (payload: {
    citizenId: string;
    reportType: string;
    diagnosis: string;
    treatment: string;
    notes: string;
  }) => string | null;
  onDeleteHealthReport: (reportId: string) => void;
  onAddCityBill?: (payload: {
    citizenId: string;
    category: CityBillCategory;
    amount: number;
    reason: string;
  }) => Promise<string | null> | string | null;
  onSaveCitizenAvatar?: (citizenId: string, avatarUrl: string) => void;
  canManageJail?: boolean;
  onSetCitizenJail?: (payload: {
    citizenId: string;
    isJailed: boolean;
    reason?: string;
    durationMinutes?: number;
  }) => Promise<string | null> | string | null;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

export const CitizenProfileModal: React.FC<CitizenProfileModalProps> = ({
  citizen,
  cityName,
  cityLogoUrl,
  provinces,
  jobs,
  records,
  warrants,
  assets,
  healthReports,
  currentAgency,
  canManageCitizens,
  canManageAssets,
  canIssueCitations,
  canManageVerdicts,
  canManageWarrants,
  canIssuePoliceWarrant,
  canDeleteRecords,
  canManageHealthReports,
  onClose,
  onUpdateCitizen,
  onAddRecord,
  onUpdateRecordStatus,
  onDeleteRecord,
  onAddWarrant,
  onUpdateWarrantStatus,
  onAddAsset,
  onUpdateAsset,
  onDeleteAsset,
  onAddHealthReport,
  onDeleteHealthReport,
  onAddCityBill,
  onSaveCitizenAvatar,
  canManageJail = false,
  onSetCitizenJail,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<
    'citations' | 'verdicts' | 'warrants' | 'assets' | 'healthReports'
  >(currentAgency === 'health' ? 'healthReports' : 'citations');
  const [editingIdentity, setEditingIdentity] = useState(false);
  const [showIdGenerator, setShowIdGenerator] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  // Identity edit state
  const [firstName, setFirstName] = useState(citizen?.firstName ?? '');
  const [secondName, setSecondName] = useState(citizen?.secondName ?? '');
  const [age, setAge] = useState(citizen?.age ?? 18);
  const [province, setProvince] = useState<Province>(
    citizen?.province ?? provinces[0] ?? 'لوس سانتوس'
  );
  const [generalStatus, setGeneralStatus] = useState<CitizenStatus>(
    citizen?.generalStatus ?? 'سليم'
  );
  const [password, setPassword] = useState(citizen?.password ?? '');
  const [jobId, setJobId] = useState('');
  const [preservedJobTitle, setPreservedJobTitle] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Quick Record form
  const [showRecordForm, setShowRecordForm] = useState(false);
  const [recType, setRecType] = useState<RecordType>('citation');
  const [charge, setCharge] = useState('');
  const [fineAmount, setFineAmount] = useState(500);
  const [jailMonths, setJailMonths] = useState(0);
  const [recStatus, setRecStatus] = useState<RecordStatus>('غير مدفوعة');

  // Quick Warrant form
  const [showWarrantForm, setShowWarrantForm] = useState(false);
  const [wReason, setWReason] = useState('');
  const [wSeverity, setWSeverity] = useState<WarrantSeverity>('متوسط');
  const [wAgency, setWAgency] = useState<WarrantAgency>(
    currentAgency === 'justice' ? 'مطلوب للقضاء' : 'مطلوب للشرطة'
  );

  // Asset Add/Edit form
  const [showAssetForm, setShowAssetForm] = useState(false);
  const [editingAsset, setEditingAsset] = useState<CitizenAsset | null>(null);
  const [assetType, setAssetType] = useState<AssetType>('سيارة / مركبة');
  const [assetName, setAssetName] = useState('');
  const [assetNotes, setAssetNotes] = useState('');

  // Quick Health Report form
  const [showHealthForm, setShowHealthForm] = useState(false);
  const [hrType, setHrType] = useState('فحص سريري وإسعاف أولي');
  const [hrDiagnosis, setHrDiagnosis] = useState('');
  const [hrTreatment, setHrTreatment] = useState('');
  const [hrNotes, setHrNotes] = useState('');
  const [showBillForm, setShowBillForm] = useState(false);
  const [billCat, setBillCat] = useState<CityBillCategory>(
    currentAgency === 'health' ? 'hospital' : currentAgency === 'police' ? 'traffic' : 'gov'
  );
  const [billAmt, setBillAmt] = useState('250');
  const [billReason, setBillReason] = useState('');
  const [showJailForm, setShowJailForm] = useState(false);
  const [jailReasonInput, setJailReasonInput] = useState('');
  const [jailDurationMinutesInput, setJailDurationMinutesInput] = useState(15);

  if (!citizen) return null;

  const isCurrentlyJailed = isCitizenCurrentlyJailed(citizen);
  const hasStrictJailAuthority =
    Boolean(canManageJail && onSetCitizenJail) &&
    (currentAgency === 'justice' || currentAgency === 'admin');

  const citizenRecords = records.filter((r) => r.citizenId === citizen.id);
  const citations = citizenRecords.filter((r) => r.type === 'citation');
  const verdicts = citizenRecords.filter((r) => r.type === 'verdict');
  const citizenWarrants = warrants.filter((w) => w.citizenId === citizen.id);
  const citizenAssets = assets.filter((a) => a.citizenId === citizen.id);
  const citizenHealthReports = healthReports.filter(
    (h) => h.citizenId === citizen.id || h.citizenNationalId === citizen.nationalId
  );

  const provinceOptions = Array.from(new Set([...provinces, citizen.province]));

  const startEdit = () => {
    setFirstName(citizen.firstName ?? '');
    setSecondName(citizen.secondName ?? '');
    setAge(citizen.age ?? 18);
    setProvince(citizen.province ?? provinces[0] ?? 'لوس سانتوس');
    setGeneralStatus(citizen.generalStatus ?? 'آمن');
    setPassword(citizen.password ?? '');
    const cJobTitle = citizen.jobTitle?.trim() || '';
    if (citizen.jobId && jobs.some((j) => j.id === citizen.jobId)) {
      setJobId(citizen.jobId);
      setPreservedJobTitle('');
    } else if (cJobTitle && cJobTitle !== DEFAULT_JOB_TITLE) {
      const matched = jobs.find((j) => j.name === cJobTitle);
      if (matched) {
        setJobId(matched.id);
        setPreservedJobTitle('');
      } else {
        setJobId('__preserved__');
        setPreservedJobTitle(cJobTitle);
      }
    } else {
      setJobId('');
      setPreservedJobTitle('');
    }
    setEditingIdentity(true);
  };

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !secondName.trim()) return;
    const cleanPass = password.trim();
    if (cleanPass.length < 4) return;
    const selectedJob =
      jobId && jobId !== '__preserved__' ? jobs.find((j) => j.id === jobId) : undefined;
    const resolvedJobId = selectedJob?.id ?? '';
    const resolvedJobTitle = selectedJob
      ? selectedJob.name
      : jobId === '__preserved__' && preservedJobTitle
        ? preservedJobTitle
        : DEFAULT_JOB_TITLE;
    onUpdateCitizen(citizen.id, {
      firstName: firstName.trim(),
      secondName: secondName.trim(),
      age: Number(age) || 18,
      province,
      generalStatus,
      password: cleanPass,
      jobId: resolvedJobId,
      jobTitle: resolvedJobTitle,
    });
    setEditingIdentity(false);
  };

  const handleCreateRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!charge.trim()) return;
    onAddRecord({
      citizenId: citizen.id,
      charge: charge.trim(),
      type: recType,
      fineAmount: Number(fineAmount) || 0,
      jailMonths: Number(jailMonths) || 0,
      status: recStatus,
    });
    setCharge('');
    setFineAmount(500);
    setJailMonths(0);
    setShowRecordForm(false);
    setActiveTab(recType === 'citation' ? 'citations' : 'verdicts');
  };

  const handleCreateWarrant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wReason.trim()) return;
    onAddWarrant({
      citizenId: citizen.id,
      reason: wReason.trim(),
      severity: wSeverity,
      requestingAgency: wAgency,
    });
    setWReason('');
    setWSeverity('متوسط');
    setShowWarrantForm(false);
    setActiveTab('warrants');
  };

  const openAddAsset = () => {
    setEditingAsset(null);
    setAssetType('سيارة / مركبة');
    setAssetName('');
    setAssetNotes('');
    setShowAssetForm(true);
    setShowRecordForm(false);
    setShowWarrantForm(false);
    setActiveTab('assets');
  };

  const openEditAsset = (asset: CitizenAsset) => {
    setEditingAsset(asset);
    setAssetType(asset.type ?? 'سيارة / مركبة');
    setAssetName(asset.name ?? '');
    setAssetNotes(asset.notes ?? '');
    setShowAssetForm(true);
    setActiveTab('assets');
  };

  const handleSaveAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetName.trim()) return;
    if (editingAsset) {
      onUpdateAsset(editingAsset.id, {
        type: assetType,
        name: assetName.trim(),
        notes: assetNotes.trim(),
      });
    } else {
      onAddAsset({
        citizenId: citizen.id,
        type: assetType,
        name: assetName.trim(),
        notes: assetNotes.trim(),
      });
    }
    setEditingAsset(null);
    setAssetName('');
    setAssetNotes('');
    setShowAssetForm(false);
  };

  const canChangeRecordStatus = canManageVerdicts || currentAgency === 'police';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        className="w-[96vw] sm:w-full max-w-4xl max-h-[92vh] flex flex-col rounded-xl bg-[#111827] border border-slate-800 shadow-2xl overflow-hidden"
      >
        {/* Official City Top Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 bg-[#0B0F19] border-b border-slate-800 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <CityEmblem variant={currentAgency} size={34} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-slate-400">
                <span className="truncate">{cityName}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">السجل المدني والأمني الرسمي</span>
              </div>
              <h2 className="text-sm sm:text-lg font-bold text-white truncate">
                ملف المواطن: {getCitizenFullName(citizen)}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
            aria-label="إغلاق الملف"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Unified Scrollable Interior */}
        <div className="flex-1 overflow-y-auto">
          {/* Official Civil ID Card */}
          <div className="p-4 sm:p-6 border-b border-slate-800 bg-[#111827]">
            {!editingIdentity ? (
              <div className="relative rounded-xl bg-gradient-to-br from-[#0A101D] via-[#0F172A] to-[#11192C] border border-slate-700/80 overflow-hidden shadow-lg">
                <CitySkylineBackdrop />
                {/* ID Card Official Ribbon Header */}
                <div className="relative z-10 px-3.5 sm:px-5 py-2.5 bg-[#070B14]/85 border-b border-slate-700/60 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-100 min-w-0">
                    <CityLogo
                      logoUrl={cityLogoUrl}
                      cityName={cityName}
                      size={22}
                      fallbackVariant="neutral"
                      roundedClass="rounded-md"
                    />
                    <span className="truncate">بطاقة الهوية المدنية الرسمية</span>
                    <span className="text-slate-500 hidden sm:inline" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-400 font-medium hidden sm:inline truncate">
                      {cityName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isCurrentlyJailed && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border border-rose-500/45 bg-rose-500/15 text-xs font-bold text-rose-300">
                        <Lock className="w-3 h-3" />
                        <span>مسجون حالياً</span>
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-semibold shrink-0 ${getCitizenStatusStyle(
                        citizen.generalStatus
                      )}`}
                    >
                      {citizen.generalStatus}
                    </span>
                  </div>
                </div>

                {/* ID Card Body: Citizen Photo / Default Silhouette + Civil Details */}
                <div className="relative z-10 p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 sm:gap-5">
                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5 flex-1 w-full">
                    {/* Citizen Portrait Frame */}
                    <div className="w-20 h-24 sm:w-24 sm:h-28 rounded-lg bg-[#111827] border border-slate-700/80 flex flex-col items-center justify-center shrink-0 overflow-hidden">
                      {(() => {
                        const cleanAv = (citizen.avatarUrl ?? '').trim();
                        const preset = cleanAv
                          ? AVATAR_PRESETS.find((p) => p.id === cleanAv)
                          : undefined;
                        if (cleanAv && !preset && !avatarFailed) {
                          return (
                            <img
                              src={cleanAv}
                              alt={getCitizenFullName(citizen)}
                              referrerPolicy="no-referrer"
                              onError={() => setAvatarFailed(true)}
                              className="w-full h-full object-cover object-center"
                            />
                          );
                        }
                        if (preset) {
                          const initials = getCitizenFullName(citizen)
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((p) => p[0] ?? '')
                            .join('');
                          return (
                            <div
                              className={`w-full h-full ${preset.bgClass} ${preset.textClass} flex items-center justify-center text-lg font-extrabold`}
                            >
                              {initials || 'ID'}
                            </div>
                          );
                        }
                        return (
                          <svg
                            viewBox="0 0 80 96"
                            className="w-16 h-20 sm:w-20 sm:h-24 text-slate-500"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            aria-label="صورة شخصية افتراضية"
                          >
                            <circle cx="40" cy="30" r="15" fill="currentColor" fillOpacity="0.45" />
                            <path
                              d="M14 82C14 64.3269 25.6406 52 40 52C54.3594 52 66 64.3269 66 82V88H14V82Z"
                              fill="currentColor"
                              fillOpacity="0.45"
                            />
                          </svg>
                        );
                      })()}
                    </div>

                    {/* Structured Civil Info Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 sm:gap-x-6 gap-y-3 flex-1 w-full text-right">
                      <div>
                        <p className="text-[11px] text-slate-400 mb-0.5">الاسم الكامل</p>
                        <p className="text-sm font-bold text-white break-words">
                          {getCitizenFullName(citizen)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 mb-0.5">الرقم الوطني</p>
                        <p className="text-sm font-mono-tabular font-bold text-blue-300">
                          {citizen.nationalId}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 mb-0.5">العمر</p>
                        <p className="text-sm font-mono-tabular text-slate-200">{citizen.age} سنة</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 mb-0.5">المحافظة</p>
                        <p className="text-sm font-medium text-slate-200">{citizen.province}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 mb-0.5">الوظيفة</p>
                        <p className="text-sm font-semibold text-amber-300">
                          {citizen.jobTitle?.trim() || DEFAULT_JOB_TITLE}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 mb-0.5">الرصيد البنكي</p>
                        <p className="text-sm font-mono-tabular font-bold text-emerald-400">
                          {formatCurrency(citizen.balance ?? 0)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400 mb-0.5">تاريخ القيد المدني</p>
                        <p className="text-xs font-mono-tabular text-slate-300">
                          {formatDateTime(citizen.createdAt)}
                        </p>
                      </div>
                      {canManageCitizens && (
                        <div>
                          <p className="text-[11px] text-slate-400 mb-0.5">كلمة السر الموحدة</p>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-mono-tabular font-bold text-amber-300">
                              {showPassword ? citizen.password ?? '—' : '••••••'}
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowPassword((v) => !v)}
                              className="text-slate-400 hover:text-white p-0.5"
                              aria-label={showPassword ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
                            >
                              {showPassword ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:flex-col items-stretch gap-2 shrink-0 sm:self-center">
                    <button
                      type="button"
                      onClick={() => setShowIdGenerator(true)}
                      className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <IdCard className="w-3.5 h-3.5" />
                      <span>توليد الهوية (PNG)</span>
                    </button>
                    {canManageCitizens && (
                      <button
                        type="button"
                        onClick={startEdit}
                        className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#111827] hover:bg-slate-800 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>تعديل الهوية</span>
                      </button>
                    )}
                  </div>
                </div>

                {isCurrentlyJailed && (
                  <div className="relative z-10 px-4 sm:px-5 py-2.5 bg-rose-950/45 border-t border-rose-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-rose-200">
                      <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="font-bold">الحالة الجزائية: مسجون</span>
                      <span className="text-rose-300/85">
                        · السبب: {citizen.jailReason?.trim() || 'أمر قضائي / إداري'}
                      </span>
                      <span className="font-mono-tabular text-amber-300">
                        · المتبقي: {formatRemainingJailCountdown(citizen.jailEndsAt)}
                      </span>
                    </div>
                    {citizen.jailedBy && (
                      <span className="text-[11px] text-rose-300/80">
                        بواسطة: {citizen.jailedBy}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSaveIdentity} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">الاسم الأول</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">الاسم الثاني</label>
                  <input
                    type="text"
                    required
                    value={secondName}
                    onChange={(e) => setSecondName(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">العمر</label>
                  <input
                    type="number"
                    min={16}
                    max={100}
                    required
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">المحافظة</label>
                  <select
                    value={province}
                    onChange={(e) => setProvince(e.target.value as Province)}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  >
                    {provinceOptions.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">الحالة العامة</label>
                  <select
                    value={generalStatus}
                    onChange={(e) => setGeneralStatus(e.target.value as CitizenStatus)}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  >
                    <option value="سليم">سليم</option>
                    <option value="مطلوب للشرطة">مطلوب للشرطة</option>
                    <option value="مطلوب للقضاء">مطلوب للقضاء</option>
                    <option value="محكوم">محكوم</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-400 mb-1">الوظيفة المعتمدة</label>
                  <select
                    value={jobId}
                    onChange={(e) => setJobId(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  >
                    <option value="">{DEFAULT_JOB_TITLE}</option>
                    {jobId === '__preserved__' && preservedJobTitle && (
                      <option value="__preserved__">{preservedJobTitle} (محفوظة)</option>
                    )}
                    {jobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.name}
                        {j.sector ? ` — ${j.sector}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs text-slate-400 mb-1">
                    كلمة السر الشخصية الموحدة (للهاتف و MDT)
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <KeyRound className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        minLength={4}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        dir="ltr"
                        className="w-full min-h-[44px] sm:min-h-0 pr-8 pl-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm font-mono-tabular text-white text-right"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setPassword(generateCitizenPassword())}
                      className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#0B0F19] hover:bg-slate-800 text-xs font-semibold text-slate-200 whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
                      <span>توليد</span>
                    </button>
                  </div>
                </div>
                <div className="sm:col-span-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <span className="text-xs text-slate-400">
                    الرقم الوطني:{' '}
                    <strong className="font-mono-tabular text-slate-200">{citizen.nationalId}</strong>{' '}
                    (توليد تلقائي غير قابل للتعديل)
                  </span>
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setEditingIdentity(false)}
                      className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-0 px-3.5 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300 hover:bg-slate-800"
                    >
                      إلغاء
                    </button>
                    <button
                      type="submit"
                      className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-0 px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white"
                    >
                      حفظ التعديلات
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Action Toolbar */}
            <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 mt-4">
              {canIssueCitations && (
                <button
                  type="button"
                  onClick={() => {
                    setRecType('citation');
                    setRecStatus('غير مدفوعة');
                    setJailMonths(0);
                    setShowRecordForm((v) => !v);
                    setShowWarrantForm(false);
                    setShowAssetForm(false);
                  }}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>تسجيل مخالفة</span>
                </button>
              )}
              {canManageVerdicts && (
                <button
                  type="button"
                  onClick={() => {
                    setRecType('verdict');
                    setRecStatus('سارية');
                    setShowRecordForm((v) => !v);
                    setShowWarrantForm(false);
                    setShowAssetForm(false);
                  }}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white transition-colors"
                >
                  <Gavel className="w-3.5 h-3.5" />
                  <span>إصدار حكم قضائي</span>
                </button>
              )}
              {(canIssuePoliceWarrant || canManageWarrants) && (
                <button
                  type="button"
                  onClick={() => {
                    setWAgency(currentAgency === 'justice' ? 'مطلوب للقضاء' : 'مطلوب للشرطة');
                    setShowWarrantForm((v) => !v);
                    setShowRecordForm(false);
                    setShowAssetForm(false);
                  }}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600/90 hover:bg-red-500 text-xs font-semibold text-white transition-colors"
                >
                  <Siren className="w-3.5 h-3.5" />
                  <span>إصدار تعميم مطلوب</span>
                </button>
              )}
              {canManageAssets && (
                <button
                  type="button"
                  onClick={openAddAsset}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-500/40 bg-emerald-600/15 hover:bg-emerald-600/25 text-xs font-semibold text-emerald-300 transition-colors"
                >
                  <Building className="w-3.5 h-3.5" />
                  <span>إضافة ممتلك / عقار</span>
                </button>
              )}
              {canManageHealthReports && (
                <button
                  type="button"
                  onClick={() => {
                    setShowHealthForm((v) => !v);
                    setShowRecordForm(false);
                    setShowWarrantForm(false);
                    setShowAssetForm(false);
                    setShowBillForm(false);
                    setActiveTab('healthReports');
                  }}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors"
                >
                  <HeartPulse className="w-3.5 h-3.5" />
                  <span>رفع تقرير صحي</span>
                </button>
              )}
              {onAddCityBill && (
                <button
                  type="button"
                  onClick={() => {
                    setShowBillForm((v) => !v);
                    setShowRecordForm(false);
                    setShowWarrantForm(false);
                    setShowAssetForm(false);
                    setShowHealthForm(false);
                    setShowJailForm(false);
                  }}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white transition-colors"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>إصدار فاتورة مالية</span>
                </button>
              )}
              {hasStrictJailAuthority && (
                isCurrentlyJailed ? (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!onSetCitizenJail) return;
                      const err = await onSetCitizenJail({
                        citizenId: citizen.id,
                        isJailed: false,
                      });
                      if (err) {
                        onNotify?.('error', err);
                      } else {
                        setShowJailForm(false);
                      }
                    }}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>فك السجن (إفراج)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setShowJailForm((v) => !v);
                      setShowRecordForm(false);
                      setShowWarrantForm(false);
                      setShowAssetForm(false);
                      setShowHealthForm(false);
                      setShowBillForm(false);
                    }}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>سجن المواطن</span>
                  </button>
                )
              )}
            </div>

            {showJailForm && hasStrictJailAuthority && !isCurrentlyJailed && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!onSetCitizenJail) return;
                  const err = await onSetCitizenJail({
                    citizenId: citizen.id,
                    isJailed: true,
                    reason: jailReasonInput.trim() || 'تنفيذ أمر سجن قضائي / إداري',
                    durationMinutes: Math.max(0, Number(jailDurationMinutesInput) || 0),
                  });
                  if (err) {
                    onNotify?.('error', err);
                  } else {
                    setJailReasonInput('');
                    setShowJailForm(false);
                  }
                }}
                className="mt-4 p-4 rounded-lg bg-[#0B0F19] border border-rose-500/35 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Lock className="w-4 h-4 text-rose-400" />
                    <span>تفعيل السجن على هاتف المواطن (بعد إدخال الـ PIN)</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowJailForm(false)}
                    className="text-xs text-slate-400 hover:text-white py-1 px-2"
                  >
                    إغلاق
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-slate-400 mb-1">سبب السجن</label>
                    <input
                      type="text"
                      required
                      value={jailReasonInput}
                      onChange={(e) => setJailReasonInput(e.target.value)}
                      placeholder="اذكر سبب السجن أو التهمة..."
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      المدة بالدقائق (0 = مفتوح)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={525600}
                      value={jailDurationMinutesInput}
                      onChange={(e) => setJailDurationMinutesInput(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-xs font-mono-tabular text-white"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: '5 د', mins: 5 },
                      { label: '15 د', mins: 15 },
                      { label: '30 د', mins: 30 },
                      { label: '60 د', mins: 60 },
                      { label: 'مفتوح حتى الإفراج', mins: 0 },
                    ].map((preset) => (
                      <button
                        key={preset.mins}
                        type="button"
                        onClick={() => setJailDurationMinutesInput(preset.mins)}
                        className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors ${
                          jailDurationMinutesInput === preset.mins
                            ? 'bg-rose-600 border-rose-500 text-white'
                            : 'bg-[#111827] border-slate-700 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white"
                  >
                    تأكيد سجن المواطن
                  </button>
                </div>
              </form>
            )}

            {showBillForm && onAddCityBill && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const amt = Number(billAmt);
                  if (!Number.isFinite(amt) || amt < 1 || !billReason.trim()) return;
                  const err = await onAddCityBill({
                    citizenId: citizen.id,
                    category: billCat,
                    amount: Math.round(amt),
                    reason: billReason.trim(),
                  });
                  if (err) {
                    onNotify?.('error', err);
                  } else {
                    setBillReason('');
                    setShowBillForm(false);
                    onNotify?.('success', 'تم إصدار الفاتورة المالية للمواطن بنجاح.');
                  }
                }}
                className="mt-4 p-4 rounded-lg bg-[#0B0F19] border border-sky-500/30 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">إصدار فاتورة مالية لهاتف المواطن</h4>
                  <button
                    type="button"
                    onClick={() => setShowBillForm(false)}
                    className="text-xs text-slate-400 hover:text-white py-1 px-2"
                  >
                    إغلاق
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">تصنيف الفاتورة</label>
                    <select
                      value={billCat}
                      onChange={(e) => setBillCat(e.target.value as CityBillCategory)}
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-xs text-white"
                    >
                      <option value="traffic">مخالفة مرورية</option>
                      <option value="workshop">فاتورة ورشة</option>
                      <option value="hospital">فاتورة مستشفى</option>
                      <option value="gov">رسوم حكومية</option>
                      <option value="other">فاتورة أخرى</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">المبلغ ($)</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={billAmt}
                      onChange={(e) => setBillAmt(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-xs font-mono-tabular text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">السبب</label>
                    <input
                      type="text"
                      required
                      value={billReason}
                      onChange={(e) => setBillReason(e.target.value)}
                      placeholder="سبب الفاتورة أو الغرامة..."
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white"
                  >
                    إصدار الفاتورة الآن
                  </button>
                </div>
              </form>
            )}

            {showHealthForm && canManageHealthReports && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!hrType.trim() || !hrDiagnosis.trim() || !hrTreatment.trim()) return;
                  const err = onAddHealthReport({
                    citizenId: citizen.id,
                    reportType: hrType.trim(),
                    diagnosis: hrDiagnosis.trim(),
                    treatment: hrTreatment.trim(),
                    notes: hrNotes.trim(),
                  });
                  if (!err) {
                    setHrDiagnosis('');
                    setHrTreatment('');
                    setHrNotes('');
                    setShowHealthForm(false);
                    setActiveTab('healthReports');
                  }
                }}
                className="mt-4 p-4 rounded-lg bg-[#0B0F19] border border-emerald-500/30 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">رفع تقرير صحي جديد للمواطن</h4>
                  <button
                    type="button"
                    onClick={() => setShowHealthForm(false)}
                    className="text-xs text-slate-400 hover:text-white py-1 px-2"
                  >
                    إغلاق
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">نوع التقرير</label>
                    <input
                      type="text"
                      required
                      value={hrType}
                      onChange={(e) => setHrType(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">ملاحظات (اختياري)</label>
                    <input
                      type="text"
                      value={hrNotes}
                      onChange={(e) => setHrNotes(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-sm text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">التشخيص الطبي</label>
                  <input
                    type="text"
                    required
                    value={hrDiagnosis}
                    onChange={(e) => setHrDiagnosis(e.target.value)}
                    placeholder="اكتب التشخيص الطبي..."
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">العلاج والتوصيات</label>
                  <input
                    type="text"
                    required
                    value={hrTreatment}
                    onChange={(e) => setHrTreatment(e.target.value)}
                    placeholder="اكتب العلاج الموصوف..."
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-sm text-white"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                  >
                    حفظ التقرير الصحي
                  </button>
                </div>
              </form>
            )}

            {/* Inline Form: Record */}
            {showRecordForm && (
              <form
                onSubmit={handleCreateRecord}
                className="mt-4 p-4 rounded-lg bg-[#0B0F19] border border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">
                    {recType === 'citation' ? 'تسجيل مخالفة جديدة' : 'إصدار حكم قضائي جديد'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowRecordForm(false)}
                    className="text-xs text-slate-400 hover:text-white py-1 px-2"
                  >
                    إغلاق
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-slate-400 mb-1">التهمة / البند القانوني</label>
                    <input
                      type="text"
                      required
                      value={charge}
                      onChange={(e) => setCharge(e.target.value)}
                      placeholder="اكتب وصف التهمة..."
                      className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#111827] border border-slate-700 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">الغرامة المالية ($)</label>
                    <input
                      type="number"
                      min={0}
                      value={fineAmount}
                      onChange={(e) => setFineAmount(Number(e.target.value))}
                      className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#111827] border border-slate-700 text-sm text-white font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">مدة الحبس (شهر)</label>
                    <input
                      type="number"
                      min={0}
                      value={jailMonths}
                      onChange={(e) => setJailMonths(Number(e.target.value))}
                      className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#111827] border border-slate-700 text-sm text-white font-mono-tabular"
                    />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-slate-400 shrink-0">الحالة:</label>
                    <select
                      value={recStatus}
                      onChange={(e) => setRecStatus(e.target.value as RecordStatus)}
                      className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-xs text-white"
                    >
                      <option value="غير مدفوعة">غير مدفوعة</option>
                      <option value="مدفوعة">مدفوعة</option>
                      <option value="سارية">سارية</option>
                      <option value="منتهية">منتهية</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
                  >
                    اعتماد وحفظ
                  </button>
                </div>
              </form>
            )}

            {/* Inline Form: Warrant */}
            {showWarrantForm && (
              <form
                onSubmit={handleCreateWarrant}
                className="mt-4 p-4 rounded-lg bg-[#0B0F19] border border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">إصدار تعميم مطلوب جديد</h4>
                  <button
                    type="button"
                    onClick={() => setShowWarrantForm(false)}
                    className="text-xs text-slate-400 hover:text-white py-1 px-2"
                  >
                    إغلاق
                  </button>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">سبب المطلوبية بالتفصيل</label>
                  <textarea
                    required
                    rows={2}
                    value={wReason}
                    onChange={(e) => setWReason(e.target.value)}
                    placeholder="اذكر تفاصيل الواقعة ومبررات القبض..."
                    className="w-full px-3 py-2 rounded-lg bg-[#111827] border border-slate-700 text-sm text-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">مستوى الخطورة</label>
                    <select
                      value={wSeverity}
                      onChange={(e) => setWSeverity(e.target.value as WarrantSeverity)}
                      className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#111827] border border-slate-700 text-sm text-white"
                    >
                      <option value="منخفض">منخفض</option>
                      <option value="متوسط">متوسط</option>
                      <option value="عالي">عالي</option>
                      <option value="خطير جداً">خطير جداً</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">الجهة الطالبة</label>
                    <select
                      value={wAgency}
                      onChange={(e) => setWAgency(e.target.value as WarrantAgency)}
                      disabled={currentAgency !== 'admin'}
                      className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#111827] border border-slate-700 text-sm text-white disabled:opacity-70"
                    >
                      <option value="مطلوب للشرطة">مطلوب للشرطة</option>
                      <option value="مطلوب للقضاء">مطلوب للقضاء</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white"
                  >
                    نشر التعميم فوراً
                  </button>
                </div>
              </form>
            )}

            {/* Inline Form: Asset */}
            {showAssetForm && canManageAssets && (
              <form
                onSubmit={handleSaveAsset}
                className="mt-4 p-4 rounded-lg bg-[#0B0F19] border border-emerald-500/30 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">
                    {editingAsset ? 'تعديل بيانات الممتلك' : 'تسجيل ممتلك / عقار جديد للمواطن'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAssetForm(false);
                      setEditingAsset(null);
                    }}
                    className="text-xs text-slate-400 hover:text-white py-1 px-2"
                  >
                    إغلاق
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">نوع الممتلك</label>
                    <select
                      value={assetType}
                      onChange={(e) => setAssetType(e.target.value as AssetType)}
                      className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#111827] border border-slate-700 text-sm text-white"
                    >
                      <option value="سيارة / مركبة">سيارة / مركبة</option>
                      <option value="بيت / عقار">بيت / عقار</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-slate-400 mb-1">
                      اسم الممتلك (السيارة أو عنوان العقار)
                    </label>
                    <input
                      type="text"
                      required
                      value={assetName}
                      onChange={(e) => setAssetName(e.target.value)}
                      placeholder="مثال: دودج تشارجر أو فيلا فاينوود رقم 12..."
                      className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#111827] border border-slate-700 text-sm text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    ملاحظات (رقم اللوحة، اللون، الموقع، تفاصيل إضافية)
                  </label>
                  <input
                    type="text"
                    value={assetNotes}
                    onChange={(e) => setAssetNotes(e.target.value)}
                    placeholder="أدخل الملاحظات والتفاصيل..."
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#111827] border border-slate-700 text-sm text-white"
                  />
                </div>
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAssetForm(false);
                      setEditingAsset(null);
                    }}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-3.5 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                  >
                    {editingAsset ? 'حفظ التعديل' : 'إضافة الممتلك'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Organized Tabs */}
          <div className="px-3 sm:px-6 pt-2 sm:pt-3 bg-[#0B0F19] border-b border-slate-800 flex items-center gap-1.5 sm:gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('citations')}
              className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'citations'
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileWarning className="w-4 h-4" />
              <span>المخالفات ({citations.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('verdicts')}
              className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'verdicts'
                  ? 'border-amber-500 text-amber-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Gavel className="w-4 h-4" />
              <span>الأحكام القضائية ({verdicts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('warrants')}
              className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'warrants'
                  ? 'border-red-500 text-red-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>سجل المطلوبية ({citizenWarrants.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('assets')}
              className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'assets'
                  ? 'border-emerald-500 text-emerald-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Building className="w-4 h-4" />
              <span>الأملاك والعقارات ({citizenAssets.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('healthReports')}
              className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'healthReports'
                  ? 'border-emerald-500 text-emerald-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <HeartPulse className="w-4 h-4" />
              <span>التقارير الصحية ({citizenHealthReports.length})</span>
            </button>
          </div>

          {/* Tab Contents */}
          <div className="p-4 sm:p-6 space-y-3">
            {activeTab === 'citations' && (
              <>
                {citations.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-400">
                    لا توجد مخالفات مسجلة لهذا المواطن.
                  </div>
                ) : (
                  citations.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 sm:p-4 rounded-lg bg-[#0B0F19] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="text-sm font-semibold text-white">{item.charge}</p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span className="font-mono-tabular text-slate-200">
                            الغرامة: {formatCurrency(item.fineAmount)}
                          </span>
                          {item.jailMonths > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular">الحبس: {item.jailMonths} شهر</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>
                            المُصدر: {item.issuerName} ({item.issuerRank})
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{formatDateTime(item.createdAt)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {canChangeRecordStatus ? (
                          <select
                            value={item.status}
                            onChange={(e) =>
                              onUpdateRecordStatus(item.id, e.target.value as RecordStatus)
                            }
                            className={`flex-1 sm:flex-initial min-h-[40px] sm:min-h-0 px-2.5 py-1.5 rounded-md border text-xs font-semibold bg-[#111827] ${getRecordStatusStyle(
                              item.status
                            )}`}
                          >
                            <option value="غير مدفوعة">غير مدفوعة</option>
                            <option value="مدفوعة">مدفوعة</option>
                            <option value="سارية">سارية</option>
                            <option value="منتهية">منتهية</option>
                          </select>
                        ) : (
                          <span
                            className={`px-2.5 py-1 rounded-md border text-xs font-semibold ${getRecordStatusStyle(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
                        )}
                        {canDeleteRecords && (
                          <button
                            type="button"
                            onClick={() => onDeleteRecord(item.id)}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-md text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                            title="حذف السجل"
                            aria-label="حذف السجل"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </>
            )}

            {activeTab === 'verdicts' && (
              <>
                {verdicts.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-400">
                    لا توجد أحكام قضائية مسجلة لهذا المواطن.
                  </div>
                ) : (
                  verdicts.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 sm:p-4 rounded-lg bg-[#0B0F19] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="text-sm font-semibold text-white">{item.charge}</p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span className="font-mono-tabular text-amber-300">
                            الغرامة: {formatCurrency(item.fineAmount)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular text-slate-200">
                            الحبس: {item.jailMonths} شهر
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            القاضي: {item.issuerName} ({item.issuerRank})
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{formatDateTime(item.createdAt)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {canManageVerdicts ? (
                          <select
                            value={item.status}
                            onChange={(e) =>
                              onUpdateRecordStatus(item.id, e.target.value as RecordStatus)
                            }
                            className={`flex-1 sm:flex-initial min-h-[40px] sm:min-h-0 px-2.5 py-1.5 rounded-md border text-xs font-semibold bg-[#111827] ${getRecordStatusStyle(
                              item.status
                            )}`}
                          >
                            <option value="سارية">سارية</option>
                            <option value="منتهية">منتهية</option>
                            <option value="غير مدفوعة">غير مدفوعة</option>
                            <option value="مدفوعة">مدفوعة</option>
                          </select>
                        ) : (
                          <span
                            className={`px-2.5 py-1 rounded-md border text-xs font-semibold ${getRecordStatusStyle(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
                        )}
                        {canDeleteRecords && (
                          <button
                            type="button"
                            onClick={() => onDeleteRecord(item.id)}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-md text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                            title="حذف الحكم"
                            aria-label="حذف الحكم"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </>
            )}

            {activeTab === 'warrants' && (
              <>
                {citizenWarrants.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-400">
                    سجل المطلوبية نظيف — لا توجد مذكرات سابقة أو حالية.
                  </div>
                ) : (
                  citizenWarrants.map((w) => {
                    const canResolve =
                      (w.requestingAgency === 'مطلوب للشرطة' && currentAgency === 'police') ||
                      (w.requestingAgency === 'مطلوب للقضاء' &&
                        (canManageWarrants || currentAgency === 'police'));

                    return (
                      <div
                        key={w.id}
                        className="p-3.5 sm:p-4 rounded-lg bg-[#0B0F19] border border-slate-800 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded border text-xs font-semibold ${getSeverityStyle(
                                  w.severity
                                )}`}
                              >
                                الخطورة: {w.severity}
                              </span>
                              <span className="text-xs font-semibold text-slate-300">
                                {w.requestingAgency}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded border text-xs font-semibold ${getWarrantStatusStyle(
                                  w.status
                                )}`}
                              >
                                {w.status}
                              </span>
                            </div>
                            <p className="text-sm text-slate-200 pt-1">{w.reason}</p>
                          </div>

                          {w.status === 'نشط' && canResolve && (
                            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                              <button
                                type="button"
                                onClick={() => onUpdateWarrantStatus(w.id, 'تم القبض')}
                                className="flex-1 sm:flex-initial min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>تم القبض</span>
                              </button>
                              {(canManageWarrants || w.requestingAgency === 'مطلوب للشرطة') && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateWarrantStatus(w.id, 'ملغى')}
                                  className="flex-1 sm:flex-initial min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  <span>ملغى</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>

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
                                أُغلق بواسطة {w.resolvedBy} ({formatDateTime(w.resolvedAt)})
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </>
            )}

            {activeTab === 'assets' && (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <p className="text-xs text-slate-400">
                    سجل المركبات والعقارات المسجلة باسم المواطن
                  </p>
                  {canManageAssets && (
                    <button
                      type="button"
                      onClick={openAddAsset}
                      className="w-full sm:w-auto min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>إضافة ممتلك</span>
                    </button>
                  )}
                </div>

                {citizenAssets.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-400">
                    لا توجد سيارات أو عقارات مسجلة لهذا المواطن حالياً.
                  </div>
                ) : (
                  citizenAssets.map((asset) => (
                    <div
                      key={asset.id}
                      className="p-3.5 sm:p-4 rounded-lg bg-[#0B0F19] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`p-2.5 rounded-lg border shrink-0 ${
                            asset.type === 'سيارة / مركبة'
                              ? 'bg-blue-500/10 border-blue-500/30 text-blue-400'
                              : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                          }`}
                        >
                          {asset.type === 'سيارة / مركبة' ? (
                            <Car className="w-4 h-4" />
                          ) : (
                            <Home className="w-4 h-4" />
                          )}
                        </div>
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-white break-words">
                              {asset.name}
                            </span>
                            <span className="text-xs text-slate-400">{asset.type}</span>
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {asset.notes || 'لا توجد ملاحظات إضافية.'}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                            <span>سُجل بواسطة: {asset.addedBy}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{formatDateTime(asset.addedAt)}</span>
                          </div>
                        </div>
                      </div>

                      {canManageAssets && (
                        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 pt-1 sm:pt-0">
                          <button
                            type="button"
                            onClick={() => openEditAsset(asset)}
                            className="flex-1 sm:flex-initial min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 sm:p-1.5 rounded-md border border-slate-700 text-xs text-blue-400 hover:bg-blue-500/10 transition-colors"
                            title="تعديل الممتلك"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span className="sm:hidden">تعديل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAsset(asset.id)}
                            className="flex-1 sm:flex-initial min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 sm:p-1.5 rounded-md border border-slate-700 text-xs text-red-400 hover:bg-red-500/10 transition-colors"
                            title="حذف الممتلك"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="sm:hidden">حذف</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </>
            )}

            {activeTab === 'healthReports' && (
              <>
                {citizenHealthReports.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-400">
                    لا توجد تقارير صحية مسجلة لهذا المواطن.
                  </div>
                ) : (
                  citizenHealthReports.map((hr) => (
                    <div
                      key={hr.id}
                      className="p-3.5 sm:p-4 rounded-lg bg-[#0B0F19] border border-emerald-500/25 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <HeartPulse className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span className="text-sm font-bold text-white">{hr.reportType}</span>
                        </div>
                        <p className="text-xs text-slate-200">
                          <span className="text-slate-400 font-semibold">التشخيص: </span>
                          {hr.diagnosis}
                        </p>
                        <p className="text-xs text-slate-200">
                          <span className="text-slate-400 font-semibold">العلاج: </span>
                          {hr.treatment}
                        </p>
                        {hr.notes && <p className="text-xs text-slate-400">ملاحظات: {hr.notes}</p>}
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 pt-1">
                          <span>
                            الطبيب: {hr.doctorName} ({hr.doctorRank})
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{formatDateTime(hr.createdAt)}</span>
                        </div>
                      </div>

                      {canManageHealthReports && (
                        <button
                          type="button"
                          onClick={() => onDeleteHealthReport(hr.id)}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-md text-slate-400 hover:text-red-400 hover:bg-red-500/10 shrink-0"
                          title="حذف التقرير الصحي"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </>
            )}
          </div>
        </div>

        {/* Sticky Bottom Footer */}
        <div className="px-4 sm:px-6 py-3 bg-[#0B0F19] border-t border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <UserCheck className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="truncate">تاريخ قيد المواطن: {formatDateTime(citizen.createdAt)}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] sm:min-h-0 px-4 py-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors shrink-0"
          >
            إغلاق
          </button>
        </div>
      </div>

      <NationalIdCardModal
        open={showIdGenerator}
        citizen={citizen}
        cityName={cityName}
        cityLogoUrl={cityLogoUrl}
        canEditPhoto={Boolean(canManageCitizens && onSaveCitizenAvatar)}
        onSaveAvatar={
          onSaveCitizenAvatar
            ? (newUrl) => {
                setAvatarFailed(false);
                onSaveCitizenAvatar(citizen.id, newUrl);
              }
            : undefined
        }
        onNotify={onNotify}
        onClose={() => setShowIdGenerator(false)}
      />
    </div>
  );
};
