export type AgencyType = 'police' | 'justice' | 'health' | 'admin';

export type Province = string;

export const DEFAULT_PROVINCES: string[] = ['لوس سانتوس', 'ساندي شورز', 'بوليتو'];

export const MAX_PROVINCES = 5;

export const DEFAULT_JOB_TITLE = 'مواطن / بدون وظيفة';

export type JobEntityType = 'job' | 'sector' | 'gang' | 'other';

export type JobCardIcon =
  | 'briefcase'
  | 'shield'
  | 'heart'
  | 'gavel'
  | 'wrench'
  | 'utensils'
  | 'building'
  | 'skull'
  | 'tv'
  | 'car'
  | 'store'
  | 'sparkles';

export type JobCardColor =
  | 'indigo'
  | 'emerald'
  | 'rose'
  | 'amber'
  | 'sky'
  | 'purple'
  | 'orange'
  | 'slate';

export interface JobDefinition {
  id: string;
  name: string;
  entityType?: JobEntityType;
  sector?: string;
  entityIcon?: JobCardIcon;
  cardColor?: JobCardColor;
  description?: string;
  requirements?: string;
  isOpen?: boolean;
  discordChannelUrl?: string;
  discordChannelId?: string;
  discordGuildId?: string;
  discordWebhookUrl?: string;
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
  | 'ios-titanium'
  | 'city-night'
  | 'supercar-night'
  | 'alpine-dusk'
  | 'ocean-horizon'
  | 'desert-stars'
  | 'coastal-highway'
  | 'misty-forest'
  | 'milky-way-lake'
  | 'rainy-avenue'
  | 'black-sand-beach'
  | 'mountain-pass';

export type PhoneTimeFormat = '12h' | '24h';

export type InstallableAppId =
  | 'taghreeda'
  | 'tikbook'
  | 'mdt'
  | 'gang_tablet'
  | 'investments'
  | 'market'
  | 'bills'
  | 'jobs_center'
  | 'rides'
  | 'taxi_driver'
  | 'notes';

export type PhoneThemeMode = 'dark' | 'light';

export type PhoneLanguage = 'ar' | 'en';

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
  phonePin?: string; // 4-digit iOS lock PIN
  phoneTheme?: PhoneThemeMode;
  phoneLanguage?: PhoneLanguage;
  phoneSetupCompleted?: boolean;
  soundNotificationsEnabled?: boolean;
  isJailed?: boolean;
  jailReason?: string;
  jailDurationMinutes?: number;
  jailedAt?: string;
  jailEndsAt?: string;
  jailedBy?: string;
  jailedByAgency?: 'justice' | 'admin' | '';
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
  replyToId?: string;
  replyToSenderName?: string;
  replyToText?: string;
  isEdited?: boolean;
  editedAt?: string;
  reactions?: Record<string, string>;
  isDeleted?: boolean;
  deletedAt?: string;
  deletedBy?: string;
  readAt?: string;
  readBy?: string;
  createdAt: string;
}

export interface ChatGroup {
  id: string;
  name: string;
  memberIds: string[];
  createdByCitizenId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatGroupMessage {
  id: string;
  groupId: string;
  senderId: string;
  senderName: string;
  senderNationalId: string;
  text: string;
  replyToId?: string;
  replyToSenderName?: string;
  replyToText?: string;
  isEdited?: boolean;
  editedAt?: string;
  reactions?: Record<string, string>;
  isDeleted?: boolean;
  deletedAt?: string;
  deletedBy?: string;
  createdAt: string;
}

export interface CitizenPresence {
  id: string;
  citizenId: string;
  isOnline: boolean;
  lastSeenAt: string;
  typingTargetId: string;
  typingTargetType: 'direct' | 'group' | '';
  typingUpdatedAt: string;
  updatedAt: string;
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

export interface SocialComment {
  id: string;
  targetId: string; // tweet.id or tikbookVideo.id
  authorProfileId: string;
  content: string;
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

export type TikbookLiveCharacterId =
  | 'citizen'
  | 'classic_prisoner'
  | 'masked'
  | 'security'
  | 'suit'
  | 'broadcaster'
  | 'fighter'
  | 'medic'
  | 'judge'
  | 'gang_boss'
  | 'pilot'
  | 'mechanic'
  | 'journalist';

export type TikbookLiveBackdropId =
  | 'studio'
  | 'courtroom'
  | 'city_night'
  | 'emergency'
  | 'facility'
  | 'vip_lounge'
  | 'rooftop'
  | 'police_hq'
  | 'arena';

export type TikbookLiveGiftId = 'rose' | 'diamond' | 'crown' | 'lion' | 'whale' | 'castle';

export interface TikbookLiveStream {
  id: string;
  broadcasterProfileId: string;
  broadcasterOwnerId: string;
  broadcasterOwnerType: 'citizen' | 'admin';
  broadcasterName: string;
  broadcasterUsername: string;
  broadcasterNationalId: string;
  title: string;
  characterId: TikbookLiveCharacterId;
  backdropId: TikbookLiveBackdropId;
  status: 'live' | 'ended';
  endedReason?: 'owner_ended' | 'admin_stopped' | 'pk_merged';
  pkRedirectStreamId?: string;
  currentSpeech: string;
  currentSpeechAt: string;
  likesCount: number;
  giftsCount: number;
  totalGiftsValue: number;
  startedAt: string;
  endedAt?: string;
  pkActive?: boolean;
  pkMatchId?: string;
  pkHostStreamId?: string;
  pkHostOwnerId?: string;
  pkHostName?: string;
  pkHostCharacterId?: TikbookLiveCharacterId;
  pkOpponentStreamId?: string;
  pkOpponentOwnerId?: string;
  pkOpponentName?: string;
  pkOpponentCharacterId?: TikbookLiveCharacterId;
  pkOpponentBackdropId?: TikbookLiveBackdropId;
  pkOpponentSpeech?: string;
  pkOpponentSpeechAt?: string;
  pkHostScore?: number;
  pkOpponentScore?: number;
  pkMultiplier?: 1 | 2 | 3 | 5;
  pkDurationSec?: number;
  pkStartedAt?: string;
  pkEndsAt?: string;
  pkWinner?: 'host' | 'opponent' | 'draw' | '';
  pkInviteStatus?: 'none' | 'sent' | 'received' | 'accepted' | '';
  pkInviteFromStreamId?: string;
  pkInviteFromOwnerId?: string;
  pkInviteFromName?: string;
  pkInviteFromCharacterId?: TikbookLiveCharacterId;
  pkInviteTargetStreamId?: string;
  pkInviteTargetOwnerId?: string;
  pkInviteTargetName?: string;
  pkInviteTargetCharacterId?: TikbookLiveCharacterId;
}

export interface TikbookLiveMessage {
  id: string;
  streamId: string;
  senderOwnerId: string;
  senderName: string;
  senderNationalId: string;
  kind: 'chat' | 'gift' | 'system';
  text: string;
  giftId?: TikbookLiveGiftId;
  giftName?: string;
  giftAmount?: number;
  createdAt: string;
}

export interface TikbookLiveSpeechLog {
  id: string;
  streamId: string;
  streamTitle: string;
  broadcasterOwnerId: string;
  broadcasterName: string;
  broadcasterNationalId: string;
  text: string;
  createdAt: string;
}

export interface TikbookLiveGiftRecord {
  id: string;
  streamId: string;
  streamTitle: string;
  supporterCitizenId: string;
  supporterName: string;
  supporterNationalId: string;
  broadcasterOwnerId: string;
  broadcasterName: string;
  broadcasterNationalId: string;
  giftId: TikbookLiveGiftId;
  giftName: string;
  amount: number;
  createdAt: string;
}

export interface TikbookLiveBan {
  id: string;
  ownerId: string;
  nationalId: string;
  displayName: string;
  reason: string;
  bannedBy: string;
  createdAt: string;
}

export interface TikbookLiveViewer {
  id: string;
  streamId: string;
  viewerOwnerId: string;
  viewerName: string;
  lastSeenAt: string;
}

// ==================== CITY MAP & LANDMARK PINS ====================

export type MapPinCategory =
  | 'bank'
  | 'casino'
  | 'jewelry'
  | 'betting'
  | 'hospital'
  | 'stadium'
  | 'airport'
  | 'beach'
  | 'mansion'
  | 'military'
  | 'gas_station'
  | 'residential'
  | 'parking'
  | 'police_station'
  | 'ev_charging'
  | 'courthouse';

export interface MapPin {
  id: string;
  name: string;
  description: string;
  category: MapPinCategory;
  x: number; // 0..100 percentage
  y: number; // 0..100 percentage
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== MINISTRY ANNOUNCEMENTS ====================

export interface MinistryAnnouncement {
  id: string;
  agency: 'police' | 'health' | 'justice';
  audience: 'internal' | 'public';
  title: string;
  content: string;
  isUrgent: boolean;
  senderName: string;
  senderRank: string;
  senderAgency: 'police' | 'health' | 'justice' | 'admin';
  createdAt: string;
}

export interface PhoneNotificationItem {
  id: string;
  appId: PhoneAppId;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  accent?: 'blue' | 'emerald' | 'rose' | 'amber' | 'purple';
  kind?: 'notif' | 'toast';
  toastType?: ToastMessage['type'];
  navigateOnClick?: boolean;
}

// ==================== GANG TABLET & DARKNET TYPES ====================

export interface Gang {
  id: string;
  name: string;
  color: string; // Hex color like '#16a34a'
  logoUrl: string;
  secretCode: string;
  createdAt: string;
}

export interface GangRankPermissions {
  manageMembersAndRanks: boolean;
  publishAnnouncements: boolean;
  sendEmergencyAlerts: boolean;
  postDarkWeb: boolean;
  viewFinance: boolean;
}

export interface GangRank {
  id: string;
  gangId: string;
  name: string;
  order: number; // 1 = highest rank
  permissions: GangRankPermissions;
  createdAt: string;
}

export interface GangMember {
  id: string;
  gangId: string;
  citizenId: string;
  nationalId: string;
  rankId: string;
  joinedAt: string;
}

export interface GangMessage {
  id: string;
  gangId: string;
  senderCitizenId: string;
  senderName: string;
  senderNationalId: string;
  senderAvatarUrl?: string;
  rankName: string;
  text: string;
  createdAt: string;
}

export type GangAnnouncementPriority = 'normal' | 'important' | 'urgent';

export interface GangAnnouncement {
  id: string;
  gangId: string;
  authorCitizenId: string;
  authorName: string;
  rankName: string;
  title: string;
  content: string;
  isUrgent: boolean;
  priority?: GangAnnouncementPriority;
  isSupervisorBroadcast?: boolean;
  authorNationalId?: string;
  broadcastBatchId?: string;
  createdAt: string;
}

export interface GangSupervisor {
  id: string;
  citizenId: string;
  nationalId: string;
  citizenName: string;
  assignedGangIds: string[];
  active: boolean;
  notes?: string;
  assignedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface GangBroadcastLog {
  id: string;
  supervisorId: string;
  supervisorCitizenId: string;
  supervisorNationalId: string;
  supervisorName: string;
  title?: string;
  content: string;
  priority: GangAnnouncementPriority;
  targetMode: 'all_assigned' | 'selected';
  targetGangIds: string[];
  targetGangNames: string[];
  createdAt: string;
}

export type TurfShapeType = 'circle' | 'rect' | 'polygon';

export interface TurfPoint {
  x: number; // Percentage 0..100 across map width
  y: number; // Percentage 0..100 across map height
}

export interface TurfZone {
  id: string;
  gangId: string;
  name: string;
  notes: string;
  shapeType: TurfShapeType;
  points: TurfPoint[]; // [center] for circle, [p1, p2] for rect, [p1..pn] for polygon
  radius?: number; // Percentage 0..100 (relative to map width) for circle
  createdBy: string;
  createdAt: string;
}

export type DarkWebCategory = 'تهديد' | 'صفقة' | 'رسالة';
export type DarkWebIdentityMode = 'gang' | 'anonymous';

export interface DarkWebPost {
  id: string;
  gangId: string;
  authorCitizenId: string;
  authorGangName: string;
  authorGangColor: string;
  authorGangLogoUrl?: string;
  identityMode: DarkWebIdentityMode;
  category: DarkWebCategory;
  content: string;
  createdAt: string;
}

export interface DarkWebComment {
  id: string;
  postId: string;
  gangId: string;
  authorCitizenId: string;
  authorGangName: string;
  authorGangColor: string;
  identityMode: DarkWebIdentityMode;
  content: string;
  createdAt: string;
}

export interface DarkWebReaction {
  id: string;
  postId: string;
  userId: string; // citizenId or admin accountId
  emoji: string;
  createdAt: string;
}

// ==================== ENTITY & GANG FINANCIAL ACCOUNTS ====================

export type EntityAccountType = 'ministry' | 'gang';
export type EntityLinkedAgency = 'police' | 'justice' | 'health' | 'custom';

export interface EntityAccountManager {
  citizenId: string;
  nationalId: string;
  canDeposit: boolean;
  canWithdraw: boolean;
}

export interface EntityAccount {
  id: string;
  name: string;
  accountNumber: string;
  type: EntityAccountType;
  linkedAgency?: EntityLinkedAgency;
  linkedGangId?: string;
  balance: number;
  managers: EntityAccountManager[];
  createdAt: string;
}

export type EntityTransactionDirection = 'deposit' | 'withdraw' | 'admin_adjust';

export interface EntityTransaction {
  id: string;
  accountId: string;
  accountName: string;
  direction: EntityTransactionDirection;
  amount: number;
  actorCitizenId: string;
  actorName: string;
  actorNationalId: string;
  reason: string;
  createdAt: string;
}

export interface SystemSettings {
  cityName: string;
  cityLogoUrl?: string;
  cityMapUrl?: string;
  commandPin: string;
  healthCommandPin?: string;
  googleSheetsCsvUrl: string;
  citizenCreateAgencies?: ('police' | 'justice' | 'health')[];
  adminAvatarUrl?: string;
  adminWallpaperId?: PhoneWallpaperId;
  adminPhonePin?: string;
  adminPhoneTheme?: PhoneThemeMode;
  adminPhoneLanguage?: PhoneLanguage;
  adminSoundNotificationsEnabled?: boolean;
  jobsInitialized?: boolean;
  phonesHacked?: boolean;
  phonesHackedAt?: string;
  phonesHackedBy?: string;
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
  chatGroups: ChatGroup[];
  chatGroupMessages: ChatGroupMessage[];
  chatPresence: CitizenPresence[];
  emergencyReports: EmergencyReport[];
  healthReports: HealthReport[];
  taghreedaProfiles: SocialProfile[];
  tweets: Tweet[];
  tweetLikes: SocialLike[];
  tweetComments: SocialComment[];
  taghreedaFollows: SocialFollow[];
  tikbookProfiles: SocialProfile[];
  tikbookVideos: TikbookVideo[];
  tikbookLikes: SocialLike[];
  tikbookComments: SocialComment[];
  tikbookCommentLikes: SocialLike[];
  tikbookFollows: SocialFollow[];
  tikbookLiveStreams: TikbookLiveStream[];
  tikbookLiveMessages: TikbookLiveMessage[];
  tikbookLiveSpeechLogs: TikbookLiveSpeechLog[];
  tikbookLiveGiftRecords: TikbookLiveGiftRecord[];
  tikbookLiveBans: TikbookLiveBan[];
  tikbookLiveViewers: TikbookLiveViewer[];
  mapPins: MapPin[];
  ministryAnnouncements: MinistryAnnouncement[];
  gangs: Gang[];
  gangRanks: GangRank[];
  gangMembers: GangMember[];
  gangMessages: GangMessage[];
  gangAnnouncements: GangAnnouncement[];
  gangSupervisors: GangSupervisor[];
  gangBroadcastLogs: GangBroadcastLog[];
  turfZones: TurfZone[];
  darkWebPosts: DarkWebPost[];
  darkWebComments: DarkWebComment[];
  darkWebReactions: DarkWebReaction[];
  entityAccounts: EntityAccount[];
  entityTransactions: EntityTransaction[];
  cryptoAssets: CryptoAsset[];
  cryptoSettings: CryptoMarketSettings;
  cryptoHoldings: CryptoHolding[];
  cryptoNews: CryptoNewsItem[];
  cryptoTransactions: CryptoTransaction[];
  marketListings: MarketListing[];
  cityBills: CityBill[];
  jobApplications: JobApplication[];
  rideRequests: RideRequest[];
  taxiDriverApplications: TaxiDriverApplication[];
  citizenNotes: CitizenNote[];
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

export type CryptoMarketStatus = 'bullish' | 'volatile' | 'crash_risk';

export type CryptoNewsImpact = 'bullish' | 'bearish' | 'crash' | 'neutral';

export interface CryptoAsset {
  id: string;
  symbol: string;
  nameAr: string;
  nameEn: string;
  accentColor: string;
  currentPrice: number;
  previousPrice: number;
  changePercent: number;
  marketStatus: CryptoMarketStatus;
  rallyStreak: number;
  priceHistory: number[];
  updatedAt: string;
}

export interface CryptoMarketSettings {
  id: string;
  buySpreadPercent: number;
  sellSpreadPercent: number;
  buyFeePercent: number;
  sellTaxPercent: number;
  cooldownMinutes: number;
  maxInvestmentPerCoin: number;
  tradingEnabled: boolean;
  updatedAt: string;
}

export interface CryptoHolding {
  id: string;
  citizenId: string;
  assetId: string;
  quantity: number;
  avgBuyPrice: number;
  totalInvestedAmount: number;
  totalCostWithFees: number;
  lastBuyAt: string;
  cooldownUntil: string;
  updatedAt: string;
}

export interface CryptoNewsItem {
  id: string;
  title: string;
  body: string;
  impact: CryptoNewsImpact;
  targetAssetId: string;
  authorName: string;
  createdAt: string;
}

export interface CryptoTransaction {
  id: string;
  citizenId: string;
  citizenName: string;
  citizenNationalId: string;
  assetId: string;
  assetSymbol: string;
  side: 'buy' | 'sell';
  quantity: number;
  marketPrice: number;
  executedUnitPrice: number;
  grossAmount: number;
  feeOrTaxAmount: number;
  netBankAmount: number;
  createdAt: string;
}

// ==================== 4 NEW APPLICATIONS TYPES ====================

export type MarketCategory = 'vehicle' | 'property' | 'rare';

export type MarketSaleType = 'fixed' | 'auction';

export type MarketListingStatus = 'active' | 'sold' | 'ended' | 'cancelled';

export interface MarketBidEntry {
  bidderId: string;
  bidderName: string;
  bidderNationalId: string;
  amount: number;
  createdAt: string;
}

export interface MarketListing {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerNationalId: string;
  category: MarketCategory;
  saleType: MarketSaleType;
  title: string;
  description: string;
  imageUrl?: string;
  price: number;
  minBidIncrement: number;
  currentBid: number;
  highestBidderId?: string;
  highestBidderName?: string;
  highestBidderNationalId?: string;
  bids: MarketBidEntry[];
  endsAt?: string;
  status: MarketListingStatus;
  buyerId?: string;
  buyerName?: string;
  buyerNationalId?: string;
  createdAt: string;
  updatedAt: string;
}

export type CityBillCategory = 'traffic' | 'workshop' | 'hospital' | 'gov' | 'other';

export type CityBillStatus = 'unpaid' | 'paid';

export interface CityBill {
  id: string;
  citizenId: string;
  citizenName: string;
  citizenNationalId: string;
  issuerCitizenId?: string;
  issuerName: string;
  issuerAgency: AgencyType | 'workshop' | 'city';
  category: CityBillCategory;
  reason: string;
  amount: number;
  status: CityBillStatus;
  paidAt?: string;
  createdAt: string;
}

export type JobApplicationStatus = 'pending' | 'reviewed' | 'accepted' | 'rejected';

export interface JobApplication {
  id: string;
  jobId: string;
  jobName: string;
  citizenId: string;
  citizenName: string;
  citizenNationalId: string;
  experience: string;
  discordTag?: string;
  status: JobApplicationStatus;
  sentViaWebhook: boolean;
  adminNote?: string;
  createdAt: string;
  reviewedAt?: string;
}

export type RideStatus =
  | 'pending'
  | 'accepted'
  | 'en_route'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type RideNegotiationStatus =
  | 'none'
  | 'driver_counter'
  | 'passenger_counter'
  | 'agreed'
  | 'rejected';

export interface RideChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: 'passenger' | 'driver';
  text: string;
  kind?: 'text' | 'offer' | 'system';
  offerPrice?: number;
  createdAt: string;
}

export interface RideRequest {
  id: string;
  passengerId: string;
  passengerName: string;
  passengerNationalId: string;
  pickupLocation: string;
  destination: string;
  notes?: string;
  suggestedPrice: number;
  initialPrice?: number;
  counterPrice?: number;
  negotiationStatus?: RideNegotiationStatus;
  negotiatingDriverId?: string;
  negotiatingDriverName?: string;
  negotiatingDriverNationalId?: string;
  chatMessages?: RideChatMessage[];
  expiresAt?: string;
  cancelReason?: 'expired' | 'user';
  status: RideStatus;
  driverId?: string;
  driverName?: string;
  driverNationalId?: string;
  paidAmount?: number;
  createdAt: string;
  updatedAt: string;
}

export type TaxiDriverStatus = 'pending' | 'approved' | 'rejected' | 'revoked';

export interface TaxiDriverApplication {
  id: string;
  citizenId: string;
  citizenName: string;
  citizenNationalId: string;
  status: TaxiDriverStatus;
  adminNote?: string;
  reviewedBy?: string;
  createdAt: string;
  updatedAt: string;
  reviewedAt?: string;
}

export type CitizenNoteColorTag = 'amber' | 'sky' | 'emerald' | 'rose' | 'violet' | 'slate';

export interface CitizenNoteChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface CitizenNote {
  id: string;
  ownerId: string;
  ownerType: 'citizen' | 'admin';
  title: string;
  content: string;
  checklist: CitizenNoteChecklistItem[];
  isPinned: boolean;
  colorTag: CitizenNoteColorTag;
  createdAt: string;
  updatedAt: string;
}

export type DarkChatMessageKind = 'user' | 'system';

export interface DarkChatRoom {
  id: string;
  code: string;
  createdByAlias: string;
  createdAt: string;
  lastActivityAt: string;
}

export interface DarkChatMessage {
  id: string;
  roomId: string;
  senderAlias: string;
  kind: DarkChatMessageKind;
  text: string;
  createdAt: string;
}

export type PhoneAppId =
  | 'home'
  | 'admin_app'
  | 'bank'
  | 'messages'
  | 'reports'
  | 'maps'
  | 'store'
  | 'identity'
  | 'ministry_bulletins'
  | 'taghreeda'
  | 'tikbook'
  | 'gang_tablet'
  | 'investments'
  | 'market'
  | 'bills'
  | 'jobs_center'
  | 'rides'
  | 'taxi_driver'
  | 'notes'
  | 'dark_chat'
  | 'settings';
