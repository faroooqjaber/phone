import React, { useRef, useState } from 'react';
import {
  Settings2,
  Users,
  Building2,
  History,
  Download,
  Upload,
  RotateCcw,
  Plus,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  UserPlus,
  Power,
  X,
  MapPin,
  AlertCircle,
  Landmark,
  KeyRound,
  Search,
  Send,
  RefreshCw,
  BadgeCheck,
  Feather,
  Clapperboard,
  ShieldCheck,
  Briefcase,
  Skull,
  Radio,
  Ban,
  MessageSquareText,
  Gift,
  StopCircle,
  CandlestickChart,
  Receipt,
  CheckCircle2,
  ExternalLink,
  Lock,
  CarTaxiFront,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  Citizen,
  CitizenStatus,
  CityBill,
  CityBillCategory,
  CryptoAsset,
  CryptoHolding,
  CryptoMarketSettings,
  CryptoNewsImpact,
  CryptoNewsItem,
  CryptoTransaction,
  DEFAULT_JOB_TITLE,
  Department,
  EntityAccount,
  EntityTransaction,
  Gang,
  GangBroadcastLog,
  GangMember,
  GangRank,
  GangSupervisor,
  HealthRank,
  JobApplication,
  JobApplicationStatus,
  JobCardColor,
  JobCardIcon,
  JobDefinition,
  JobEntityType,
  JudgePermissions,
  JudgeRank,
  MapPin as CityMapPin,
  MAX_PROVINCES,
  OperationLog,
  PoliceRank,
  Province,
  SocialProfile,
  SystemSettings,
  TikbookLiveBan,
  TikbookLiveGiftRecord,
  TikbookLiveSpeechLog,
  TikbookLiveStream,
  TurfZone,
  UserAccount,
  TaxiDriverApplication,
  TaxiDriverStatus,
} from '../types/mdt';
import {
  formatCurrency,
  formatDateTime,
  generateCitizenPassword,
  getCitizenFullName,
} from '../utils/mdtHelpers';
import { ConfirmDialog } from './ConfirmDialog';
import { AvatarBadge } from './phone/AvatarBadge';
import { CityEmblem } from './CityEmblem';
import { CityLogo } from './CityLogo';
import { ImageCropperModal } from './ImageCropperModal';
import { AdminGangsManager } from './AdminGangsManager';
import { AdminGangSupervisorsManager } from './AdminGangSupervisorsManager';
import { AdminEntityAccountsManager } from './AdminEntityAccountsManager';
import { AdminCityMapManager } from './AdminCityMapManager';
import { AdminCryptoMarketManager } from './AdminCryptoMarketManager';
import { AdminHackerMapManager } from './AdminHackerMapManager';
import {
  getJobEntityTypeLabel,
  JOB_CARD_COLORS,
  JOB_CARD_ICON_OPTIONS,
  JOB_ENTITY_TYPES,
  renderJobCardIcon,
  resolveJobDiscordUrl,
  resolveJobVisuals,
} from '../utils/jobCardTheme';

export interface AdminPanelViewProps {
  settings: SystemSettings;
  provinces: string[];
  policeRanks: PoliceRank[];
  healthRanks: HealthRank[];
  judgeRanks: JudgeRank[];
  departments: Department[];
  accounts: UserAccount[];
  citizens: Citizen[];
  logs: OperationLog[];
  onUpdateSettings: (updates: Partial<SystemSettings>) => void;
  onChangeAdminPassword: (newPassword: string) => void;
  onExportJsonBackup: () => void;
  onImportJsonBackup: (jsonString: string) => void;
  onResetDemoData: () => void;
  // Police Ranks
  onAddPoliceRank: (name: string) => void;
  onUpdatePoliceRank: (id: string, name: string) => void;
  onMovePoliceRank: (id: string, direction: 'up' | 'down') => void;
  onDeletePoliceRank: (id: string) => string | null;
  // Health Ranks
  onAddHealthRank: (name: string) => void;
  onUpdateHealthRank: (id: string, name: string) => void;
  onMoveHealthRank: (id: string, direction: 'up' | 'down') => void;
  onDeleteHealthRank: (id: string) => string | null;
  // Judge Ranks
  onAddJudgeRank: (name: string, permissions: JudgePermissions) => void;
  onUpdateJudgeRank: (id: string, name: string, permissions: JudgePermissions) => void;
  onDeleteJudgeRank: (id: string) => string | null;
  // Accounts
  onCreateAccount: (payload: {
    fullName: string;
    username: string;
    password: string;
    agency: 'police' | 'justice' | 'health';
    rankId: string;
    citizenId?: string;
    canManageCitizens?: boolean;
  }) => string | null;
  onUpdateAccount: (
    id: string,
    payload: {
      fullName: string;
      username: string;
      password: string;
      agency: 'police' | 'justice' | 'health';
      rankId: string;
      citizenId?: string;
      active: boolean;
      canManageCitizens?: boolean;
    }
  ) => string | null;
  onDeleteAccount: (id: string) => void;
  // Departments
  onAddDepartment: (payload: { code: string; name: string; description: string }) => string | null;
  onUpdateDepartment: (
    id: string,
    payload: { code: string; name: string; description: string }
  ) => string | null;
  onDeleteDepartment: (id: string) => string | null;
  // Citizens
  onCreateCitizen: (payload: {
    firstName: string;
    secondName: string;
    age: number;
    province: Province;
    password?: string;
    phonePin?: string;
    jobId?: string;
    jobTitle?: string;
  }) => Citizen;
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
  onDeleteCitizen?: (citizenId: string) => void;
  onOpenCitizen: (citizenId: string) => void;
  // Jobs & Applications
  jobs: JobDefinition[];
  jobApplications?: JobApplication[];
  onAddJob: (payload: {
    name: string;
    sector: string;
    description: string;
    entityType?: JobEntityType;
    entityIcon?: JobCardIcon;
    cardColor?: JobCardColor;
    discordChannelUrl?: string;
    requirements?: string;
    isOpen?: boolean;
    discordGuildId?: string;
    discordChannelId?: string;
    discordWebhookUrl?: string;
  }) => string | null;
  onUpdateJob: (
    jobId: string,
    payload: {
      name: string;
      sector: string;
      description: string;
      entityType?: JobEntityType;
      entityIcon?: JobCardIcon;
      cardColor?: JobCardColor;
      discordChannelUrl?: string;
      requirements?: string;
      isOpen?: boolean;
      discordGuildId?: string;
      discordChannelId?: string;
      discordWebhookUrl?: string;
    }
  ) => string | null;
  onDeleteJob: (jobId: string) => void;
  onUpdateJobApplicationStatus?: (params: {
    appId: string;
    status: JobApplicationStatus;
    adminNote?: string;
    assignJobToCitizen?: boolean;
  }) => Promise<string | null> | string | null;
  onDeleteJobApplication?: (appId: string) => Promise<void> | void;
  // City Bills
  cityBills?: CityBill[];
  onAdminCreateCityBill?: (payload: {
    citizenId: string;
    category: CityBillCategory;
    amount: number;
    reason: string;
  }) => Promise<string | null> | string | null;
  onAdminDeleteCityBill?: (billId: string) => Promise<void> | void;
  // Provinces
  onAddProvince: (name: string) => string | null;
  onUpdateProvince: (oldName: string, newName: string) => string | null;
  onDeleteProvince: (name: string) => string | null;
  // Bank & Phone Admin
  onAdminAdjustBalance: (
    citizenId: string,
    newBalance: number,
    reason: string
  ) => string | null;
  onAdminDisburseSalary: (
    scope: 'all' | 'police' | 'health',
    amount: number,
    reason: string
  ) => string | null;
  onResetCitizenPhonePassword: (citizenId: string, newPassword: string) => string | null;
  // Social Verification
  taghreedaProfiles: SocialProfile[];
  tikbookProfiles: SocialProfile[];
  onAdminVerifySocialProfile: (
    platform: 'taghreeda' | 'tikbook',
    profileId: string,
    verified: boolean
  ) => void;
  // Gangs & Turf Map
  actorName: string;
  gangs: Gang[];
  gangRanks: GangRank[];
  gangMembers: GangMember[];
  turfZones: TurfZone[];
  onSaveGang: (gang: Gang, isNew: boolean) => Promise<void> | void;
  onDeleteGang: (gangId: string) => Promise<void> | void;
  onSaveGangRank: (rank: GangRank, isNew: boolean) => Promise<void> | void;
  onDeleteGangRank: (rankId: string) => Promise<void> | void;
  onAddGangMember: (gangId: string, citizen: Citizen, rankId: string) => Promise<string | null> | string | null;
  onUpdateGangMemberRank: (memberId: string, rankId: string) => Promise<void> | void;
  onRemoveGangMember: (memberId: string) => Promise<void> | void;
  onSaveTurfZone: (zone: TurfZone, isNew: boolean) => Promise<void> | void;
  onDeleteTurfZone: (zoneId: string) => Promise<void> | void;
  // Gang Supervisors
  gangSupervisors: GangSupervisor[];
  gangBroadcastLogs: GangBroadcastLog[];
  onSaveGangSupervisor: (supervisor: GangSupervisor, isNew: boolean) => Promise<void> | void;
  onDeleteGangSupervisor: (supervisorId: string) => Promise<void> | void;
  // Unified Entity Financial Accounts
  entityAccounts: EntityAccount[];
  entityTransactions: EntityTransaction[];
  onSaveEntityAccount: (account: EntityAccount, isNew: boolean) => Promise<void> | void;
  onDeleteEntityAccount: (accountId: string) => Promise<void> | void;
  onAdminAdjustEntityAccount: (
    accountId: string,
    mode: 'deposit' | 'withdraw' | 'set',
    amount: number,
    reason: string
  ) => Promise<string | null> | string | null;
  // TikBook Live Moderation
  tikbookLiveStreams: TikbookLiveStream[];
  tikbookLiveSpeechLogs: TikbookLiveSpeechLog[];
  tikbookLiveGiftRecords: TikbookLiveGiftRecord[];
  tikbookLiveBans: TikbookLiveBan[];
  onAdminStopLiveStream: (streamId: string) => void;
  onToggleTikbookLiveBan: (
    payload: {
      ownerId: string;
      displayName: string;
      nationalId: string;
      reason: string;
    },
    banActive: boolean
  ) => void;
  // City Map & Pins + Citizen Tech-Support PIN
  mapPins: CityMapPin[];
  onUpdateCityMapUrl: (url: string) => Promise<void> | void;
  onSaveMapPin: (pin: CityMapPin, isNew: boolean) => Promise<void> | void;
  onDeleteMapPin: (pinId: string) => Promise<void> | void;
  onAdminUpdateCitizenPin: (citizenId: string, newPin: string) => string | null;
  // Crypto & Investments Market Admin
  cryptoAssets: CryptoAsset[];
  cryptoSettings: CryptoMarketSettings;
  cryptoNews: CryptoNewsItem[];
  cryptoHoldings: CryptoHolding[];
  cryptoTransactions: CryptoTransaction[];
  onAdminSetCryptoPrice: (assetId: string, newPrice: number) => Promise<void> | void;
  onAdminTriggerCryptoWave: (
    targetAssetId: string | 'all',
    wave: 'rally' | 'drop' | 'crash'
  ) => Promise<void> | void;
  onAdminUpdateCryptoSettings: (next: CryptoMarketSettings) => Promise<void> | void;
  onAdminCreateCryptoNews: (payload: {
    title: string;
    body: string;
    impact: CryptoNewsImpact;
    targetAssetId: string;
  }) => Promise<void> | void;
  onAdminDeleteCryptoNews: (newsId: string) => Promise<void> | void;
  // Taxi Driver Applications
  taxiDriverApplications?: TaxiDriverApplication[];
  onReviewTaxiDriverApplication?: (params: {
    appId: string;
    status: TaxiDriverStatus;
    adminNote?: string;
  }) => Promise<string | null> | string | null;
  onDeleteTaxiDriverApplication?: (appId: string) => Promise<void> | void;
  onSetCitizenJail?: (payload: {
    citizenId: string;
    isJailed: boolean;
    reason?: string;
    durationMinutes?: number;
  }) => Promise<string | null> | string | null;
  onTogglePhonesHacked?: (hacked: boolean) => void;
  controlledSubTab?: AdminSubTab;
  onSubTabChange?: (tab: AdminSubTab) => void;
  hideHeaderAndTabs?: boolean;
}

export type AdminSubTab =
  | 'settings'
  | 'provinces'
  | 'jobs'
  | 'police_ranks'
  | 'health_ranks'
  | 'judge_ranks'
  | 'accounts'
  | 'depts_citizens'
  | 'bank_admin'
  | 'entity_accounts'
  | 'investments_admin'
  | 'city_map'
  | 'hacker_sites'
  | 'gangs_turf'
  | 'gang_supervisors'
  | 'social_verify'
  | 'tikbook_live'
  | 'taxi_drivers'
  | 'logs';

const PERMISSION_LABELS: { key: keyof JudgePermissions; label: string }[] = [
  { key: 'manageCitizens', label: 'إضافة وتعديل المواطنين' },
  { key: 'manageVerdicts', label: 'إصدار وتعديل الأحكام والمخالفات' },
  { key: 'manageWarrants', label: 'إصدار وإلغاء مذكرات المطلوبين' },
  { key: 'deleteRecords', label: 'تعديل وحذف السوابق والمخالفات' },
  { key: 'viewFullRecords', label: 'الاطلاع على السجلات الكاملة' },
];

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  settings,
  provinces,
  policeRanks,
  healthRanks,
  judgeRanks,
  departments,
  accounts,
  citizens,
  logs,
  onUpdateSettings,
  onChangeAdminPassword,
  onExportJsonBackup,
  onImportJsonBackup,
  onResetDemoData,
  onAddPoliceRank,
  onUpdatePoliceRank,
  onMovePoliceRank,
  onDeletePoliceRank,
  onAddHealthRank,
  onUpdateHealthRank,
  onMoveHealthRank,
  onDeleteHealthRank,
  onAddJudgeRank,
  onUpdateJudgeRank,
  onDeleteJudgeRank,
  onCreateAccount,
  onUpdateAccount,
  onDeleteAccount,
  onAddDepartment,
  onUpdateDepartment,
  onDeleteDepartment,
  onCreateCitizen,
  onUpdateCitizen,
  onOpenCitizen,
  jobs,
  onAddJob,
  onUpdateJob,
  onDeleteJob,
  cityBills = [],
  onAdminCreateCityBill,
  onAdminDeleteCityBill,
  onAddProvince,
  onUpdateProvince,
  onDeleteProvince,
  onAdminAdjustBalance,
  onAdminDisburseSalary,
  onResetCitizenPhonePassword,
  taghreedaProfiles,
  tikbookProfiles,
  onAdminVerifySocialProfile,
  actorName,
  gangs,
  gangRanks,
  gangMembers,
  turfZones,
  onSaveGang,
  onDeleteGang,
  onSaveGangRank,
  onDeleteGangRank,
  onAddGangMember,
  onUpdateGangMemberRank,
  onRemoveGangMember,
  onSaveTurfZone,
  onDeleteTurfZone,
  gangSupervisors,
  gangBroadcastLogs,
  onSaveGangSupervisor,
  onDeleteGangSupervisor,
  entityAccounts,
  entityTransactions,
  onSaveEntityAccount,
  onDeleteEntityAccount,
  onAdminAdjustEntityAccount,
  tikbookLiveStreams,
  tikbookLiveSpeechLogs,
  tikbookLiveGiftRecords,
  tikbookLiveBans,
  onAdminStopLiveStream,
  onToggleTikbookLiveBan,
  mapPins,
  onUpdateCityMapUrl,
  onSaveMapPin,
  onDeleteMapPin,
  onAdminUpdateCitizenPin,
  cryptoAssets,
  cryptoSettings,
  cryptoNews,
  cryptoHoldings,
  cryptoTransactions,
  onAdminSetCryptoPrice,
  onAdminTriggerCryptoWave,
  onAdminUpdateCryptoSettings,
  onAdminCreateCryptoNews,
  onAdminDeleteCryptoNews,
  taxiDriverApplications = [],
  onReviewTaxiDriverApplication,
  onDeleteTaxiDriverApplication,
  onTogglePhonesHacked,
  controlledSubTab,
  onSubTabChange,
  hideHeaderAndTabs = false,
}) => {
  const [internalSubTab, setInternalSubTab] = useState<AdminSubTab>('settings');
  const subTab = controlledSubTab ?? internalSubTab;
  const setSubTab = (next: AdminSubTab) => {
    setInternalSubTab(next);
    onSubTabChange?.(next);
  };
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Settings form
  const [cityName, setCityName] = useState(settings.cityName ?? '');
  const [cityLogoUrl, setCityLogoUrl] = useState(settings.cityLogoUrl ?? '');
  const [commandPin, setCommandPin] = useState(settings.commandPin ?? '');
  const [healthCommandPin, setHealthCommandPin] = useState(settings.healthCommandPin ?? 'EMS-2026');
  const [citizenCreateAgencies, setCitizenCreateAgencies] = useState<
    ('police' | 'justice' | 'health')[]
  >(settings.citizenCreateAgencies ?? []);
  const [newAdminPass, setNewAdminPass] = useState('');
  const [cropLogoFile, setCropLogoFile] = useState<File | null>(null);
  const logoFileRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  // Social verification state
  const [socialVerifyTab, setSocialVerifyTab] = useState<'taghreeda' | 'tikbook'>('taghreeda');
  const [socialVerifySearch, setSocialVerifySearch] = useState('');

  // Provinces state
  const [newProvinceName, setNewProvinceName] = useState('');
  const [editingProvince, setEditingProvince] = useState<string | null>(null);
  const [editingProvinceName, setEditingProvinceName] = useState('');
  const [provinceError, setProvinceError] = useState<string | null>(null);

  // Police Ranks state
  const [newPoliceRankName, setNewPoliceRankName] = useState('');
  const [editingPRId, setEditingPRId] = useState<string | null>(null);
  const [editingPRName, setEditingPRName] = useState('');
  const [prError, setPrError] = useState<string | null>(null);

  // Health Ranks state
  const [newHealthRankName, setNewHealthRankName] = useState('');
  const [editingHRId, setEditingHRId] = useState<string | null>(null);
  const [editingHRName, setEditingHRName] = useState('');
  const [hrError, setHrError] = useState<string | null>(null);

  // Judge Ranks state
  const [newJRName, setNewJRName] = useState('');
  const [newJRPerms, setNewJRPerms] = useState<JudgePermissions>({
    manageCitizens: true,
    manageVerdicts: true,
    manageWarrants: true,
    deleteRecords: false,
    viewFullRecords: true,
  });
  const [editingJR, setEditingJR] = useState<JudgeRank | null>(null);
  const [jrError, setJrError] = useState<string | null>(null);

  // Accounts Modal state
  const [showAccModal, setShowAccModal] = useState(false);
  const [editingAcc, setEditingAcc] = useState<UserAccount | null>(null);
  const [accFullName, setAccFullName] = useState('');
  const [accUsername, setAccUsername] = useState('');
  const [accPassword, setAccPassword] = useState('');
  const [accAgency, setAccAgency] = useState<'police' | 'justice' | 'health'>('police');
  const [accRankId, setAccRankId] = useState(policeRanks[0]?.id ?? '');
  const [accCitizenId, setAccCitizenId] = useState('');
  const [accActive, setAccActive] = useState(true);
  const [accCanManageCitizens, setAccCanManageCitizens] = useState(false);
  const [accError, setAccError] = useState<string | null>(null);

  // Departments state
  const [deptEditId, setDeptEditId] = useState<string | null>(null);
  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [deptError, setDeptError] = useState<string | null>(null);

  // Citizens quick add state
  const [citFirst, setCitFirst] = useState('');
  const [citSecond, setCitSecond] = useState('');
  const [citAge, setCitAge] = useState(25);
  const [citProvince, setCitProvince] = useState<Province>(provinces[0] ?? 'لوس سانتوس');
  const [citJobId, setCitJobId] = useState('');
  const [citPassword, setCitPassword] = useState(() => generateCitizenPassword());
  const [createdCitBanner, setCreatedCitBanner] = useState<Citizen | null>(null);

  // Jobs & Entities management state
  const [jobSearch, setJobSearch] = useState('');
  const [jobTypeFilter, setJobTypeFilter] = useState<'all' | JobEntityType>('all');
  const [newJobName, setNewJobName] = useState('');
  const [newJobEntityType, setNewJobEntityType] = useState<JobEntityType>('job');
  const [newJobSector, setNewJobSector] = useState('');
  const [newJobIcon, setNewJobIcon] = useState<JobCardIcon>('briefcase');
  const [newJobColor, setNewJobColor] = useState<JobCardColor>('indigo');
  const [newJobDesc, setNewJobDesc] = useState('');
  const [newJobIsOpen, setNewJobIsOpen] = useState(true);
  const [newJobDiscordChannelUrl, setNewJobDiscordChannelUrl] = useState('');
  const [jobError, setJobError] = useState<string | null>(null);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [editJobName, setEditJobName] = useState('');
  const [editJobEntityType, setEditJobEntityType] = useState<JobEntityType>('job');
  const [editJobSector, setEditJobSector] = useState('');
  const [editJobIcon, setEditJobIcon] = useState<JobCardIcon>('briefcase');
  const [editJobColor, setEditJobColor] = useState<JobCardColor>('indigo');
  const [editJobDesc, setEditJobDesc] = useState('');
  const [editJobIsOpen, setEditJobIsOpen] = useState(true);
  const [editJobDiscordChannelUrl, setEditJobDiscordChannelUrl] = useState('');
  const [deleteJobTarget, setDeleteJobTarget] = useState<JobDefinition | null>(null);

  // Admin City Bills state
  const [billCitizenId, setBillCitizenId] = useState('');
  const [billCategory, setBillCategory] = useState<CityBillCategory>('gov');
  const [billAmount, setBillAmount] = useState('');
  const [billReason, setBillReason] = useState('');
  const [billMsg, setBillMsg] = useState<string | null>(null);

  // Bank & Phone Admin state
  const [bankSearch, setBankSearch] = useState('');
  const [salaryScope, setSalaryScope] = useState<'all' | 'police' | 'health'>('all');
  const [salaryAmount, setSalaryAmount] = useState('2500');
  const [salaryReason, setSalaryReason] = useState('صرف رواتب حكومية');
  const [bankAdminMsg, setBankAdminMsg] = useState<string | null>(null);
  const [editBalCitizen, setEditBalCitizen] = useState<Citizen | null>(null);
  const [editBalValue, setEditBalValue] = useState('');
  const [editBalReason, setEditBalReason] = useState('تعديل إداري من البنك المركزي');
  const [resetPassCitizen, setResetPassCitizen] = useState<Citizen | null>(null);
  const [resetPassVal, setResetPassVal] = useState('');
  const [resetPinCitizen, setResetPinCitizen] = useState<Citizen | null>(null);
  const [resetPinVal, setResetPinVal] = useState('');
  const [resetPinErr, setResetPinErr] = useState<string | null>(null);

  // TikBook Live Admin Moderation state
  const [liveSpeechSearch, setLiveSpeechSearch] = useState('');
  const [banProfileId, setBanProfileId] = useState('');
  const [banReasonInput, setBanReasonInput] = useState('مخالفة ضوابط البث العام في التيك بوك');
  const [confirmStopStreamId, setConfirmStopStreamId] = useState<string | null>(null);

  // Taxi Driver Applications Management state
  const [taxiSearch, setTaxiSearch] = useState('');
  const [taxiFilter, setTaxiFilter] = useState<'all' | 'pending' | 'approved' | 'rejected_revoked'>('all');
  const [taxiNotesDraft, setTaxiNotesDraft] = useState<Record<string, string>>({});
  const [taxiBusyId, setTaxiBusyId] = useState<string | null>(null);
  const [taxiFeedback, setTaxiFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const sortedPoliceRanks = [...policeRanks].sort((a, b) => a.order - b.order);
  const sortedHealthRanks = [...healthRanks].sort((a, b) => a.order - b.order);
  const sortedJudgeRanks = [...judgeRanks].sort((a, b) => a.order - b.order);
  const manageableAccounts = accounts.filter((a) => a.agency !== 'admin');

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityName.trim() || !commandPin.trim() || !healthCommandPin.trim()) return;
    onUpdateSettings({
      cityName: cityName.trim(),
      cityLogoUrl: cityLogoUrl.trim(),
      commandPin: commandPin.trim(),
      healthCommandPin: healthCommandPin.trim(),
      citizenCreateAgencies,
    });
    if (newAdminPass.trim()) {
      onChangeAdminPassword(newAdminPass.trim());
      setNewAdminPass('');
    }
  };

  const toggleAgencyCitizenPermission = (agency: 'police' | 'justice' | 'health') => {
    setCitizenCreateAgencies((prev) =>
      prev.includes(agency) ? prev.filter((a) => a !== agency) : [...prev, agency]
    );
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJsonBackup(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const syncAccountFromCitizen = (cid: string) => {
    setAccCitizenId(cid);
    const cit = citizens.find((c) => c.id === cid);
    if (cit) {
      setAccFullName(getCitizenFullName(cit));
      setAccUsername(cit.nationalId);
      setAccPassword(cit.password ?? '');
    } else {
      setAccFullName('');
      setAccUsername('');
      setAccPassword('');
    }
  };

  const openCreateAccount = () => {
    const defaultCit = citizens[0];
    setEditingAcc(null);
    setAccAgency('police');
    setAccRankId(sortedPoliceRanks[0]?.id ?? '');
    setAccCitizenId(defaultCit?.id ?? '');
    setAccFullName(defaultCit ? getCitizenFullName(defaultCit) : '');
    setAccUsername(defaultCit?.nationalId ?? '');
    setAccPassword(defaultCit?.password ?? '');
    setAccActive(true);
    setAccCanManageCitizens(false);
    setAccError(null);
    setShowAccModal(true);
  };

  const openEditAccount = (acc: UserAccount) => {
    const linkedCit = acc.citizenId ? citizens.find((c) => c.id === acc.citizenId) : undefined;
    setEditingAcc(acc);
    setAccFullName((linkedCit ? getCitizenFullName(linkedCit) : acc.fullName) ?? '');
    setAccUsername((linkedCit ? linkedCit.nationalId : acc.username) ?? '');
    setAccPassword((linkedCit?.password ?? acc.password) ?? '');
    setAccAgency(
      acc.agency === 'justice' ? 'justice' : acc.agency === 'health' ? 'health' : 'police'
    );
    setAccRankId(acc.rankId ?? '');
    setAccCitizenId(acc.citizenId ?? '');
    setAccActive(Boolean(acc.active));
    setAccCanManageCitizens(Boolean(acc.canManageCitizens));
    setAccError(null);
    setShowAccModal(true);
  };

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    setAccError(null);
    const linkedCit = citizens.find((c) => c.id === accCitizenId);
    if (!linkedCit) {
      setAccError('يجب اختيار ملف مواطن لربط صلاحية الدخول برقم هويته الموحدة.');
      return;
    }
    const effectivePassword = (linkedCit.password ?? accPassword).trim();
    if (!effectivePassword) {
      setAccError('يجب تعيين كلمة سر شخصية في ملف المواطن أولاً.');
      return;
    }
    const payload = {
      fullName: getCitizenFullName(linkedCit),
      username: linkedCit.nationalId,
      password: effectivePassword,
      agency: accAgency,
      rankId: accRankId,
      citizenId: linkedCit.id,
      active: accActive,
      canManageCitizens: accCanManageCitizens,
    };
    const err = editingAcc ? onUpdateAccount(editingAcc.id, payload) : onCreateAccount(payload);
    if (err) {
      setAccError(err);
      return;
    }
    setShowAccModal(false);
  };

  const tabs: { id: AdminSubTab; label: string; icon: React.ReactNode }[] = [
    { id: 'settings', label: 'المدينة والأمان والنسخ', icon: <Settings2 className="w-4 h-4" /> },
    { id: 'provinces', label: 'إدارة المحافظات', icon: <MapPin className="w-4 h-4" /> },
    { id: 'jobs', label: 'إدارة الوظائف', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'police_ranks', label: 'رتب الشرطة', icon: <CityEmblem variant="police" size={16} /> },
    { id: 'health_ranks', label: 'رتب الصحة', icon: <CityEmblem variant="health" size={16} /> },
    { id: 'judge_ranks', label: 'رتب القضاة وصلاحياتهم', icon: <CityEmblem variant="justice" size={16} /> },
    { id: 'accounts', label: 'إدارة الحسابات', icon: <Users className="w-4 h-4" /> },
    { id: 'depts_citizens', label: 'الأقسام والمواطنون', icon: <Building2 className="w-4 h-4" /> },
    { id: 'bank_admin', label: 'البنك والرواتب والهواتف', icon: <Landmark className="w-4 h-4" /> },
    { id: 'entity_accounts', label: 'الحسابات المالية', icon: <Landmark className="w-4 h-4" /> },
    { id: 'investments_admin', label: 'سوق الاستثمار والعملات', icon: <CandlestickChart className="w-4 h-4" /> },
    { id: 'city_map', label: 'خريطة المدينة والمعالم', icon: <MapPin className="w-4 h-4" /> },
    { id: 'hacker_sites', label: 'مواقع الهكر والمداهمة', icon: <Skull className="w-4 h-4" /> },
    { id: 'gangs_turf', label: 'إدارة العصابات والخريطة', icon: <Skull className="w-4 h-4" /> },
    { id: 'gang_supervisors', label: 'مسؤولو العصابات', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'social_verify', label: 'توثيق تغريدة وتيك بوك', icon: <BadgeCheck className="w-4 h-4" /> },
    { id: 'tikbook_live', label: 'بثوث التيك بوك والرقابة', icon: <Radio className="w-4 h-4" /> },
    { id: 'taxi_drivers', label: 'طلبات سائقي التاكسي', icon: <CarTaxiFront className="w-4 h-4" /> },
    { id: 'logs', label: 'سجل العمليات', icon: <History className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      {!hideHeaderAndTabs && (
        <>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white">لوحة تحكم المسؤول العام (Admin)</h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              التحكم الكامل في هوية المدينة، رمز القيادة الموحد، الهيكلة الوظيفية، الحسابات، والنسخ الاحتياطي
            </p>
          </div>

          {/* Sub Navigation Tabs */}
          <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-[#111827] border border-slate-800 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`min-h-[42px] sm:min-h-0 inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  subTab === tab.id
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* 1. Settings & Backup */}
      {subTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
          <form
            onSubmit={handleSaveSettings}
            className="p-4 sm:p-6 rounded-xl bg-[#111827] border border-slate-800 space-y-4"
          >
            <h2 className="text-base font-bold text-white">إعدادات المدينة والأمان</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                اسم المدينة (يظهر في تسجيل الدخول والشريط العلوي والترويسات)
              </label>
              <input
                type="text"
                required
                value={cityName}
                onChange={(e) => setCityName(e.target.value)}
                className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white focus:outline-none focus:border-violet-500"
              />
            </div>

            {/* Official City Logo Configuration */}
            <div className="p-3.5 rounded-xl bg-[#0B0F19] border border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-white">شعار المدينة الرسمي</p>
                <span className="text-[11px] text-slate-400">
                  يظهر في الهوية الرقمية، شاشة القفل، ونظام MDT
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                <div className="w-16 h-16 rounded-2xl bg-[#111827] border border-slate-700/80 flex items-center justify-center shrink-0 p-1.5">
                  <CityLogo
                    logoUrl={cityLogoUrl}
                    cityName={cityName}
                    size={50}
                    fallbackVariant="mdt"
                    roundedClass="rounded-xl"
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => logoFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>رفع وضبط شعار المدينة</span>
                    </button>
                    <input
                      ref={logoFileRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) setCropLogoFile(file);
                      }}
                      className="hidden"
                    />
                    {cityLogoUrl.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setCityLogoUrl('');
                          onUpdateSettings({ cityLogoUrl: '' });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#111827] border border-slate-700 text-xs font-semibold text-slate-300 hover:text-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>استعادة الشعار الافتراضي</span>
                      </button>
                    )}
                  </div>

                  <input
                    type="url"
                    value={cityLogoUrl.startsWith('data:') ? '' : cityLogoUrl}
                    onChange={(e) => setCityLogoUrl(e.target.value)}
                    placeholder="أو لصق رابط شعار المدينة المباشر (https://...)"
                    dir="ltr"
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-800 text-xs text-white text-right placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                  />
                  {cityLogoUrl.startsWith('data:') && (
                    <p className="text-[11px] text-emerald-400">
                      تم ضبط شعار مرفوع من الجهاز — اضغط "حفظ الإعدادات" لتثبيته أو هو محفوظ تلقائياً بعد الاعتماد.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                الرمز الموحد لقيادة الشرطة (Police Command PIN)
              </label>
              <input
                type="text"
                required
                value={commandPin}
                onChange={(e) => setCommandPin(e.target.value)}
                dir="ltr"
                className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm font-mono-tabular text-white text-right focus:outline-none focus:border-violet-500"
              />
              <p className="text-xs text-slate-500 mt-1">
                تستخدمه قيادات الشرطة عبر زر "تسجيل دخول القيادة" لفتح إدارة العساكر والأقسام.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                الرمز الموحد لقيادة وزارة الصحة (Health Command PIN)
              </label>
              <input
                type="text"
                required
                value={healthCommandPin}
                onChange={(e) => setHealthCommandPin(e.target.value)}
                dir="ltr"
                className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm font-mono-tabular text-white text-right focus:outline-none focus:border-emerald-500"
              />
              <p className="text-xs text-slate-500 mt-1">
                تستخدمه قيادة وزارة الصحة لفتح صلاحيات التوظيف والترقية والفصل وإدارة الأقسام الطبية.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                تغيير كلمة مرور المسؤول العام (اتركه فارغاً للإبقاء على الحالية)
              </label>
              <input
                type="password"
                value={newAdminPass}
                onChange={(e) => setNewAdminPass(e.target.value)}
                placeholder="كلمة مرور جديدة للمسؤول..."
                dir="ltr"
                className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white text-right focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-[#0B0F19] border border-slate-800 space-y-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <p className="text-xs font-bold text-white">الجهات المخوّلة بإضافة وتعديل المواطنين</p>
              </div>
              <p className="text-[11px] text-slate-400">
                إضافة المواطنين حصرية للمسؤول العام، أو الجهات والحسابات التي يحددها هنا:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { id: 'police', label: 'وزارة الداخلية (الشرطة)' },
                    { id: 'justice', label: 'وزارة العدل (القضاء)' },
                    { id: 'health', label: 'وزارة الصحة (EMS)' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.id}
                    className="flex items-center gap-2 p-2.5 rounded-lg bg-[#111827] border border-slate-800 text-xs text-slate-200 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={citizenCreateAgencies.includes(item.id)}
                      onChange={() => toggleAgencyCitizenPermission(item.id)}
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>حفظ الإعدادات</span>
            </button>
          </form>

          <div className="p-4 sm:p-6 rounded-xl bg-[#111827] border border-slate-800 space-y-5">
            <div>
              <h2 className="text-base font-bold text-white">النسخ الاحتياطي واستعادة البيانات</h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                تتم مزامنة جميع البيانات لحظياً مع قاعدة البيانات السحابية (Firebase Firestore). يمكنك تصدير نسخة احتياطية كاملة بصيغة JSON لنقلها أو استعادتها في أي وقت.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
              <button
                type="button"
                onClick={onExportJsonBackup}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>تصدير نسخة احتياطية (JSON)</span>
              </button>

              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 bg-[#0B0F19] hover:bg-slate-800 text-xs font-semibold text-slate-200 transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>استيراد نسخة احتياطية (JSON)</span>
              </button>
              <input
                ref={jsonInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportJson}
                className="hidden"
              />
            </div>

            <div className="pt-4 border-t border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-emerald-400 flex items-center gap-1.5">
                    <Skull className="w-4 h-4" />
                    <span>حدث تهكير الهواتف (الجماعة المجهولة وانقطاع الكهرباء)</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    عند التفعيل، يظهر للمواطنين بعد إدخال رمز الـ PIN شاشة تهكير باللون الأسود والأخضر وتُقفل التطبيقات، مع استثناء حساب الأدمن لإلغاء الحدث في أي وقت.
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-bold shrink-0 ${
                    settings.phonesHacked
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  {settings.phonesHacked ? 'مُفعّل الآن' : 'متوقف'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onTogglePhonesHacked && (
                  <button
                    type="button"
                    onClick={() => onTogglePhonesHacked(!settings.phonesHacked)}
                    className={`w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                      settings.phonesHacked
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-rose-600 hover:bg-rose-500 text-white'
                    }`}
                  >
                    <Power className="w-4 h-4" />
                    <span>
                      {settings.phonesHacked
                        ? 'إلغاء التهكير وإعادة الهواتف للوضع الطبيعي'
                        : 'تهكير الهواتف'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSubTab('hacker_sites')}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-emerald-500/40 bg-emerald-950/60 hover:bg-emerald-900/60 text-xs font-bold text-emerald-300 transition-colors"
                >
                  <MapPin className="w-4 h-4" />
                  <span>إدارة مواقع الهكر والـ IP على الخريطة</span>
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 space-y-2">
              <h3 className="text-sm font-bold text-red-400">إعادة ضبط البيانات التجريبية</h3>
              <p className="text-xs text-slate-400">
                سيتم مسح التعديلات الحالية وإرجاع المدينة والرتب والمواطنين والحسابات إلى الحالة الافتراضية الأولية.
              </p>
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-red-500/40 bg-red-600/10 hover:bg-red-600/20 text-xs font-semibold text-red-300 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة ضبط البيانات التجريبية</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Provinces Management (Max 5) */}
      {subTab === 'provinces' && (
        <div className="p-4 sm:p-6 rounded-xl bg-[#111827] border border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white">
                إدارة المحافظات ({provinces.length} / {MAX_PROVINCES})
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                إضافة وتعديل وحذف محافظات المدينة بحد أقصى {MAX_PROVINCES} محافظات وتنعكس تلقائياً في السجلات
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setProvinceError(null);
                if (!newProvinceName.trim()) return;
                const err = onAddProvince(newProvinceName.trim());
                if (err) {
                  setProvinceError(err);
                  return;
                }
                setNewProvinceName('');
              }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto"
            >
              <input
                type="text"
                value={newProvinceName}
                onChange={(e) => setNewProvinceName(e.target.value)}
                disabled={provinces.length >= MAX_PROVINCES}
                placeholder="اسم المحافظة الجديدة..."
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={provinces.length >= MAX_PROVINCES}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-white whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة محافظة</span>
              </button>
            </form>
          </div>

          {provinces.length >= MAX_PROVINCES && (
            <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center gap-2.5 text-xs text-amber-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                تم الوصول للحد الأقصى المسموح به ({MAX_PROVINCES} محافظات). لا يمكن إضافة المزيد قبل حذف إحدى المحافظات الحالية.
              </span>
            </div>
          )}

          {provinceError && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              {provinceError}
            </div>
          )}

          <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg overflow-hidden">
            {provinces.map((prov, index) => (
              <div
                key={prov}
                className="px-3.5 sm:px-4 py-3 bg-[#0B0F19] flex flex-wrap items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  <span className="font-mono-tabular text-xs font-bold text-slate-500 w-6 shrink-0">
                    #{index + 1}
                  </span>
                  {editingProvince === prov ? (
                    <input
                      type="text"
                      value={editingProvinceName}
                      onChange={(e) => setEditingProvinceName(e.target.value)}
                      className="min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded bg-[#111827] border border-violet-500 text-sm text-white w-full max-w-md"
                    />
                  ) : (
                    <span className="text-sm font-semibold text-white truncate">{prov}</span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {editingProvince === prov ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setProvinceError(null);
                          if (editingProvinceName.trim()) {
                            const err = onUpdateProvince(prov, editingProvinceName.trim());
                            if (err) {
                              setProvinceError(err);
                              return;
                            }
                          }
                          setEditingProvince(null);
                        }}
                        className="min-h-[38px] sm:min-h-0 px-3 py-1 rounded bg-emerald-600 text-xs font-semibold text-white"
                      >
                        حفظ
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingProvince(null)}
                        className="min-h-[38px] sm:min-h-0 px-3 py-1 rounded border border-slate-700 text-xs text-slate-300"
                      >
                        إلغاء
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProvince(prov);
                          setEditingProvinceName(prov);
                          setProvinceError(null);
                        }}
                        className="min-h-[38px] min-w-[38px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1.5 rounded border border-slate-800 text-blue-400 hover:bg-blue-500/10"
                        title="تعديل المحافظة"
                        aria-label="تعديل المحافظة"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const err = onDeleteProvince(prov);
                          setProvinceError(err);
                        }}
                        className="min-h-[38px] min-w-[38px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1.5 rounded border border-slate-800 text-red-400 hover:bg-red-500/10"
                        title="حذف المحافظة"
                        aria-label="حذف المحافظة"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Jobs & Entities Management (Admin Only) */}
      {subTab === 'jobs' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
            {/* Add Entity / Job Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setJobError(null);
                if (!newJobName.trim()) {
                  setJobError('يرجى إدخال اسم الجهة أو الوظيفة.');
                  return;
                }
                const err = onAddJob({
                  name: newJobName.trim(),
                  entityType: newJobEntityType,
                  sector: newJobSector.trim(),
                  entityIcon: newJobIcon,
                  cardColor: newJobColor,
                  description: newJobDesc.trim(),
                  discordChannelUrl: newJobDiscordChannelUrl.trim(),
                  isOpen: newJobIsOpen,
                });
                if (err) {
                  setJobError(err);
                  return;
                }
                setNewJobName('');
                setNewJobSector('');
                setNewJobDesc('');
                setNewJobDiscordChannelUrl('');
                setNewJobIsOpen(true);
              }}
              className="lg:col-span-5 p-4 sm:p-6 rounded-xl bg-[#111827] border border-slate-800 space-y-4 h-fit"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${JOB_CARD_COLORS[newJobColor].gradient} flex items-center justify-center text-white shadow-md shrink-0`}
                  >
                    {renderJobCardIcon(newJobIcon, 'w-5 h-5')}
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">إضافة جهة أو وظيفة</h2>
                    <p className="text-xs text-slate-400">
                      تظهر كمربع تفاعلي في تطبيق التوظيف مع رابط روم الديسكورد
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  اسم الجهة / الوظيفة
                </label>
                <input
                  type="text"
                  required
                  value={newJobName}
                  onChange={(e) => setNewJobName(e.target.value)}
                  placeholder="مثال: الأمن العام، مطعم المدينة، ورشة لوس سانتوس، عصابة فاغوس..."
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white focus:outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  نوع الجهة
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {JOB_ENTITY_TYPES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setNewJobEntityType(t.id)}
                      className={`min-h-[36px] rounded-lg text-xs font-bold border transition-colors ${
                        newJobEntityType === t.id
                          ? 'bg-violet-600 border-violet-500 text-white'
                          : 'bg-[#0B0F19] border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {t.labelAr}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    تصنيف فرعي (اختياري)
                  </label>
                  <input
                    type="text"
                    value={newJobSector}
                    onChange={(e) => setNewJobSector(e.target.value)}
                    placeholder="حكومي، مطاعم، ورش، شركات..."
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => setNewJobIsOpen((prev) => !prev)}
                    className={`w-full min-h-[40px] px-3 rounded-lg border flex items-center justify-between text-xs font-bold transition-colors ${
                      newJobIsOpen
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                    }`}
                  >
                    <span>الحالة: {newJobIsOpen ? 'مفتوح للتقديم' : 'مغلق حالياً'}</span>
                    {newJobIsOpen ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <Lock className="w-4 h-4 shrink-0" />
                    )}
                  </button>
                </div>
              </div>

              {/* Icon Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  أيقونة البطاقة
                </label>
                <div className="grid grid-cols-6 gap-1.5">
                  {JOB_CARD_ICON_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setNewJobIcon(opt.id)}
                      title={opt.labelAr}
                      aria-label={opt.labelAr}
                      className={`h-10 rounded-lg border flex items-center justify-center transition-all ${
                        newJobIcon === opt.id
                          ? 'bg-violet-600/25 border-violet-400 text-white'
                          : 'bg-[#0B0F19] border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {renderJobCardIcon(opt.id, 'w-4 h-4')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  لون الشعار
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {(Object.keys(JOB_CARD_COLORS) as JobCardColor[]).map((cKey) => (
                    <button
                      key={cKey}
                      type="button"
                      onClick={() => setNewJobColor(cKey)}
                      title={JOB_CARD_COLORS[cKey].labelAr}
                      aria-label={JOB_CARD_COLORS[cKey].labelAr}
                      className={`w-7 h-7 rounded-full ${JOB_CARD_COLORS[cKey].swatch} transition-transform ${
                        newJobColor === cKey
                          ? 'ring-2 ring-white ring-offset-2 ring-offset-[#111827] scale-110'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  وصف مختصر (اختياري)
                </label>
                <textarea
                  rows={2}
                  value={newJobDesc}
                  onChange={(e) => setNewJobDesc(e.target.value)}
                  placeholder="نبذة مختصرة عن الجهة أو الوظيفة تظهر للمواطن عند الضغط..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white resize-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-[#0B0F19] border border-indigo-500/30 space-y-1.5">
                <label className="block text-xs font-bold text-indigo-300">
                  رابط روم التقديم في الديسكورد
                </label>
                <input
                  type="url"
                  value={newJobDiscordChannelUrl}
                  onChange={(e) => setNewJobDiscordChannelUrl(e.target.value)}
                  placeholder="https://discord.com/channels/SERVER_ID/CHANNEL_ID"
                  dir="ltr"
                  className="w-full min-h-[38px] px-3 rounded-lg bg-[#111827] border border-slate-700 text-[11px] font-mono-tabular text-white focus:outline-none focus:border-indigo-400"
                />
                <p className="text-[11px] text-slate-400">
                  عند فتح التقديم سيظهر للمواطن زر مباشر ينقله إلى هذا الروم في الديسكورد.
                </p>
              </div>

              {jobError && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                  {jobError}
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة الجهة / الوظيفة للقائمة</span>
              </button>

              <div className="p-3 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-slate-400 leading-relaxed">
                المسمى الافتراضي للمواطن قبل التعيين هو:{' '}
                <strong className="text-amber-300">{DEFAULT_JOB_TITLE}</strong>.
              </div>
            </form>

            {/* Jobs & Entities Catalog List */}
            <div className="lg:col-span-7 p-4 sm:p-6 rounded-xl bg-[#111827] border border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-white">
                    الجهات والوظائف المعتمدة ({jobs.length})
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    إدارة التقديم السريع (فتح/إغلاق) وروابط رومات الديسكورد ومظهر المربعات
                  </p>
                </div>
                <div className="relative w-full sm:w-56">
                  <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={jobSearch}
                    onChange={(e) => setJobSearch(e.target.value)}
                    placeholder="بحث في الجهات والوظائف..."
                    className="w-full min-h-[40px] pr-9 pl-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setJobTypeFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    jobTypeFilter === 'all'
                      ? 'bg-violet-600 text-white'
                      : 'bg-[#0B0F19] border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  الكل ({jobs.length})
                </button>
                {JOB_ENTITY_TYPES.map((t) => {
                  const count = jobs.filter((j) => resolveJobVisuals(j).entityType === t.id).length;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setJobTypeFilter(t.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        jobTypeFilter === t.id
                          ? 'bg-violet-600 text-white'
                          : 'bg-[#0B0F19] border border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {t.labelAr} ({count})
                    </button>
                  );
                })}
              </div>

              {(() => {
                const q = jobSearch.trim().toLowerCase();
                const visibleJobs = [...jobs]
                  .sort((a, b) => a.order - b.order)
                  .filter((j) => {
                    const visuals = resolveJobVisuals(j);
                    if (jobTypeFilter !== 'all' && visuals.entityType !== jobTypeFilter) {
                      return false;
                    }
                    if (!q) return true;
                    return (
                      j.name.toLowerCase().includes(q) ||
                      (j.sector ?? '').toLowerCase().includes(q) ||
                      (j.description ?? '').toLowerCase().includes(q)
                    );
                  });

                if (visibleJobs.length === 0) {
                  return (
                    <div className="p-8 rounded-xl bg-[#0B0F19] border border-slate-800 text-center text-xs text-slate-400">
                      {jobs.length === 0
                        ? 'لا توجد جهات أو وظائف مضافة بعد. أضف جهة جديدة من النموذج المجاور.'
                        : 'لا توجد نتائج مطابقة للبحث أو الفلتر الحالي.'}
                    </div>
                  );
                }

                return (
                  <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl overflow-hidden">
                    {visibleJobs.map((job) => {
                      const assignedCount = citizens.filter(
                        (c) =>
                          c.jobId === job.id ||
                          (!c.jobId && c.jobTitle?.trim() === job.name)
                      ).length;
                      const isEditing = editingJobId === job.id;
                      const isOpen = job.isOpen !== false;
                      const visuals = resolveJobVisuals(job);
                      const colorStyle = JOB_CARD_COLORS[visuals.color];
                      const discordUrl = resolveJobDiscordUrl(job);

                      return (
                        <div key={job.id} className="p-3.5 sm:p-4 bg-[#0B0F19]">
                          {isEditing ? (
                            <div className="space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <input
                                  type="text"
                                  required
                                  value={editJobName}
                                  onChange={(e) => setEditJobName(e.target.value)}
                                  placeholder="اسم الجهة / الوظيفة"
                                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#111827] border border-violet-500 text-xs text-white"
                                />
                                <input
                                  type="text"
                                  value={editJobSector}
                                  onChange={(e) => setEditJobSector(e.target.value)}
                                  placeholder="تصنيف فرعي (اختياري)"
                                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-xs text-white"
                                />
                              </div>

                              <div className="grid grid-cols-4 gap-1.5">
                                {JOB_ENTITY_TYPES.map((t) => (
                                  <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => setEditJobEntityType(t.id)}
                                    className={`min-h-[34px] rounded-lg text-xs font-bold border ${
                                      editJobEntityType === t.id
                                        ? 'bg-violet-600 border-violet-500 text-white'
                                        : 'bg-[#111827] border-slate-700 text-slate-300'
                                    }`}
                                  >
                                    {t.labelAr}
                                  </button>
                                ))}
                              </div>

                              <div className="grid grid-cols-6 gap-1.5">
                                {JOB_CARD_ICON_OPTIONS.map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => setEditJobIcon(opt.id)}
                                    title={opt.labelAr}
                                    className={`h-9 rounded-lg border flex items-center justify-center ${
                                      editJobIcon === opt.id
                                        ? 'bg-violet-600/25 border-violet-400 text-white'
                                        : 'bg-[#111827] border-slate-800 text-slate-400'
                                    }`}
                                  >
                                    {renderJobCardIcon(opt.id, 'w-4 h-4')}
                                  </button>
                                ))}
                              </div>

                              <div className="flex items-center gap-2 flex-wrap">
                                {(Object.keys(JOB_CARD_COLORS) as JobCardColor[]).map((cKey) => (
                                  <button
                                    key={cKey}
                                    type="button"
                                    onClick={() => setEditJobColor(cKey)}
                                    title={JOB_CARD_COLORS[cKey].labelAr}
                                    className={`w-6 h-6 rounded-full ${JOB_CARD_COLORS[cKey].swatch} ${
                                      editJobColor === cKey
                                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0B0F19]'
                                        : 'opacity-70'
                                    }`}
                                  />
                                ))}
                              </div>

                              <textarea
                                rows={2}
                                value={editJobDesc}
                                onChange={(e) => setEditJobDesc(e.target.value)}
                                placeholder="وصف مختصر (اختياري)"
                                className="w-full px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-xs text-white resize-none"
                              />

                              <input
                                type="url"
                                value={editJobDiscordChannelUrl}
                                onChange={(e) => setEditJobDiscordChannelUrl(e.target.value)}
                                placeholder="https://discord.com/channels/SERVER_ID/CHANNEL_ID"
                                dir="ltr"
                                className="w-full min-h-[38px] px-3 rounded-lg bg-[#111827] border border-indigo-500/40 text-[11px] font-mono-tabular text-white"
                              />

                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditJobIsOpen((prev) => !prev)}
                                  className={`min-h-[36px] px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 ${
                                    editJobIsOpen
                                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                      : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                                  }`}
                                >
                                  {editJobIsOpen ? (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  ) : (
                                    <Lock className="w-3.5 h-3.5" />
                                  )}
                                  <span>{editJobIsOpen ? 'مفتوح للتقديم' : 'التقديم مغلق'}</span>
                                </button>

                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setEditingJobId(null)}
                                    className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300"
                                  >
                                    إلغاء
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setJobError(null);
                                      const err = onUpdateJob(job.id, {
                                        name: editJobName.trim(),
                                        entityType: editJobEntityType,
                                        sector: editJobSector.trim(),
                                        entityIcon: editJobIcon,
                                        cardColor: editJobColor,
                                        description: editJobDesc.trim(),
                                        discordChannelUrl: editJobDiscordChannelUrl.trim(),
                                        isOpen: editJobIsOpen,
                                        requirements: job.requirements ?? '',
                                        discordGuildId: job.discordGuildId ?? '',
                                        discordChannelId: job.discordChannelId ?? '',
                                        discordWebhookUrl: job.discordWebhookUrl ?? '',
                                      });
                                      if (err) {
                                        setJobError(err);
                                        return;
                                      }
                                      setEditingJobId(null);
                                    }}
                                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                                  >
                                    حفظ التعديل
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex items-start gap-3 min-w-0">
                                <div
                                  className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${colorStyle.gradient} flex items-center justify-center text-white shadow-sm shrink-0`}
                                >
                                  {renderJobCardIcon(visuals.icon, 'w-5 h-5')}
                                </div>
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-sm font-bold text-white">{job.name}</span>
                                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-bold">
                                      {getJobEntityTypeLabel(visuals.entityType, 'ar')}
                                    </span>
                                    {job.sector && (
                                      <span className="text-xs text-amber-300 font-medium">
                                        · {job.sector}
                                      </span>
                                    )}
                                    <span className="text-xs font-mono-tabular text-slate-400">
                                      · {assignedCount} مواطن
                                    </span>
                                  </div>

                                  {job.description && (
                                    <p className="text-xs text-slate-400 break-words">
                                      {job.description}
                                    </p>
                                  )}

                                  <div className="flex items-center gap-2 flex-wrap pt-0.5">
                                    {discordUrl ? (
                                      <a
                                        href={discordUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/25 text-[11px] font-semibold"
                                      >
                                        <ExternalLink className="w-3 h-3" />
                                        <span>فتح روم الديسكورد</span>
                                      </a>
                                    ) : (
                                      <span className="text-[11px] text-amber-400/80">
                                        لم يتم تعيين رابط روم الديسكورد بعد
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setJobError(null);
                                    const err = onUpdateJob(job.id, {
                                      name: job.name,
                                      entityType: visuals.entityType,
                                      sector: job.sector ?? '',
                                      entityIcon: visuals.icon,
                                      cardColor: visuals.color,
                                      description: job.description ?? '',
                                      discordChannelUrl: job.discordChannelUrl ?? '',
                                      requirements: job.requirements ?? '',
                                      discordGuildId: job.discordGuildId ?? '',
                                      discordChannelId: job.discordChannelId ?? '',
                                      discordWebhookUrl: job.discordWebhookUrl ?? '',
                                      isOpen: !isOpen,
                                    });
                                    if (err) setJobError(err);
                                  }}
                                  className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                                    isOpen
                                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25'
                                      : 'bg-rose-500/15 border-rose-500/35 text-rose-300 hover:bg-rose-500/25'
                                  }`}
                                  title={isOpen ? 'انقر لإغلاق التقديم' : 'انقر لفتح التقديم'}
                                >
                                  {isOpen ? (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  ) : (
                                    <Lock className="w-3.5 h-3.5" />
                                  )}
                                  <span>{isOpen ? 'مفتوح' : 'مغلق'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setJobError(null);
                                    setEditingJobId(job.id);
                                    setEditJobName(job.name ?? '');
                                    setEditJobEntityType(visuals.entityType);
                                    setEditJobSector(job.sector ?? '');
                                    setEditJobIcon(visuals.icon);
                                    setEditJobColor(visuals.color);
                                    setEditJobDesc(job.description ?? '');
                                    setEditJobIsOpen(isOpen);
                                    setEditJobDiscordChannelUrl(
                                      job.discordChannelUrl ?? resolveJobDiscordUrl(job) ?? ''
                                    );
                                  }}
                                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-slate-800 text-blue-400 hover:bg-blue-500/10"
                                  title="تعديل الجهة / الوظيفة"
                                  aria-label="تعديل الجهة / الوظيفة"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteJobTarget(job)}
                                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-slate-800 text-red-400 hover:bg-red-500/10"
                                  title="حذف الجهة / الوظيفة"
                                  aria-label="حذف الجهة / الوظيفة"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* 2. Police Ranks */}
      {subTab === 'police_ranks' && (
        <div className="p-4 sm:p-6 rounded-xl bg-[#111827] border border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white">هيكلة رتب الشرطة (من الأعلى للأدنى)</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                أضف أو عدّل أو رتب السلم الوظيفي لوزارة الداخلية
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newPoliceRankName.trim()) return;
                onAddPoliceRank(newPoliceRankName.trim());
                setNewPoliceRankName('');
              }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto"
            >
              <input
                type="text"
                value={newPoliceRankName}
                onChange={(e) => setNewPoliceRankName(e.target.value)}
                placeholder="اسم الرتبة الجديدة..."
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة رتبة</span>
              </button>
            </form>
          </div>

          {prError && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              {prError}
            </div>
          )}

          <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg overflow-hidden">
            {sortedPoliceRanks.map((rank, index) => (
              <div
                key={rank.id}
                className="px-3 sm:px-4 py-3 bg-[#0B0F19] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
                  <span className="font-mono-tabular text-xs font-bold text-slate-500 w-7 shrink-0">
                    #{index + 1}
                  </span>
                  {editingPRId === rank.id ? (
                    <input
                      type="text"
                      value={editingPRName}
                      onChange={(e) => setEditingPRName(e.target.value)}
                      className="min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded bg-[#111827] border border-violet-500 text-sm text-white w-full max-w-md"
                    />
                  ) : (
                    <span className="text-sm font-semibold text-white truncate">{rank.name}</span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {editingPRId === rank.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingPRName.trim()) {
                            onUpdatePoliceRank(rank.id, editingPRName.trim());
                          }
                          setEditingPRId(null);
                        }}
                        className="min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded bg-emerald-600 text-xs font-semibold text-white"
                      >
                        حفظ
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPRId(null)}
                        className="min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded border border-slate-700 text-xs text-slate-300"
                      >
                        إلغاء
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => onMovePoliceRank(rank.id, 'up')}
                        className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:p-1.5 flex items-center justify-center rounded border border-slate-800 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                        title="رفع الترتيب"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === sortedPoliceRanks.length - 1}
                        onClick={() => onMovePoliceRank(rank.id, 'down')}
                        className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:p-1.5 flex items-center justify-center rounded border border-slate-800 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                        title="خفض الترتيب"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPRId(rank.id);
                          setEditingPRName(rank.name);
                          setPrError(null);
                        }}
                        className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:p-1.5 flex items-center justify-center rounded border border-slate-800 text-blue-400 hover:bg-blue-500/10"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const err = onDeletePoliceRank(rank.id);
                          setPrError(err);
                        }}
                        className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:p-1.5 flex items-center justify-center rounded border border-slate-800 text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2b. Health Ranks */}
      {subTab === 'health_ranks' && (
        <div className="p-4 sm:p-6 rounded-xl bg-[#111827] border border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white">هيكلة رتب وزارة الصحة (من الأعلى للأدنى)</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                أضف أو عدّل أو رتب السلم الوظيفي للطاقم الطبي والإسعافي (EMS)
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newHealthRankName.trim()) return;
                onAddHealthRank(newHealthRankName.trim());
                setNewHealthRankName('');
              }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto"
            >
              <input
                type="text"
                value={newHealthRankName}
                onChange={(e) => setNewHealthRankName(e.target.value)}
                placeholder="اسم الرتبة الصحية الجديدة..."
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة رتبة</span>
              </button>
            </form>
          </div>

          {hrError && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              {hrError}
            </div>
          )}

          <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg overflow-hidden">
            {sortedHealthRanks.map((rank, index) => (
              <div
                key={rank.id}
                className="px-3 sm:px-4 py-3 bg-[#0B0F19] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
                  <span className="font-mono-tabular text-xs font-bold text-slate-500 w-7 shrink-0">
                    #{index + 1}
                  </span>
                  {editingHRId === rank.id ? (
                    <input
                      type="text"
                      value={editingHRName}
                      onChange={(e) => setEditingHRName(e.target.value)}
                      className="min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded bg-[#111827] border border-emerald-500 text-sm text-white w-full max-w-md"
                    />
                  ) : (
                    <span className="text-sm font-semibold text-white truncate">{rank.name}</span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {editingHRId === rank.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingHRName.trim()) {
                            onUpdateHealthRank(rank.id, editingHRName.trim());
                          }
                          setEditingHRId(null);
                        }}
                        className="min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded bg-emerald-600 text-xs font-semibold text-white"
                      >
                        حفظ
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingHRId(null)}
                        className="min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded border border-slate-700 text-xs text-slate-300"
                      >
                        إلغاء
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => onMoveHealthRank(rank.id, 'up')}
                        className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:p-1.5 flex items-center justify-center rounded border border-slate-800 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                        title="رفع الترتيب"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === sortedHealthRanks.length - 1}
                        onClick={() => onMoveHealthRank(rank.id, 'down')}
                        className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:p-1.5 flex items-center justify-center rounded border border-slate-800 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                        title="خفض الترتيب"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingHRId(rank.id);
                          setEditingHRName(rank.name);
                          setHrError(null);
                        }}
                        className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:p-1.5 flex items-center justify-center rounded border border-slate-800 text-blue-400 hover:bg-blue-500/10"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const err = onDeleteHealthRank(rank.id);
                          setHrError(err);
                        }}
                        className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:p-1.5 flex items-center justify-center rounded border border-slate-800 text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Judge Ranks & Permissions */}
      {subTab === 'judge_ranks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            {jrError && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                {jrError}
              </div>
            )}
            {sortedJudgeRanks.map((jr) => (
              <div
                key={jr.id}
                className="p-4 sm:p-5 rounded-xl bg-[#111827] border border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-amber-300 truncate">{jr.name}</h3>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingJR(jr);
                        setNewJRName(jr.name ?? '');
                        setNewJRPerms({
                          manageCitizens: Boolean(jr.permissions?.manageCitizens),
                          manageVerdicts: Boolean(jr.permissions?.manageVerdicts),
                          manageWarrants: Boolean(jr.permissions?.manageWarrants),
                          deleteRecords: Boolean(jr.permissions?.deleteRecords),
                          viewFullRecords: Boolean(jr.permissions?.viewFullRecords),
                        });
                        setJrError(null);
                      }}
                      className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:p-1.5 flex items-center justify-center rounded border border-slate-700 text-blue-400 hover:bg-blue-500/10"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const err = onDeleteJudgeRank(jr.id);
                        setJrError(err);
                      }}
                      className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:p-1.5 flex items-center justify-center rounded border border-slate-700 text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-2">
                  {PERMISSION_LABELS.map((perm) => (
                    <label
                      key={perm.key}
                      className="flex items-center gap-2.5 py-1 sm:py-0 text-xs text-slate-300 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(jr.permissions?.[perm.key])}
                        onChange={(e) =>
                          onUpdateJudgeRank(jr.id, jr.name, {
                            ...jr.permissions,
                            [perm.key]: e.target.checked,
                          })
                        }
                        className="rounded border-slate-600 text-amber-500"
                      />
                      <span>{perm.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newJRName.trim()) return;
              if (editingJR) {
                onUpdateJudgeRank(editingJR.id, newJRName.trim(), newJRPerms);
                setEditingJR(null);
              } else {
                onAddJudgeRank(newJRName.trim(), newJRPerms);
              }
              setNewJRName('');
            }}
            className="lg:col-span-5 p-4 sm:p-6 rounded-xl bg-[#111827] border border-slate-800 space-y-4 h-fit"
          >
            <h3 className="text-base font-bold text-white">
              {editingJR ? `تعديل رتبة: ${editingJR.name}` : 'إضافة رتبة قضائية جديدة'}
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                اسم الرتبة القضائية
              </label>
              <input
                type="text"
                required
                value={newJRName}
                onChange={(e) => setNewJRName(e.target.value)}
                placeholder="مثال: قاضي تنفيذ"
                className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-300">الصلاحيات الممنوحة:</p>
              {PERMISSION_LABELS.map((perm) => (
                <label
                  key={perm.key}
                  className="flex items-center gap-2.5 p-3 sm:p-2.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-slate-200 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(newJRPerms[perm.key])}
                    onChange={(e) =>
                      setNewJRPerms((prev) => ({
                        ...prev,
                        [perm.key]: e.target.checked,
                      }))
                    }
                  />
                  <span>{perm.label}</span>
                </label>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-2">
              {editingJR && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingJR(null);
                    setNewJRName('');
                  }}
                  className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-lg border border-slate-700 text-xs text-slate-300"
                >
                  إلغاء
                </button>
              )}
              <button
                type="submit"
                className="flex-1 min-h-[44px] sm:min-h-0 py-2.5 px-4 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white"
              >
                {editingJR ? 'حفظ تعديلات الرتبة' : 'إضافة الرتبة القضائية'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4. Accounts Management */}
      {subTab === 'accounts' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-white">حسابات الشرطة والقضاء ووزارة الصحة</h2>
            <button
              type="button"
              onClick={openCreateAccount}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
            >
              <UserPlus className="w-4 h-4" />
              <span>إنشاء حساب جديد</span>
            </button>
          </div>

          {/* Mobile Accounts Cards (< md) */}
          <div className="md:hidden space-y-3">
            {manageableAccounts.map((acc) => {
              const rankName =
                acc.agency === 'police'
                  ? policeRanks.find((r) => r.id === acc.rankId)?.name
                  : acc.agency === 'health'
                    ? healthRanks.find((r) => r.id === acc.rankId)?.name
                    : judgeRanks.find((r) => r.id === acc.rankId)?.name;

              const agencyText =
                acc.agency === 'police'
                  ? 'وزارة الداخلية'
                  : acc.agency === 'health'
                    ? 'وزارة الصحة'
                    : 'وزارة العدل';

              const agencyColor =
                acc.agency === 'police'
                  ? 'text-blue-400'
                  : acc.agency === 'health'
                    ? 'text-emerald-400'
                    : 'text-amber-400';

              const typedAgency: 'police' | 'justice' | 'health' =
                acc.agency === 'justice' ? 'justice' : acc.agency === 'health' ? 'health' : 'police';
              const linkedCit = acc.citizenId
                ? citizens.find((c) => c.id === acc.citizenId)
                : undefined;
              const liveUsername = linkedCit?.nationalId ?? acc.username;
              const livePassword = linkedCit?.password ?? acc.password;

              return (
                <div
                  key={acc.id}
                  className="p-4 rounded-xl bg-[#111827] border border-slate-800 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-base font-bold text-white truncate">{acc.fullName}</p>
                        {acc.canManageCitizens && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] font-semibold text-amber-300">
                            صلاحية مواطنين
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-mono-tabular text-slate-400 mt-0.5 truncate">
                        الرقم الوطني: {liveUsername}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded border text-xs font-semibold shrink-0 ${
                        acc.active
                          ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                          : 'text-red-400 bg-red-500/10 border-red-500/30'
                      }`}
                    >
                      {acc.active ? 'مفعّل' : 'معطّل'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-xs">
                    <div>
                      <span className="text-slate-400">الجهة: </span>
                      <span className={`font-semibold ${agencyColor}`}>{agencyText}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">الرتبة: </span>
                      <span className="text-slate-200">{rankName ?? '—'}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAccount(acc.id, {
                          fullName: acc.fullName,
                          username: liveUsername,
                          password: livePassword,
                          agency: typedAgency,
                          rankId: acc.rankId,
                          citizenId: acc.citizenId,
                          active: !acc.active,
                          canManageCitizens: Boolean(acc.canManageCitizens),
                        })
                      }
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:text-amber-300"
                      title={acc.active ? 'تعطيل الحساب' : 'تفعيل الحساب'}
                      aria-label={acc.active ? 'تعطيل الحساب' : 'تفعيل الحساب'}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditAccount(acc)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-slate-700 text-blue-400 hover:bg-blue-500/10"
                      title="تعديل الحساب"
                      aria-label="تعديل الحساب"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAccount(acc.id)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-slate-700 text-red-400 hover:bg-red-500/10"
                      title="حذف الحساب"
                      aria-label="حذف الحساب"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Accounts Table (md+) */}
          <div className="hidden md:block rounded-xl bg-[#111827] border border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-[#0B0F19] border-b border-slate-800 text-xs font-semibold text-slate-400">
                    <th className="py-3.5 px-4">الاسم</th>
                    <th className="py-3.5 px-4">اسم المستخدم</th>
                    <th className="py-3.5 px-4">الجهة</th>
                    <th className="py-3.5 px-4">الرتبة</th>
                    <th className="py-3.5 px-4">الحالة</th>
                    <th className="py-3.5 px-4 text-left">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-sm">
                  {manageableAccounts.map((acc) => {
                    const rankName =
                      acc.agency === 'police'
                        ? policeRanks.find((r) => r.id === acc.rankId)?.name
                        : acc.agency === 'health'
                          ? healthRanks.find((r) => r.id === acc.rankId)?.name
                          : judgeRanks.find((r) => r.id === acc.rankId)?.name;

                    const agencyText =
                      acc.agency === 'police'
                        ? 'وزارة الداخلية'
                        : acc.agency === 'health'
                          ? 'وزارة الصحة'
                          : 'وزارة العدل';

                    const agencyColor =
                      acc.agency === 'police'
                        ? 'text-blue-400'
                        : acc.agency === 'health'
                          ? 'text-emerald-400'
                          : 'text-amber-400';

                    const typedAgency: 'police' | 'justice' | 'health' =
                      acc.agency === 'justice'
                        ? 'justice'
                        : acc.agency === 'health'
                          ? 'health'
                          : 'police';
                    const linkedCit = acc.citizenId
                      ? citizens.find((c) => c.id === acc.citizenId)
                      : undefined;
                    const liveUsername = linkedCit?.nationalId ?? acc.username;
                    const livePassword = linkedCit?.password ?? acc.password;

                    return (
                      <tr key={acc.id} className="hover:bg-slate-800/35">
                        <td className="py-3 px-4 font-semibold text-white">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span>{acc.fullName}</span>
                            {acc.canManageCitizens && (
                              <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] font-semibold text-amber-300">
                                صلاحية مواطنين
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-slate-300">
                          {liveUsername}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-xs font-semibold ${agencyColor}`}>
                            {agencyText}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-300 text-xs">{rankName ?? '—'}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded border text-xs font-semibold ${
                              acc.active
                                ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                                : 'text-red-400 bg-red-500/10 border-red-500/30'
                            }`}
                          >
                            {acc.active ? 'مفعّل' : 'معطّل'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateAccount(acc.id, {
                                  fullName: acc.fullName,
                                  username: liveUsername,
                                  password: livePassword,
                                  agency: typedAgency,
                                  rankId: acc.rankId,
                                  citizenId: acc.citizenId,
                                  active: !acc.active,
                                  canManageCitizens: Boolean(acc.canManageCitizens),
                                })
                              }
                              className="p-1.5 rounded border border-slate-700 text-slate-300 hover:text-amber-300"
                              title={acc.active ? 'تعطيل الحساب' : 'تفعيل الحساب'}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditAccount(acc)}
                              className="p-1.5 rounded border border-slate-700 text-blue-400 hover:bg-blue-500/10"
                              title="تعديل الحساب"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteAccount(acc.id)}
                              className="p-1.5 rounded border border-slate-700 text-red-400 hover:bg-red-500/10"
                              title="حذف الحساب"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. Departments & Citizens */}
      {subTab === 'depts_citizens' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Departments */}
          <div className="p-4 sm:p-6 rounded-xl bg-[#111827] border border-slate-800 space-y-4">
            <h2 className="text-base font-bold text-white">الأقسام الشرطية</h2>
            <div className="space-y-2">
              {departments.map((d) => (
                <div
                  key={d.id}
                  className="p-3 rounded-lg bg-[#0B0F19] border border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-mono-tabular text-xs font-bold text-blue-300 ml-2">
                      {d.code}
                    </span>
                    <span className="text-sm font-semibold text-white">{d.name}</span>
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
                      className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:p-1.5 flex items-center justify-center rounded border border-slate-700 text-blue-400"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeptError(onDeleteDepartment(d.id))}
                      className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:p-1.5 flex items-center justify-center rounded border border-slate-700 text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!deptCode.trim() || !deptName.trim()) return;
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
                setDeptError(null);
              }}
              className="pt-3 border-t border-slate-800 space-y-2.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="الرمز (RLRP)"
                  value={deptCode}
                  onChange={(e) => setDeptCode(e.target.value)}
                  dir="ltr"
                  className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white text-right"
                />
                <input
                  type="text"
                  placeholder="اسم القسم"
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  className="sm:col-span-2 min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                />
              </div>
              {deptError && <p className="text-xs text-red-400">{deptError}</p>}
              <button
                type="submit"
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
              >
                {deptEditId ? 'تحديث القسم' : 'إضافة قسم جديد'}
              </button>
            </form>
          </div>

          {/* Quick Citizen Creation & List */}
          <div className="p-4 sm:p-6 rounded-xl bg-[#111827] border border-slate-800 space-y-4">
            <h2 className="text-base font-bold text-white">إدارة المواطنين (إضافة سريعة)</h2>

            {createdCitBanner && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5 text-emerald-200">
                  <p className="font-bold">
                    تم إنشاء ملف المواطن: {getCitizenFullName(createdCitBanner)}
                  </p>
                  <p className="font-mono-tabular">
                    الرقم الوطني: {createdCitBanner.nationalId} · كلمة السر:{' '}
                    {createdCitBanner.password} · الوظيفة:{' '}
                    {createdCitBanner.jobTitle?.trim() || DEFAULT_JOB_TITLE}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreatedCitBanner(null)}
                  className="text-emerald-300 hover:text-white p-1"
                  aria-label="إخفاء"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!citFirst.trim() || !citSecond.trim() || !citPassword.trim()) return;
                const selectedJob = citJobId ? jobs.find((j) => j.id === citJobId) : undefined;
                const created = onCreateCitizen({
                  firstName: citFirst.trim(),
                  secondName: citSecond.trim(),
                  age: Number(citAge) || 18,
                  province: citProvince,
                  password: citPassword.trim(),
                  jobId: selectedJob?.id ?? '',
                  jobTitle: selectedJob?.name ?? DEFAULT_JOB_TITLE,
                });
                setCreatedCitBanner(created);
                setCitFirst('');
                setCitSecond('');
                setCitJobId('');
                setCitPassword(generateCitizenPassword());
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-4 border-b border-slate-800"
            >
              <input
                type="text"
                required
                placeholder="الاسم الأول"
                value={citFirst}
                onChange={(e) => setCitFirst(e.target.value)}
                className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                required
                placeholder="الاسم الثاني"
                value={citSecond}
                onChange={(e) => setCitSecond(e.target.value)}
                className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
              />
              <input
                type="number"
                min={16}
                max={100}
                value={citAge}
                onChange={(e) => setCitAge(Number(e.target.value))}
                className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white font-mono-tabular"
              />
              <select
                value={citProvince}
                onChange={(e) => setCitProvince(e.target.value as Province)}
                className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
              >
                {provinces.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <select
                value={citJobId}
                onChange={(e) => setCitJobId(e.target.value)}
                aria-label="الوظيفة"
                className="sm:col-span-2 min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
              >
                <option value="">الوظيفة: {DEFAULT_JOB_TITLE}</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.name}
                    {j.sector ? ` — ${j.sector}` : ''}
                  </option>
                ))}
              </select>
              <div className="sm:col-span-2 flex items-center gap-2">
                <input
                  type="text"
                  required
                  minLength={4}
                  placeholder="كلمة السر الشخصية الموحدة (الهاتف و MDT)"
                  value={citPassword}
                  onChange={(e) => setCitPassword(e.target.value)}
                  dir="ltr"
                  className="flex-1 min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular text-white text-right"
                />
                <button
                  type="button"
                  onClick={() => setCitPassword(generateCitizenPassword())}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-700 text-xs font-semibold text-slate-200 shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>توليد</span>
                </button>
              </div>
              <button
                type="submit"
                className="sm:col-span-2 min-h-[44px] sm:min-h-0 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white"
              >
                إضافة مواطن برقم وطني تلقائي (6 أرقام)
              </button>
            </form>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {citizens.map((c) => (
                <div
                  key={c.id}
                  className="p-3 sm:p-2.5 rounded-lg bg-[#0B0F19] border border-slate-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-white">{getCitizenFullName(c)}</span>
                    <span className="font-mono-tabular text-blue-300 mx-2">#{c.nationalId}</span>
                    <span className="text-slate-400">{c.province}</span>
                    <span className="text-amber-300 mx-2">
                      · {c.jobTitle?.trim() || DEFAULT_JOB_TITLE}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenCitizen(c.id)}
                    className="min-h-[36px] sm:min-h-0 px-2 text-violet-400 hover:underline font-semibold shrink-0"
                  >
                    عرض / تعديل
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5b. Bank, Salaries & Citizen Phone Passwords */}
      {subTab === 'bank_admin' && (
        <div className="space-y-6">
          {/* Mass Salary Disbursement */}
          <div className="p-4 sm:p-6 rounded-xl bg-[#111827] border border-slate-800 space-y-4">
            <div className="flex items-center gap-2">
              <Landmark className="w-5 h-5 text-emerald-400" />
              <h2 className="text-base font-bold text-white">صرف رواتب ومكافآت جماعية (البنك المركزي)</h2>
            </div>

            {bankAdminMsg && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
                {bankAdminMsg}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setBankAdminMsg(null);
                const val = Number(salaryAmount);
                if (!val || val <= 0) return;
                const err = onAdminDisburseSalary(
                  salaryScope,
                  val,
                  salaryReason.trim() || 'صرف رواتب حكومية'
                );
                if (err) {
                  setBankAdminMsg(err);
                } else {
                  setBankAdminMsg('تم صرف الرواتب وإيداعها في الحسابات البنكية فوراً.');
                }
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">الفئة المستهدفة</label>
                <select
                  value={salaryScope}
                  onChange={(e) => setSalaryScope(e.target.value as 'all' | 'police' | 'health')}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                >
                  <option value="all">جميع المواطنين</option>
                  <option value="police">منسوبي الشرطة (الروستر)</option>
                  <option value="health">منسوبي الصحة (EMS)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">المبلغ ($)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={salaryAmount}
                  onChange={(e) => setSalaryAmount(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">بيان الصرف</label>
                <input
                  type="text"
                  value={salaryReason}
                  onChange={(e) => setSalaryReason(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>صرف الرواتب الآن</span>
                </button>
              </div>
            </form>
          </div>

          {/* Citizens Bank Balances & Unified Passwords */}
          <div className="p-4 sm:p-6 rounded-xl bg-[#111827] border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">أرصدة المواطنين وكلمات السر الموحدة</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  تعديل الرصيد البنكي أو تعيين كلمة السر الموحدة (الهاتف و MDT) لأي مواطن
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                  placeholder="ابحث بالاسم أو الرقم الوطني..."
                  className="w-full min-h-[40px] pr-9 pl-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl overflow-hidden max-h-[420px] overflow-y-auto">
              {citizens
                .filter((c) => {
                  const q = bankSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    getCitizenFullName(c).toLowerCase().includes(q) ||
                    c.nationalId.includes(q)
                  );
                })
                .map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 bg-[#0B0F19] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-white">{getCitizenFullName(c)}</span>
                        <span className="font-mono-tabular text-xs text-blue-300">#{c.nationalId}</span>
                        <span className="font-mono-tabular text-xs font-bold text-emerald-400">
                          {formatCurrency(c.balance ?? 0)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        الحساب البنكي: ACC-{c.nationalId} · كلمة السر الموحدة:{' '}
                        <span className="font-mono-tabular text-slate-300">{c.password ?? '—'}</span>
                        {' · '}رمز قفل الهاتف (PIN):{' '}
                        <span
                          dir="ltr"
                          className={`inline-block font-mono-tabular font-bold px-1.5 py-0.5 rounded ${
                            c.phonePin
                              ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {c.phonePin ? c.phonePin : 'غير مُعيّن'}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditBalCitizen(c);
                          setEditBalValue(String(c.balance ?? 0));
                          setEditBalReason('تعديل إداري من البنك المركزي');
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-600/10 hover:bg-emerald-600/20 text-xs font-semibold text-emerald-300"
                      >
                        تعديل الرصيد
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResetPassCitizen(c);
                          setResetPassVal('');
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-violet-500/30 bg-violet-600/10 hover:bg-violet-600/20 text-xs font-semibold text-violet-300"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>كلمة السر الموحدة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResetPinCitizen(c);
                          setResetPinVal(c.phonePin ?? '');
                          setResetPinErr(null);
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-sky-500/30 bg-sky-600/10 hover:bg-sky-600/20 text-xs font-semibold text-sky-300"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>تعديل PIN الهاتف</span>
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* City Bills Issuer & Management */}
          {onAdminCreateCityBill && (
            <div className="p-4 sm:p-6 rounded-xl bg-[#111827] border border-slate-800 space-y-4">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-sky-400" />
                <div>
                  <h2 className="text-base font-bold text-white">إصدار وإدارة الفواتير والغرامات</h2>
                  <p className="text-xs text-slate-400">
                    إرسال فاتورة مالية مباشرة إلى تطبيق الفواتير في هاتف المواطن
                  </p>
                </div>
              </div>

              {billMsg && (
                <div className="p-3 rounded-lg bg-sky-500/10 border border-sky-500/30 text-xs text-sky-300">
                  {billMsg}
                </div>
              )}

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBillMsg(null);
                  const targetCit = billCitizenId || citizens[0]?.id || '';
                  const amt = Number(billAmount);
                  if (!targetCit || !Number.isFinite(amt) || amt < 1 || !billReason.trim()) {
                    setBillMsg('يرجى تحديد المواطن وإدخال مبلغ وسبب صحيحين.');
                    return;
                  }
                  const err = await onAdminCreateCityBill({
                    citizenId: targetCit,
                    category: billCategory,
                    amount: Math.round(amt),
                    reason: billReason.trim(),
                  });
                  if (err) {
                    setBillMsg(err);
                  } else {
                    setBillAmount('');
                    setBillReason('');
                    setBillMsg('تم إصدار الفاتورة بنجاح وإشعار المواطن.');
                  }
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3"
              >
                <select
                  value={billCitizenId || citizens[0]?.id || ''}
                  onChange={(e) => setBillCitizenId(e.target.value)}
                  className="min-h-[42px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                >
                  {citizens.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCitizenFullName(c)} (#{c.nationalId})
                    </option>
                  ))}
                </select>
                <select
                  value={billCategory}
                  onChange={(e) => setBillCategory(e.target.value as CityBillCategory)}
                  className="min-h-[42px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                >
                  <option value="traffic">مخالفة مرورية</option>
                  <option value="workshop">فاتورة ورشة</option>
                  <option value="hospital">فاتورة مستشفى</option>
                  <option value="gov">رسوم حكومية</option>
                  <option value="other">فاتورة أخرى</option>
                </select>
                <input
                  type="number"
                  min={1}
                  required
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  placeholder="المبلغ ($)"
                  className="min-h-[42px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular text-white"
                />
                <input
                  type="text"
                  required
                  value={billReason}
                  onChange={(e) => setBillReason(e.target.value)}
                  placeholder="سبب الفاتورة..."
                  className="min-h-[42px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                />
                <button
                  type="submit"
                  className="sm:col-span-4 min-h-[42px] rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white"
                >
                  إصدار الفاتورة الآن
                </button>
              </form>

              {cityBills.length > 0 && (
                <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                  {[...cityBills]
                    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                    .slice(0, 20)
                    .map((b) => (
                      <div
                        key={b.id}
                        className="p-3 bg-[#0B0F19] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">
                            {b.citizenName} (#{b.citizenNationalId}) — {b.reason}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {b.issuerName} ·{' '}
                            <span
                              className={
                                b.status === 'paid' ? 'text-emerald-400' : 'text-rose-400'
                              }
                            >
                              {b.status === 'paid' ? 'مدفوعة' : 'غير مدفوعة'}
                            </span>
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-tabular font-bold text-sky-400">
                            {formatCurrency(b.amount)}
                          </span>
                          {onAdminDeleteCityBill && (
                            <button
                              type="button"
                              onClick={() => onAdminDeleteCityBill(b.id)}
                              className="p-1.5 rounded border border-slate-800 text-rose-400 hover:bg-rose-500/10"
                              aria-label="حذف الفاتورة"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 5c. Social Verification (Taghreeda & TikBook) */}
      {subTab === 'social_verify' && (
        <div className="p-4 sm:p-6 rounded-xl bg-[#111827] border border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <BadgeCheck className="w-5 h-5 text-sky-400" />
                <span>توثيق حسابات تغريدة والتيك بوك (الشارة الزرقاء)</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                منح أو سحب شارة التوثيق الرسمية للحسابات المسجلة في منصات التواصل داخل الهاتف
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-[#0B0F19] p-1 rounded-xl border border-slate-800 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setSocialVerifyTab('taghreeda')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  socialVerifyTab === 'taghreeda'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Feather className="w-3.5 h-3.5" />
                <span>تغريدة ({taghreedaProfiles.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setSocialVerifyTab('tikbook')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  socialVerifyTab === 'tikbook'
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Clapperboard className="w-3.5 h-3.5" />
                <span>التيك بوك ({tikbookProfiles.length})</span>
              </button>
            </div>
          </div>

          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={socialVerifySearch}
              onChange={(e) => setSocialVerifySearch(e.target.value)}
              placeholder="ابحث بالاسم، @المعرف، أو الرقم الوطني..."
              className="w-full min-h-[42px] pr-9 pl-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
            />
          </div>

          {(() => {
            const list =
              socialVerifyTab === 'taghreeda' ? taghreedaProfiles : tikbookProfiles;
            const q = socialVerifySearch.trim().toLowerCase();
            const filtered = list.filter((p) => {
              if (!q) return true;
              return (
                p.displayName.toLowerCase().includes(q) ||
                p.username.toLowerCase().includes(q) ||
                p.nationalId.toLowerCase().includes(q)
              );
            });

            if (filtered.length === 0) {
              return (
                <div className="p-8 rounded-xl bg-[#0B0F19] border border-slate-800 text-center text-xs text-slate-400">
                  لا توجد حسابات مطابقة في منصة{' '}
                  {socialVerifyTab === 'taghreeda' ? 'تغريدة' : 'التيك بوك'}.
                </div>
              );
            }

            return (
              <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl overflow-hidden">
                {filtered.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 bg-[#0B0F19] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarBadge
                        avatarUrl={p.avatarUrl}
                        name={p.displayName}
                        sizeClass="w-10 h-10"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-white truncate">
                            {p.displayName}
                          </span>
                          {p.verified && (
                            <BadgeCheck className="w-4 h-4 text-sky-400 shrink-0" />
                          )}
                          <span
                            dir="ltr"
                            className="text-xs font-mono-tabular text-slate-400"
                          >
                            @{p.username}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                          الرقم الوطني: #{p.nationalId}
                          {p.bio ? ` · ${p.bio}` : ''}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onAdminVerifySocialProfile(socialVerifyTab, p.id, !p.verified)
                      }
                      className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                        p.verified
                          ? 'bg-red-600/15 hover:bg-red-600/25 border border-red-500/35 text-red-300'
                          : 'bg-sky-600 hover:bg-sky-500 text-white'
                      }`}
                    >
                      <BadgeCheck className="w-4 h-4" />
                      <span>{p.verified ? 'إلغاء التوثيق' : 'توثيق الحساب'}</span>
                    </button>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}

      {/* Unified Entity Financial Accounts */}
      {subTab === 'entity_accounts' && (
        <AdminEntityAccountsManager
          entityAccounts={entityAccounts}
          entityTransactions={entityTransactions}
          gangs={gangs}
          citizens={citizens}
          onSaveEntityAccount={onSaveEntityAccount}
          onDeleteEntityAccount={onDeleteEntityAccount}
          onAdminAdjustEntityAccount={onAdminAdjustEntityAccount}
        />
      )}

      {/* Crypto & Investments Market Control */}
      {subTab === 'investments_admin' && (
        <AdminCryptoMarketManager
          cryptoAssets={cryptoAssets}
          cryptoSettings={cryptoSettings}
          cryptoNews={cryptoNews}
          cryptoHoldings={cryptoHoldings}
          cryptoTransactions={cryptoTransactions}
          onSetCryptoPrice={onAdminSetCryptoPrice}
          onTriggerCryptoWave={onAdminTriggerCryptoWave}
          onUpdateCryptoSettings={onAdminUpdateCryptoSettings}
          onCreateCryptoNews={onAdminCreateCryptoNews}
          onDeleteCryptoNews={onAdminDeleteCryptoNews}
        />
      )}

      {/* City Map & Landmarks Manager */}
      {subTab === 'city_map' && (
        <AdminCityMapManager
          cityName={settings.cityName}
          cityMapUrl={settings.cityMapUrl}
          mapPins={mapPins}
          actorName={actorName}
          onUpdateCityMapUrl={onUpdateCityMapUrl}
          onSaveMapPin={onSaveMapPin}
          onDeleteMapPin={onDeleteMapPin}
        />
      )}

      {/* Hacker Sites & IP Locations Manager */}
      {subTab === 'hacker_sites' && (
        <AdminHackerMapManager
          cityName={settings.cityName}
          cityMapUrl={settings.cityMapUrl}
          actorName={actorName}
          phonesHacked={settings.phonesHacked}
          onTogglePhonesHacked={onTogglePhonesHacked}
        />
      )}

      {/* Gangs & Interactive Turf Map */}
      {subTab === 'gangs_turf' && (
        <AdminGangsManager
          gangs={gangs}
          gangRanks={gangRanks}
          gangMembers={gangMembers}
          turfZones={turfZones}
          cityMapUrl={settings.cityMapUrl}
          mapPins={mapPins}
          citizens={citizens}
          actorName={actorName}
          onSaveGang={onSaveGang}
          onDeleteGang={onDeleteGang}
          onSaveGangRank={onSaveGangRank}
          onDeleteGangRank={onDeleteGangRank}
          onAddGangMember={onAddGangMember}
          onUpdateGangMemberRank={onUpdateGangMemberRank}
          onRemoveGangMember={onRemoveGangMember}
          onSaveTurfZone={onSaveTurfZone}
          onDeleteTurfZone={onDeleteTurfZone}
        />
      )}

      {/* Gang Supervisors */}
      {subTab === 'gang_supervisors' && (
        <AdminGangSupervisorsManager
          gangs={gangs}
          citizens={citizens}
          gangSupervisors={gangSupervisors}
          gangBroadcastLogs={gangBroadcastLogs}
          actorName={actorName}
          onSaveSupervisor={onSaveGangSupervisor}
          onDeleteSupervisor={onDeleteGangSupervisor}
        />
      )}

      {/* TikBook Live Moderation & Speech Logs */}
      {subTab === 'tikbook_live' && (() => {
        const activeStreams = [...tikbookLiveStreams]
          .filter((s) => s.status === 'live')
          .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
        const qSpeech = liveSpeechSearch.trim().toLowerCase();
        const filteredSpeechLogs = [...tikbookLiveSpeechLogs]
          .filter((log) => {
            if (!qSpeech) return true;
            return (
              log.broadcasterName.toLowerCase().includes(qSpeech) ||
              log.broadcasterNationalId.toLowerCase().includes(qSpeech) ||
              log.streamTitle.toLowerCase().includes(qSpeech) ||
              log.text.toLowerCase().includes(qSpeech)
            );
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        const sortedGiftLogs = [...tikbookLiveGiftRecords].sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        );
        const totalLiveGifts = sortedGiftLogs.reduce((s, r) => s + (r.amount ?? 0), 0);

        return (
          <div className="space-y-5">
            {/* 1. Active Live Streams */}
            <div className="rounded-xl bg-[#111827] border border-slate-800 overflow-hidden">
              <div className="px-4 sm:px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-rose-400" />
                  <h2 className="text-sm sm:text-base font-bold text-white">
                    البثوث المباشرة النشطة الآن ({activeStreams.length})
                  </h2>
                </div>
                <span className="text-xs font-mono-tabular text-amber-300 font-bold">
                  إجمالي هدايا البثوث: {formatCurrency(totalLiveGifts)}
                </span>
              </div>

              {activeStreams.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  لا توجد بثوث مباشرة نشطة حالياً في التيك بوك.
                </div>
              ) : (
                <div className="divide-y divide-slate-800/80">
                  {activeStreams.map((st) => (
                    <div
                      key={st.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600/20 border border-rose-500/35 text-rose-300 text-[10px] font-bold">
                            LIVE
                          </span>
                          <span className="text-sm font-bold text-white">{st.title}</span>
                          <span className="text-xs text-slate-400">
                            ({st.broadcasterName} — #{st.broadcasterNationalId})
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">
                          آخر فقاعة كلام:{' '}
                          <span className="text-amber-200">
                            {st.currentSpeech || 'لم يتحدث بعد'}
                          </span>
                        </p>
                        <p className="text-[11px] font-mono-tabular text-slate-400">
                          الإعجابات: {st.likesCount} · الهدايا: {st.giftsCount} (
                          {formatCurrency(st.totalGiftsValue)}) · بدأ: {formatDateTime(st.startedAt)}
                        </p>
                      </div>

                      <div className="shrink-0">
                        {confirmStopStreamId === st.id ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onAdminStopLiveStream(st.id);
                                setConfirmStopStreamId(null);
                              }}
                              className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-bold text-white"
                            >
                              تأكيد الإيقاف
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmStopStreamId(null)}
                              className="px-3 py-2 rounded-lg bg-slate-800 text-xs text-slate-300"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmStopStreamId(st.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600/20 hover:bg-red-600/35 border border-red-500/40 text-xs font-bold text-red-300"
                          >
                            <StopCircle className="w-4 h-4" />
                            <span>إيقاف البث فوراً</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Broadcaster Bans + Speech Logs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Ban Management */}
              <div className="rounded-xl bg-[#111827] border border-slate-800 p-4 sm:p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Ban className="w-4 h-4 text-red-400" />
                  <h3 className="text-sm font-bold text-white">
                    حظر وفك حظر البث المباشر ({tikbookLiveBans.length})
                  </h3>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const profile = tikbookProfiles.find((p) => p.id === banProfileId);
                    if (!profile) return;
                    onToggleTikbookLiveBan(
                      {
                        ownerId: profile.ownerId,
                        displayName: profile.displayName,
                        nationalId: profile.nationalId,
                        reason: banReasonInput.trim() || 'مخالفة ضوابط البث العام',
                      },
                      true
                    );
                    setBanProfileId('');
                  }}
                  className="space-y-2.5 p-3 rounded-xl bg-[#0B0F19] border border-slate-800"
                >
                  <select
                    required
                    value={banProfileId}
                    onChange={(e) => setBanProfileId(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-xs text-white"
                  >
                    <option value="">— اختر قناة تيك بوك لحظرها من البث —</option>
                    {tikbookProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.displayName} (@{p.username} — #{p.nationalId})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={banReasonInput}
                    onChange={(e) => setBanReasonInput(e.target.value)}
                    placeholder="سبب الحظر..."
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={!banProfileId}
                    className="w-full min-h-[38px] rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-45 text-xs font-bold text-white"
                  >
                    تفعيل الحظر من البث
                  </button>
                </form>

                <div className="divide-y divide-slate-800/80 max-h-64 overflow-y-auto">
                  {tikbookLiveBans.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      لا يوجد مذيعون محظورون من البث المباشر حالياً.
                    </p>
                  ) : (
                    tikbookLiveBans.map((ban) => (
                      <div
                        key={ban.id}
                        className="py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">
                            {ban.displayName}{' '}
                            <span className="font-mono-tabular text-slate-400">
                              (#{ban.nationalId})
                            </span>
                          </p>
                          <p className="text-[11px] text-red-300 truncate">{ban.reason}</p>
                          <p className="text-[10px] text-slate-500">
                            بواسطة {ban.bannedBy} · {formatDateTime(ban.createdAt)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleTikbookLiveBan(
                              {
                                ownerId: ban.ownerId,
                                displayName: ban.displayName,
                                nationalId: ban.nationalId,
                                reason: ban.reason,
                              },
                              false
                            )
                          }
                          className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-[11px] font-bold text-emerald-300 shrink-0"
                        >
                          فك الحظر
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Broadcaster Speech Logs */}
              <div className="rounded-xl bg-[#111827] border border-slate-800 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageSquareText className="w-4 h-4 text-sky-400" />
                    <h3 className="text-sm font-bold text-white">
                      سجل كلام المذيعين ({filteredSpeechLogs.length})
                    </h3>
                  </div>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={liveSpeechSearch}
                    onChange={(e) => setLiveSpeechSearch(e.target.value)}
                    placeholder="بحث في كلام المذيعين أو الاسم أو عنوان البث..."
                    className="w-full min-h-[38px] pr-9 pl-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-white"
                  />
                </div>
                <div className="divide-y divide-slate-800/80 max-h-80 overflow-y-auto">
                  {filteredSpeechLogs.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-500">
                      لا توجد سجلات كلام مطابقة.
                    </p>
                  ) : (
                    filteredSpeechLogs.map((log) => (
                      <div key={log.id} className="py-2.5 space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sky-300 truncate">
                            {log.broadcasterName} (#{log.broadcasterNationalId})
                          </span>
                          <span className="text-[10px] font-mono-tabular text-slate-500 shrink-0">
                            {formatDateTime(log.createdAt)}
                          </span>
                        </div>
                        <p className="text-slate-100 leading-relaxed break-words">{log.text}</p>
                        <p className="text-[10px] text-slate-500 truncate">البث: {log.streamTitle}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* 3. Gift Records Summary */}
            <div className="rounded-xl bg-[#111827] border border-slate-800 overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 flex items-center gap-2">
                <Gift className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white">
                  أحدث هدايا الدعم في البثوث ({sortedGiftLogs.length})
                </h3>
              </div>
              <div className="divide-y divide-slate-800/80 max-h-72 overflow-y-auto">
                {sortedGiftLogs.length === 0 ? (
                  <p className="p-6 text-center text-xs text-slate-500">
                    لم تُرسل أي هدايا في البثوث بعد.
                  </p>
                ) : (
                  sortedGiftLogs.slice(0, 40).map((rec) => (
                    <div
                      key={rec.id}
                      className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-white">{rec.supporterName}</span>
                        <span className="text-slate-400 mx-1.5">أرسل</span>
                        <span className="font-bold text-amber-300">
                          {rec.giftName} ({formatCurrency(rec.amount)})
                        </span>
                        <span className="text-slate-400 mx-1.5">إلى</span>
                        <span className="font-bold text-emerald-300">{rec.broadcasterName}</span>
                      </div>
                      <span className="text-[11px] font-mono-tabular text-slate-500 shrink-0">
                        {formatDateTime(rec.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* 5.5 Taxi Driver Applications & Authorizations */}
      {subTab === 'taxi_drivers' && (() => {
        const pendingCount = taxiDriverApplications.filter((a) => a.status === 'pending').length;
        const approvedCount = taxiDriverApplications.filter((a) => a.status === 'approved').length;
        const rejectedRevokedCount = taxiDriverApplications.filter(
          (a) => a.status === 'rejected' || a.status === 'revoked'
        ).length;

        const qTaxi = taxiSearch.trim().toLowerCase();
        const statusOrder: Record<TaxiDriverStatus, number> = {
          pending: 0,
          approved: 1,
          revoked: 2,
          rejected: 3,
        };

        const filteredApps = [...taxiDriverApplications]
          .filter((app) => {
            if (taxiFilter === 'pending' && app.status !== 'pending') return false;
            if (taxiFilter === 'approved' && app.status !== 'approved') return false;
            if (
              taxiFilter === 'rejected_revoked' &&
              app.status !== 'rejected' &&
              app.status !== 'revoked'
            ) {
              return false;
            }
            if (!qTaxi) return true;
            return (
              app.citizenName.toLowerCase().includes(qTaxi) ||
              app.citizenNationalId.toLowerCase().includes(qTaxi)
            );
          })
          .sort((a, b) => {
            const diff = statusOrder[a.status] - statusOrder[b.status];
            if (diff !== 0) return diff;
            return b.updatedAt.localeCompare(a.updatedAt);
          });

        const handleReviewTaxiApp = async (
          app: TaxiDriverApplication,
          nextStatus: TaxiDriverStatus
        ) => {
          if (!onReviewTaxiDriverApplication) return;
          setTaxiBusyId(app.id);
          setTaxiFeedback(null);
          const draftNote =
            taxiNotesDraft[app.id] !== undefined ? taxiNotesDraft[app.id] : app.adminNote ?? '';
          try {
            const err = await onReviewTaxiDriverApplication({
              appId: app.id,
              status: nextStatus,
              adminNote: draftNote.trim(),
            });
            if (err) {
              setTaxiFeedback({ type: 'error', text: err });
            } else {
              const statusMsg =
                nextStatus === 'approved'
                  ? `تم اعتماد ${app.citizenName} كسائق تاكسي رسمي.`
                  : nextStatus === 'rejected'
                    ? `تم رفض طلب ${app.citizenName}.`
                    : `تم سحب صلاحية السائق من ${app.citizenName}.`;
              setTaxiFeedback({ type: 'success', text: statusMsg });
            }
          } finally {
            setTaxiBusyId(null);
          }
        };

        const statusBadge = (status: TaxiDriverStatus) => {
          if (status === 'approved') {
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                <CheckCircle2 className="w-3 h-3" />
                <span>معتمد كسائق</span>
              </span>
            );
          }
          if (status === 'pending') {
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                <AlertCircle className="w-3 h-3" />
                <span>قيد المراجعة</span>
              </span>
            );
          }
          if (status === 'revoked') {
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                <Ban className="w-3 h-3" />
                <span>مسحوبة الصلاحية</span>
              </span>
            );
          }
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-500/15 text-red-300 border border-red-500/30">
              <XCircle className="w-3 h-3" />
              <span>مرفوض</span>
            </span>
          );
        };

        return (
          <div className="space-y-5">
            {/* Summary Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl bg-[#111827] border border-amber-500/25 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">طلبات قيد المراجعة</p>
                  <p className="text-2xl font-black text-amber-300 font-mono-tabular mt-1">
                    {pendingCount}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center text-amber-400">
                  <CarTaxiFront className="w-5 h-5" />
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#111827] border border-emerald-500/25 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">سائقون معتمدون حالياً</p>
                  <p className="text-2xl font-black text-emerald-300 font-mono-tabular mt-1">
                    {approvedCount}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                  <UserCheck className="w-5 h-5" />
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">مرفوض أو مسحوبة صلاحيته</p>
                  <p className="text-2xl font-black text-rose-300 font-mono-tabular mt-1">
                    {rejectedRevokedCount}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 flex items-center justify-center text-rose-400">
                  <Ban className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Filters & Search */}
            <div className="p-4 rounded-xl bg-[#111827] border border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CarTaxiFront className="w-5 h-5 text-amber-400" />
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-white">
                      إدارة طلبات وصلاحيات سائقي التاكسي
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      مراجعة طلبات الانضمام لتطبيق سائقي التاكسي، الموافقة، الرفض، أو سحب الصلاحية في أي وقت.
                    </p>
                  </div>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={taxiSearch}
                    onChange={(e) => setTaxiSearch(e.target.value)}
                    placeholder="بحث بالاسم أو الرقم الوطني..."
                    className="w-full min-h-[38px] pr-9 pl-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `الكل (${taxiDriverApplications.length})` },
                    { id: 'pending', label: `قيد المراجعة (${pendingCount})` },
                    { id: 'approved', label: `سائقون معتمدون (${approvedCount})` },
                    { id: 'rejected_revoked', label: `مرفوض / مسحوب (${rejectedRevokedCount})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTaxiFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      taxiFilter === f.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-[#0B0F19] text-slate-300 border border-slate-800 hover:bg-slate-800/70'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {taxiFeedback && (
                <div
                  className={`px-3.5 py-2.5 rounded-lg text-xs font-semibold border ${
                    taxiFeedback.type === 'success'
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : 'bg-red-500/15 border-red-500/30 text-red-300'
                  }`}
                >
                  {taxiFeedback.text}
                </div>
              )}
            </div>

            {/* Applications List */}
            <div className="space-y-3">
              {filteredApps.length === 0 ? (
                <div className="p-10 rounded-xl bg-[#111827] border border-slate-800 text-center space-y-2">
                  <CarTaxiFront className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-sm font-semibold text-slate-300">
                    لا توجد طلبات سائقي تاكسي مطابقة حالياً.
                  </p>
                  <p className="text-xs text-slate-500">
                    عند قيام أي مواطن بإرسال طلب من تطبيق "سائقي التاكسي" سيظهر هنا فوراً للمراجعة.
                  </p>
                </div>
              ) : (
                filteredApps.map((app) => {
                  const matchedCitizen = citizens.find((c) => c.id === app.citizenId);
                  const noteDraft =
                    taxiNotesDraft[app.id] !== undefined
                      ? taxiNotesDraft[app.id]
                      : app.adminNote ?? '';
                  const isBusy = taxiBusyId === app.id;

                  return (
                    <div
                      key={app.id}
                      className="p-4 rounded-xl bg-[#111827] border border-slate-800 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarBadge
                            avatarUrl={matchedCitizen?.avatarUrl}
                            name={app.citizenName}
                            sizeClass="w-11 h-11"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-white truncate">
                                {app.citizenName}
                              </span>
                              <span className="text-xs font-mono-tabular text-sky-300 bg-sky-500/10 border border-sky-500/20 px-2 py-0.5 rounded-md">
                                #{app.citizenNationalId}
                              </span>
                              {statusBadge(app.status)}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 mt-1">
                              <span>تاريخ التقديم: {formatDateTime(app.createdAt)}</span>
                              {app.reviewedAt && (
                                <span>
                                  آخر مراجعة: {formatDateTime(app.reviewedAt)}
                                  {app.reviewedBy ? ` (${app.reviewedBy})` : ''}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {matchedCitizen && (
                          <button
                            type="button"
                            onClick={() => onOpenCitizen(matchedCitizen.id)}
                            className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-700 hover:border-slate-500 text-xs font-semibold text-slate-200 shrink-0"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>ملف المواطن</span>
                          </button>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1 border-t border-slate-800/80">
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) =>
                            setTaxiNotesDraft((prev) => ({
                              ...prev,
                              [app.id]: e.target.value,
                            }))
                          }
                          placeholder="ملاحظة إدارية اختيارية (تظهر للسائق عند الرفض أو السحب)..."
                          className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-white"
                        />

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {app.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleReviewTaxiApp(app, 'approved')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-bold text-white"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>قبول واعتماد كسائق</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleReviewTaxiApp(app, 'rejected')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600/85 hover:bg-red-500 disabled:opacity-50 text-xs font-bold text-white"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>رفض الطلب</span>
                              </button>
                            </>
                          )}

                          {app.status === 'approved' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReviewTaxiApp(app, 'revoked')}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-xs font-bold text-white"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>سحب صلاحية السائق</span>
                            </button>
                          )}

                          {(app.status === 'rejected' || app.status === 'revoked') && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReviewTaxiApp(app, 'approved')}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-bold text-white"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>إعادة الاعتماد كسائق</span>
                            </button>
                          )}

                          {onDeleteTaxiDriverApplication && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onDeleteTaxiDriverApplication(app.id)}
                              title="حذف السجل"
                              className="inline-flex items-center justify-center p-2 rounded-lg border border-slate-700 hover:border-red-500/50 text-slate-400 hover:text-red-400 disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })()}

      {/* 6. Operation Logs */}
      {subTab === 'logs' && (
        <div className="rounded-xl bg-[#111827] border border-slate-800 overflow-hidden">
          <div className="px-4 sm:px-5 py-4 border-b border-slate-800">
            <h2 className="text-base font-bold text-white">سجل العمليات والرقابة ({logs.length})</h2>
          </div>
          <div className="divide-y divide-slate-800/80 max-h-[480px] overflow-y-auto">
            {[...logs]
              .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
              .map((log) => (
                <div
                  key={log.id}
                  className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="break-words">
                    <span className="font-bold text-white">{log.action}</span>
                    <span className="text-slate-400 mx-2">—</span>
                    <span className="text-slate-300">{log.details}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-slate-500 shrink-0">
                    <span>{log.actorName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{formatDateTime(log.timestamp)}</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Create / Edit Account Modal */}
      {showAccModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-[95vw] sm:w-full max-w-lg max-h-[88vh] flex flex-col rounded-xl bg-[#111827] border border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 bg-[#0B0F19] border-b border-slate-800 shrink-0">
              <h3 className="text-sm sm:text-base font-bold text-white truncate">
                {editingAcc ? 'تعديل حساب مستخدم' : 'إنشاء حساب شرطة أو قضاء أو صحة'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAccModal(false)}
                className="text-slate-400 hover:text-white min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-800 shrink-0"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveAccount}
              className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  المواطن المصرح له (الهوية الموحدة)
                </label>
                <select
                  required
                  value={accCitizenId}
                  onChange={(e) => syncAccountFromCitizen(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                >
                  <option value="">— اختر المواطن —</option>
                  {citizens.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCitizenFullName(c)} ({c.nationalId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3 rounded-lg bg-[#0B0F19] border border-slate-800 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div>
                    <p className="text-slate-400 mb-0.5">الاسم الكامل</p>
                    <p className="font-bold text-white truncate">{accFullName || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 mb-0.5">الرقم الوطني (الدخول)</p>
                    <p className="font-mono-tabular font-bold text-blue-300">{accUsername || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 mb-0.5">كلمة السر الموحدة</p>
                    <p className="font-mono-tabular font-bold text-emerald-300">{accPassword || '—'}</p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  يسجل الموظف دخوله إلى الهاتف وبوابة الوزارة بنفس الرقم الوطني وكلمة السر الشخصية. لتعديل كلمة السر استخدم ملف المواطن أو تبويب كلمات السر الموحدة.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    الجهة الرسمية
                  </label>
                  <select
                    value={accAgency}
                    onChange={(e) => {
                      const next = e.target.value as 'police' | 'justice' | 'health';
                      setAccAgency(next);
                      setAccRankId(
                        next === 'police'
                          ? sortedPoliceRanks[0]?.id ?? ''
                          : next === 'health'
                            ? sortedHealthRanks[0]?.id ?? ''
                            : sortedJudgeRanks[0]?.id ?? ''
                      );
                    }}
                    className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  >
                    <option value="police">وزارة الداخلية (الشرطة)</option>
                    <option value="justice">وزارة العدل (القضاء)</option>
                    <option value="health">وزارة الصحة (EMS)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    الرتبة
                  </label>
                  <select
                    value={accRankId}
                    onChange={(e) => setAccRankId(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                  >
                    {(accAgency === 'police'
                      ? sortedPoliceRanks
                      : accAgency === 'health'
                        ? sortedHealthRanks
                        : sortedJudgeRanks
                    ).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={accCanManageCitizens}
                  onChange={(e) => setAccCanManageCitizens(e.target.checked)}
                />
                <span>منح صلاحية إضافة وتعديل المواطنين في السجل المدني</span>
              </label>

              {accError && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                  {accError}
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAccModal(false)}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
                >
                  {editingAcc ? 'حفظ التعديلات' : 'إنشاء الحساب'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showResetConfirm}
        title="إعادة ضبط البيانات التجريبية"
        message="سيؤدي هذا الإجراء إلى حذف كافة البيانات الحالية واسترجاع البيانات التجريبية الافتراضية. هل ترغب بالمتابعة؟"
        confirmLabel="نعم، إعادة الضبط"
        onConfirm={() => {
          onResetDemoData();
          setShowResetConfirm(false);
        }}
        onCancel={() => setShowResetConfirm(false)}
      />

      {/* Edit Citizen Bank Balance Modal */}
      {editBalCitizen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-xl bg-[#111827] border border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#0B0F19] border-b border-slate-800">
              <h3 className="text-sm font-bold text-white">
                تعديل رصيد: {getCitizenFullName(editBalCitizen)}
              </h3>
              <button
                type="button"
                onClick={() => setEditBalCitizen(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const num = Number(editBalValue);
                if (Number.isNaN(num) || num < 0) return;
                onAdminAdjustBalance(editBalCitizen.id, num, editBalReason);
                setEditBalCitizen(null);
              }}
              className="p-5 space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  الرصيد الجديد ($)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editBalValue}
                  onChange={(e) => setEditBalValue(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm font-mono-tabular text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">السبب</label>
                <input
                  type="text"
                  value={editBalReason}
                  onChange={(e) => setEditBalReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditBalCitizen(null)}
                  className="px-4 py-2 rounded-lg border border-slate-700 text-xs text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                >
                  حفظ الرصيد
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Citizen Unified Password Modal */}
      {resetPassCitizen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-xl bg-[#111827] border border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#0B0F19] border-b border-slate-800">
              <h3 className="text-sm font-bold text-white">
                تعيين كلمة السر الموحدة: {getCitizenFullName(resetPassCitizen)}
              </h3>
              <button
                type="button"
                onClick={() => setResetPassCitizen(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!resetPassVal.trim()) return;
                onResetCitizenPhonePassword(resetPassCitizen.id, resetPassVal.trim());
                setResetPassCitizen(null);
              }}
              className="p-5 space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  كلمة السر الموحدة للهاتف و MDT (الرقم الوطني: {resetPassCitizen.nationalId})
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={resetPassVal}
                    onChange={(e) => setResetPassVal(e.target.value)}
                    placeholder="أدخل كلمة سر من 4 أحرف على الأقل..."
                    dir="ltr"
                    className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm font-mono-tabular text-white text-right"
                  />
                  <button
                    type="button"
                    onClick={() => setResetPassVal(generateCitizenPassword())}
                    className="inline-flex items-center gap-1 px-3 py-2.5 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-700 text-xs font-semibold text-slate-200 shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>توليد</span>
                  </button>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetPassCitizen(null)}
                  className="px-4 py-2 rounded-lg border border-slate-700 text-xs text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
                >
                  تحديث كلمة السر
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Citizen 4-Digit Phone Lock PIN Modal (Tech Support) */}
      {resetPinCitizen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-xl bg-[#111827] border border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#0B0F19] border-b border-slate-800">
              <h3 className="text-sm font-bold text-white">
                تعديل رمز قفل الهاتف (PIN): {getCitizenFullName(resetPinCitizen)}
              </h3>
              <button
                type="button"
                onClick={() => setResetPinCitizen(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setResetPinErr(null);
                const clean = resetPinVal.trim();
                if (!/^\d{4}$/.test(clean)) {
                  setResetPinErr('يجب أن يتكون رمز قفل الهاتف من 4 أرقام بالضبط.');
                  return;
                }
                const err = onAdminUpdateCitizenPin(resetPinCitizen.id, clean);
                if (err) {
                  setResetPinErr(err);
                  return;
                }
                setResetPinCitizen(null);
              }}
              className="p-5 space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  الرمز السري الجديد لشاشة القفل (4 أرقام — المواطن #{resetPinCitizen.nationalId})
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    maxLength={4}
                    inputMode="numeric"
                    value={resetPinVal}
                    onChange={(e) => setResetPinVal(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="مثال: 1234"
                    dir="ltr"
                    className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm font-mono-tabular text-white text-center tracking-[0.4em]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setResetPinVal(String(Math.floor(1000 + Math.random() * 9000)))
                    }
                    className="inline-flex items-center gap-1 px-3 py-2.5 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-700 text-xs font-semibold text-slate-200 shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>توليد</span>
                  </button>
                </div>
              </div>
              {resetPinErr && (
                <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                  {resetPinErr}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetPinCitizen(null)}
                  className="px-4 py-2 rounded-lg border border-slate-700 text-xs text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white"
                >
                  حفظ رمز PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ImageCropperModal
        file={cropLogoFile}
        title="ضبط وقص شعار المدينة الرسمي"
        shape="square"
        preserveTransparency={true}
        maxDataUrlLength={85000}
        onCancel={() => setCropLogoFile(null)}
        onConfirm={(croppedUrl) => {
          setCropLogoFile(null);
          setCityLogoUrl(croppedUrl);
          onUpdateSettings({ cityLogoUrl: croppedUrl });
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteJobTarget)}
        title="تأكيد حذف الوظيفة"
        message={(() => {
          if (!deleteJobTarget) return '';
          const affected = citizens.filter(
            (c) =>
              c.jobId === deleteJobTarget.id ||
              (!c.jobId && c.jobTitle?.trim() === deleteJobTarget.name)
          ).length;
          return `هل أنت متأكد من حذف وظيفة "${deleteJobTarget.name}" من قائمة الوظائف المعتمدة؟ (${affected} مواطن يحمل هذه الوظيفة حالياً، وسيحتفظ المواطنون السابقون بالمسمى المحفوظ في ملفاتهم دون أي تأثر لحساباتهم.)`;
        })()}
        confirmLabel="نعم، حذف الوظيفة"
        onConfirm={() => {
          if (deleteJobTarget) {
            onDeleteJob(deleteJobTarget.id);
          }
          setDeleteJobTarget(null);
        }}
        onCancel={() => setDeleteJobTarget(null)}
      />
    </div>
  );
};
