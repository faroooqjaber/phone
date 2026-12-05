export type AgencyType = 'police' | 'justice' | 'health' | 'admin';

export type Province = string;

export const DEFAULT_PROVINCES: string[] = ['لوس سانتوس', 'ساندي شورز', 'بوليتو'];

export const MAX_PROVINCES = 5;

export const DEFAULT_JOB_TITLE = 'مواطن / بدون وظيفة';

export interface JobDefinition {
  id: string;
  name: string;
  sector?: string;
  description?: string;
  order: number;
  createdAt: string;
}

export type CitizenStatus = 'سليم' | 'مطلوب للشرطة' | 'مطلوب للقضاء' | 'محكوم';

export type AssetType = 'سيارة / مركبة' | 'بيت / عقار';

export interface CitizenAsset {
  id: string;
  citizenId: string;
  type: AssetType;
  name: string;
  notes: string;
  addedBy: string;
  addedAt: string;
}

export type RecordType = 'citation' | 'verdict';

export type RecordStatus = 'غير مدفوعة' | 'مدفوعة' | 'سارية' | 'منتهية';

export type WarrantSeverity = 'منخفض' | 'متوسط' | 'عالي' | 'خطير جداً';

export type WarrantAgency = 'مطلوب للشرطة' | 'مطلوب للقضاء';

export type WarrantStatus = 'نشط' | 'تم القبض' | 'ملغى';

export type OfficerDutyStatus = 'Available' | 'Busy' | 'Off Duty' | 'Exception';

export type OfficerSpecialty = 'Airship' | 'Motel Cycle' | 'Speed Unit';

export const ALL_SPECIALTIES: OfficerSpecialty[] = ['Airship', 'Motel Cycle', 'Speed Unit'];

export type HealthSpecialty = 'Air Ambulance' | 'Field Trauma' | 'Surgery' | 'ICU';

export const ALL_HEALTH_SPECIALTIES: HealthSpecialty[] = [
  'Air Ambulance',
  'Field Trauma',
  'Surgery',
  'ICU',
];

export interface JudgePermissions {
  manageCitizens: boolean;
  manageVerdicts: boolean;
  manageWarrants: boolean;
  deleteRecords: boolean;
  viewFullRecords: boolean;
}

export interface PoliceRank {
  id: string;
  name: string;
  order: number; // 1 = highest rank
}

export interface HealthRank {
  id: string;
  name: string;
  order: number; // 1 = highest rank
}

export interface JudgeRank {
  id: string;
  name: string;
  order: number;
  permissions: JudgePermissions;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  description?: string;
}

export interface UserAccount {
  id: string;
  fullName: string;
  username: string;
  password: string;
  agency: AgencyType;
  rankId: string; // PoliceRank.id, JudgeRank.id, HealthRank.id, or 'admin-root'
  citizenId?: string;
  active: boolean;
  canManageCitizens?: boolean;
  createdAt: string;
}

export type PhoneWallpaperId =
  | 'obsidian-blue'
  | 'emerald-aurora'
  | 'royal-gold'
  | 'crimson-horizon'
  | 'cyber-violet';

export type InstallableAppId = 'taghreeda' | 'tikbook' | 'mdt';

export interface Citizen {
  id: string;
  firstName: string;
  secondName: string;
  age: number;
  province: Province;
  nationalId: string; // exactly 6 digits, unique, read-only
  generalStatus: CitizenStatus;
  createdAt: string;
  password?: string; // Smartphone login password
  balance?: number; // Bank account balance
  mdtInstalled?: boolean; // Whether MDT app was downloaded from Mobile Store
  avatarUrl?: string; // Phone profile photo URL, data URI, or preset:id
  wallpaperId?: PhoneWallpaperId;
  installedApps?: InstallableAppId[];
  jobId?: string;
  jobTitle?: string;
}

export interface PoliceOfficer {
  id: string;
  citizenId: string;
  status: OfficerDutyStatus;
  rankId: string;
  position: string;
  departmentId: string;
  unit: string; // unique code
  points: number;
  specialties: OfficerSpecialty[];
  warnings: {
    w1: boolean;
    w2: boolean;
    w3: boolean;
  };
  comments: string;
  hiredAt: string;
}

export interface HealthOfficer {
  id: string;
  citizenId: string;
  status: OfficerDutyStatus;
  rankId: string;
  position: string;
  departmentId: string;
  unit: string; // unique medical unit code
  points: number;
  specialties: string[];
  warnings: {
    w1: boolean;
    w2: boolean;
    w3: boolean;
  };
  comments: string;
  hiredAt: string;
}

export interface CriminalRecord {
  id: string;
  citizenId: string;
  charge: string;
  type: RecordType;
  fineAmount: number;
  jailMonths: number;
  status: RecordStatus;
  issuerName: string;
  issuerRank: string;
  issuerAgency: AgencyType;
  createdAt: string;
}

export interface Warrant {
  id: string;
  citizenId: string;
  reason: string;
  severity: WarrantSeverity;
  requestingAgency: WarrantAgency;
  status: WarrantStatus;
  issuerName: string;
  issuerRank: string;
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface OperationLog {
  id: string;
  action: string;
  details: string;
  actorName: string;
  actorAgency: AgencyType;
  timestamp: string;
}

export type BankTransactionType = 'transfer' | 'admin_deposit' | 'admin_deduct' | 'salary';

export interface BankTransaction {
  id: string;
  fromCitizenId: string;
  fromName: string;
  fromNationalId: string;
  toCitizenId: string;
  toName: string;
  toNationalId: string;
  amount: number;
  reason: string;
  type: BankTransactionType;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderNationalId: string;
  receiverId: string;
  receiverName: string;
  receiverNationalId: string;
  text: string;
  isDeleted?: boolean;
  deletedAt?: string;
  deletedBy?: string;
  createdAt: string;
}

export type EmergencyReportAgency = 'police' | 'health';

export type EmergencyReportStatus = 'قيد الانتظار' | 'تم الاستلام' | 'مغلق';

export interface EmergencyReport {
  id: string;
  agency: EmergencyReportAgency;
  title: string;
  details: string;
  location: string;
  reporterCitizenId: string;
  reporterName: string;
  reporterNationalId: string;
  status: EmergencyReportStatus;
  acceptedBy?: string;
  acceptedAt?: string;
  closedBy?: string;
  closedAt?: string;
  createdAt: string;
}

export interface HealthReport {
  id: string;
  citizenId: string;
  citizenNationalId: string;
  reportType: string;
  diagnosis: string;
  treatment: string;
  doctorName: string;
  doctorRank: string;
  notes?: string;
  createdAt: string;
}

export interface SocialProfile {
  id: string;
  ownerId: string;
  ownerType: 'citizen' | 'admin';
  nationalId: string;
  displayName: string;
  username: string;
  bio: string;
  avatarUrl: string;
  verified: boolean;
  createdAt: string;
}

export interface Tweet {
  id: string;
  authorId: string;
  content: string;
  imageUrl?: string;
  createdAt: string;
}

export interface SocialLike {
  id: string;
  targetId: string;
  userId: string;
  createdAt: string;
}

export interface SocialFollow {
  id: string;
  followerId: string;
  targetId: string;
  createdAt: string;
}

export interface TikbookVideo {
  id: string;
  authorId: string;
  caption: string;
  videoUrl: string;
  audioLabel?: string;
  createdAt: string;
}

export interface SystemSettings {
  cityName: string;
  cityLogoUrl?: string;
  commandPin: string;
  healthCommandPin?: string;
  googleSheetsCsvUrl: string;
  citizenCreateAgencies?: ('police' | 'justice' | 'health')[];
  adminAvatarUrl?: string;
  adminWallpaperId?: PhoneWallpaperId;
  jobsInitialized?: boolean;
}

export interface MDTDatabase {
  settings: SystemSettings;
  provinces: string[];
  jobs: JobDefinition[];
  policeRanks: PoliceRank[];
  healthRanks: HealthRank[];
  judgeRanks: JudgeRank[];
  departments: Department[];
  healthDepartments: Department[];
  accounts: UserAccount[];
  citizens: Citizen[];
  assets: CitizenAsset[];
  policeRoster: PoliceOfficer[];
  healthRoster: HealthOfficer[];
  records: CriminalRecord[];
  warrants: Warrant[];
  logs: OperationLog[];
  bankTransactions: BankTransaction[];
  messages: ChatMessage[];
  emergencyReports: EmergencyReport[];
  healthReports: HealthReport[];
  taghreedaProfiles: SocialProfile[];
  tweets: Tweet[];
  tweetLikes: SocialLike[];
  taghreedaFollows: SocialFollow[];
  tikbookProfiles: SocialProfile[];
  tikbookVideos: TikbookVideo[];
  tikbookLikes: SocialLike[];
  tikbookFollows: SocialFollow[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  text: string;
}

export interface CreatedCredentialsInfo {
  fullName: string;
  username: string;
  password: string;
  roleLabel: string;
}

export type PhoneSession =
  | { kind: 'citizen'; citizenId: string }
  | { kind: 'admin'; accountId: string }
  | null;

export type PhoneAppId =
  | 'home'
  | 'bank'
  | 'messages'
  | 'reports'
  | 'store'
  | 'identity'
  | 'taghreeda'
  | 'tikbook'
  | 'settings';
