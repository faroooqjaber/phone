import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot as firebaseOnSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
  type Query,
  type QuerySnapshot,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  isFirestoreOfflineError,
  isFirestoreQuotaError,
  OperationType,
} from '../firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  DEFAULT_HEALTH_COMMAND_PIN,
  EXCLUSIVE_ADMIN_PASSWORD,
  EXCLUSIVE_ADMIN_USERNAME,
  INITIAL_SEED_DATA,
} from '../data/seedData';
import { generateCitizenPassword } from '../utils/mdtHelpers';
import { decodeBase64ChunksToBlobUrl } from '../utils/phoneThemes';
import {
  COLLECTION_CACHE_TTL_MS,
  isDomainCacheFresh,
  markDomainFetched,
  normalizeTikbookStreamWithTtl,
} from './liveSyncOptimizer';
import {
  BankTransaction,
  ChatGroup,
  ChatGroupMessage,
  ChatMessage,
  Citizen,
  CitizenAsset,
  CitizenNote,
  CitizenNoteChecklistItem,
  CitizenNoteColorTag,
  CitizenPresence,
  CitizenStatus,
  CityBill,
  CriminalRecord,
  CryptoAsset,
  CryptoHolding,
  CryptoMarketSettings,
  CryptoNewsItem,
  CryptoTransaction,
  DarkWebComment,
  DarkWebPost,
  DarkWebReaction,
  DEFAULT_JOB_TITLE,
  DEFAULT_PROVINCES,
  Department,
  EmergencyReport,
  EntityAccount,
  EntityTransaction,
  Gang,
  GangAnnouncement,
  GangAnnouncementPriority,
  GangBroadcastLog,
  GangMember,
  GangMessage,
  GangRank,
  GangSupervisor,
  HealthOfficer,
  HealthRank,
  HealthReport,
  InstallableAppId,
  JobApplication,
  JobApplicationStatus,
  JobDefinition,
  JudgeRank,
  MapPin,
  MarketBidEntry,
  MarketListing,
  MarketListingStatus,
  MAX_PROVINCES,
  MDTDatabase,
  MinistryAnnouncement,
  OperationLog,
  PhoneLanguage,
  PhoneThemeMode,
  PhoneWallpaperId,
  PoliceOfficer,
  PoliceRank,
  RecordStatus,
  RideChatMessage,
  RideNegotiationStatus,
  RideRequest,
  RideStatus,
  SocialComment,
  SocialFollow,
  SocialLike,
  SocialProfile,
  SystemSettings,
  TaxiDriverApplication,
  TaxiDriverStatus,
  TikbookLiveBackdropId,
  TikbookLiveBan,
  TikbookLiveCharacterId,
  TikbookLiveGiftRecord,
  TikbookLiveMessage,
  TikbookLiveSpeechLog,
  TikbookLiveStream,
  TikbookLiveViewer,
  TikbookVideo,
  TurfZone,
  Tweet,
  UserAccount,
  Warrant,
  WarrantStatus,
} from '../types/mdt';

export interface ProvinceDoc {
  id: string;
  name: string;
  order: number;
}

export interface FirestoreSyncSnapshot {
  database: MDTDatabase;
  provinceDocs: ProvinceDoc[];
}

type BatchOp =
  | { type: 'set'; col: string; id: string; data: Record<string, unknown>; merge?: boolean }
  | { type: 'update'; col: string; id: string; data: Record<string, unknown> }
  | { type: 'delete'; col: string; id: string };

function isValidFirestoreDocId(val: unknown, maxLen = 140): val is string {
  return (
    typeof val === 'string' &&
    val.trim().length >= 1 &&
    val.trim().length <= maxLen &&
    !val.includes('/')
  );
}

const VALID_LIVE_CHARACTER_IDS = new Set<TikbookLiveCharacterId>([
  'citizen',
  'classic_prisoner',
  'masked',
  'security',
  'suit',
  'broadcaster',
  'fighter',
  'medic',
  'judge',
  'gang_boss',
  'pilot',
  'mechanic',
  'journalist',
]);

function normalizeLiveCharId(
  val: unknown,
  fallback: TikbookLiveCharacterId = 'broadcaster'
): TikbookLiveCharacterId {
  return typeof val === 'string' && VALID_LIVE_CHARACTER_IDS.has(val as TikbookLiveCharacterId)
    ? (val as TikbookLiveCharacterId)
    : fallback;
}

const VALID_LIVE_BACKDROP_IDS = new Set<TikbookLiveBackdropId>([
  'studio',
  'courtroom',
  'city_night',
  'emergency',
  'facility',
  'vip_lounge',
  'rooftop',
  'police_hq',
  'arena',
]);

function normalizeLiveBackdropId(
  val: unknown,
  fallback: TikbookLiveBackdropId = 'studio'
): TikbookLiveBackdropId {
  return typeof val === 'string' && VALID_LIVE_BACKDROP_IDS.has(val as TikbookLiveBackdropId)
    ? (val as TikbookLiveBackdropId)
    : fallback;
}

function isPermissionDeniedFirestoreError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  return (
    code === 'permission-denied' ||
    msg.includes('Missing or insufficient permissions') ||
    msg.includes('permission-denied')
  );
}

function logAndThrowPkFirestoreError(
  fnName: string,
  path: string,
  payload: unknown,
  error: unknown,
  userMessage: string
): never {
  console.error(`[${fnName}] Firestore write failed`, {
    functionName: fnName,
    path,
    payload,
    errorMessage: error instanceof Error ? error.message : String(error),
    error,
  });
  if (isPermissionDeniedFirestoreError(error)) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  const wrapped = new Error(userMessage) as Error & { code?: string; cause?: unknown };
  wrapped.cause = error;
  if (isFirestoreQuotaError(error)) {
    wrapped.code = 'resource-exhausted';
  } else if (isFirestoreOfflineError(error)) {
    wrapped.code = 'unavailable';
  }
  throw wrapped;
}

function stripUndefinedValue(val: unknown): unknown {
  if (val === undefined) return undefined;
  if (Array.isArray(val)) {
    return val
      .map((item) => stripUndefinedValue(item))
      .filter((item) => item !== undefined);
  }
  if (
    val !== null &&
    typeof val === 'object' &&
    Object.getPrototypeOf(val) === Object.prototype
  ) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        const cleaned = stripUndefinedValue(v);
        if (cleaned !== undefined) {
          out[k] = cleaned;
        }
      }
    }
    return out;
  }
  return val;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  return stripUndefinedValue(obj) as Record<string, unknown>;
}

function clampStr(val: string | undefined, maxLen: number): string {
  const s = (val ?? '').toString();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

const VALID_CITIZEN_AGENCIES = new Set(['police', 'justice', 'health']);
const VALID_INSTALLABLE_APPS = new Set<InstallableAppId>([
  'taghreeda',
  'tikbook',
  'mdt',
  'gang_tablet',
  'investments',
  'market',
  'bills',
  'jobs_center',
  'rides',
  'taxi_driver',
  'notes',
]);

function sanitizeCitizenCreateAgencies(
  agencies?: ('police' | 'justice' | 'health')[]
): ('police' | 'justice' | 'health')[] {
  if (!Array.isArray(agencies)) return [];
  const unique: ('police' | 'justice' | 'health')[] = [];
  for (const ag of agencies) {
    if (VALID_CITIZEN_AGENCIES.has(ag) && !unique.includes(ag)) {
      unique.push(ag);
    }
  }
  return unique.slice(0, 5);
}

function sanitizeInstalledApps(apps?: InstallableAppId[], mdtInstalled?: boolean): InstallableAppId[] {
  const result: InstallableAppId[] = [];
  if (Array.isArray(apps)) {
    for (const app of apps) {
      if (VALID_INSTALLABLE_APPS.has(app) && !result.includes(app)) {
        result.push(app);
      }
    }
  }
  if (mdtInstalled && !result.includes('mdt')) {
    result.push('mdt');
  }
  return result.slice(0, 15);
}

function sanitizeSettings(s: SystemSettings): Record<string, unknown> {
  const base: Record<string, unknown> = {
    cityName: clampStr(s.cityName || INITIAL_SEED_DATA.settings.cityName, 120),
    cityLogoUrl: clampStr(s.cityLogoUrl ?? '', 89000),
    commandPin: clampStr(s.commandPin || INITIAL_SEED_DATA.settings.commandPin, 32),
    healthCommandPin: clampStr(
      s.healthCommandPin || DEFAULT_HEALTH_COMMAND_PIN,
      32
    ),
    googleSheetsCsvUrl: clampStr(s.googleSheetsCsvUrl ?? '', 1000),
    citizenCreateAgencies: sanitizeCitizenCreateAgencies(s.citizenCreateAgencies),
  };
  if (s.adminAvatarUrl !== undefined) {
    base.adminAvatarUrl = clampStr(s.adminAvatarUrl, 64500);
  }
  if (s.adminWallpaperId !== undefined) {
    base.adminWallpaperId = clampStr(s.adminWallpaperId, 40);
  }
  if (s.jobsInitialized !== undefined) {
    base.jobsInitialized = Boolean(s.jobsInitialized);
  }
  if (s.cityMapUrl !== undefined) {
    base.cityMapUrl = clampStr(s.cityMapUrl, 449000);
  }
  if (s.adminPhonePin !== undefined) {
    base.adminPhonePin = clampStr(s.adminPhonePin, 10);
  }
  if (s.adminPhoneTheme === 'dark' || s.adminPhoneTheme === 'light') {
    base.adminPhoneTheme = s.adminPhoneTheme;
  }
  if (s.adminPhoneLanguage === 'ar' || s.adminPhoneLanguage === 'en') {
    base.adminPhoneLanguage = s.adminPhoneLanguage;
  }
  if (s.adminSoundNotificationsEnabled !== undefined) {
    base.adminSoundNotificationsEnabled = Boolean(s.adminSoundNotificationsEnabled);
  }
  if (s.phonesHacked !== undefined) {
    base.phonesHacked = Boolean(s.phonesHacked);
  }
  if (s.phonesHackedAt !== undefined) {
    base.phonesHackedAt = clampStr(s.phonesHackedAt, 64);
  }
  if (s.phonesHackedBy !== undefined) {
    base.phonesHackedBy = clampStr(s.phonesHackedBy, 120);
  }
  return base;
}

const VALID_JOB_ENTITY_TYPES = new Set(['job', 'sector', 'gang', 'other']);
const VALID_JOB_CARD_ICONS = new Set([
  'briefcase',
  'shield',
  'heart',
  'gavel',
  'wrench',
  'utensils',
  'building',
  'skull',
  'tv',
  'car',
  'store',
  'sparkles',
]);
const VALID_JOB_CARD_COLORS = new Set([
  'indigo',
  'emerald',
  'rose',
  'amber',
  'sky',
  'purple',
  'orange',
  'slate',
]);

function sanitizeJobDefinition(j: JobDefinition): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(j.id, 64),
    name: clampStr(j.name, 120),
    order: Math.max(0, Math.min(1000, Number(j.order) || 0)),
    createdAt: clampStr(j.createdAt, 64),
  };
  if (j.entityType && VALID_JOB_ENTITY_TYPES.has(j.entityType)) {
    base.entityType = j.entityType;
  }
  if (j.sector !== undefined && j.sector.trim()) {
    base.sector = clampStr(j.sector.trim(), 80);
  }
  if (j.entityIcon && VALID_JOB_CARD_ICONS.has(j.entityIcon)) {
    base.entityIcon = j.entityIcon;
  }
  if (j.cardColor && VALID_JOB_CARD_COLORS.has(j.cardColor)) {
    base.cardColor = j.cardColor;
  }
  if (j.description !== undefined && j.description.trim()) {
    base.description = clampStr(j.description.trim(), 300);
  }
  if (j.requirements !== undefined && j.requirements.trim()) {
    base.requirements = clampStr(j.requirements.trim(), 500);
  }
  if (j.isOpen !== undefined) {
    base.isOpen = Boolean(j.isOpen);
  }
  if (j.discordChannelUrl !== undefined && j.discordChannelUrl.trim()) {
    base.discordChannelUrl = clampStr(j.discordChannelUrl.trim(), 500);
  }
  if (j.discordChannelId !== undefined && j.discordChannelId.trim()) {
    base.discordChannelId = clampStr(j.discordChannelId.trim(), 64);
  }
  if (j.discordGuildId !== undefined && j.discordGuildId.trim()) {
    base.discordGuildId = clampStr(j.discordGuildId.trim(), 64);
  }
  if (j.discordWebhookUrl !== undefined && j.discordWebhookUrl.trim()) {
    base.discordWebhookUrl = clampStr(j.discordWebhookUrl.trim(), 400);
  }
  return base;
}

function sanitizeProvinceDoc(p: ProvinceDoc): Record<string, unknown> {
  return {
    id: clampStr(p.id, 64),
    name: clampStr(p.name, 80),
    order: Math.max(0, Math.min(1000, Number(p.order) || 0)),
  };
}

function sanitizePoliceRank(r: PoliceRank): Record<string, unknown> {
  return {
    id: clampStr(r.id, 64),
    name: clampStr(r.name, 120),
    order: Math.max(0, Math.min(1000, Number(r.order) || 0)),
  };
}

function sanitizeHealthRank(r: HealthRank): Record<string, unknown> {
  return {
    id: clampStr(r.id, 64),
    name: clampStr(r.name, 120),
    order: Math.max(0, Math.min(1000, Number(r.order) || 0)),
  };
}

function sanitizeJudgeRank(r: JudgeRank): Record<string, unknown> {
  return {
    id: clampStr(r.id, 64),
    name: clampStr(r.name, 120),
    order: Math.max(0, Math.min(1000, Number(r.order) || 0)),
    permissions: {
      manageCitizens: Boolean(r.permissions?.manageCitizens),
      manageVerdicts: Boolean(r.permissions?.manageVerdicts),
      manageWarrants: Boolean(r.permissions?.manageWarrants),
      deleteRecords: Boolean(r.permissions?.deleteRecords),
      viewFullRecords: Boolean(r.permissions?.viewFullRecords),
    },
  };
}

function sanitizeDepartment(d: Department): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(d.id, 64),
    code: clampStr(d.code, 24),
    name: clampStr(d.name, 120),
  };
  if (d.description !== undefined) {
    base.description = clampStr(d.description, 500);
  }
  return base;
}

function sanitizeAccount(a: UserAccount): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(a.id, 64),
    fullName: clampStr(a.fullName, 120),
    username: clampStr(a.username, 80),
    password: clampStr(a.password, 120),
    agency: a.agency,
    rankId: clampStr(a.rankId, 64),
    active: Boolean(a.active),
    canManageCitizens: Boolean(a.canManageCitizens),
    createdAt: clampStr(a.createdAt, 64),
  };
  if (a.citizenId) {
    base.citizenId = clampStr(a.citizenId, 64);
  }
  return base;
}

function sanitizeCitizen(c: Citizen): Record<string, unknown> {
  const installedApps = sanitizeInstalledApps(c.installedApps, c.mdtInstalled);
  const base: Record<string, unknown> = {
    id: clampStr(c.id, 64),
    firstName: clampStr(c.firstName, 80),
    secondName: clampStr(c.secondName, 80),
    age: Math.max(1, Math.min(150, Number(c.age) || 18)),
    province: clampStr(c.province, 80),
    nationalId: clampStr(c.nationalId, 6),
    generalStatus: c.generalStatus,
    password: clampStr(c.password?.trim() || generateCitizenPassword(), 120),
    balance: Math.max(0, Math.min(10000000000, Number(c.balance ?? 1000) || 0)),
    mdtInstalled: Boolean(c.mdtInstalled) || installedApps.includes('mdt'),
    installedApps,
    createdAt: clampStr(c.createdAt, 64),
  };
  if (c.avatarUrl !== undefined) {
    base.avatarUrl = clampStr(c.avatarUrl, 64500);
  }
  if (c.wallpaperId !== undefined) {
    base.wallpaperId = clampStr(c.wallpaperId, 40);
  }
  base.jobId = clampStr(c.jobId ?? '', 64);
  base.jobTitle = clampStr(c.jobTitle?.trim() || DEFAULT_JOB_TITLE, 120);
  if (c.phonePin !== undefined) {
    base.phonePin = clampStr(c.phonePin, 10);
  }
  if (c.phoneTheme === 'dark' || c.phoneTheme === 'light') {
    base.phoneTheme = c.phoneTheme;
  }
  if (c.phoneLanguage === 'ar' || c.phoneLanguage === 'en') {
    base.phoneLanguage = c.phoneLanguage;
  }
  if (c.phoneSetupCompleted !== undefined) {
    base.phoneSetupCompleted = Boolean(c.phoneSetupCompleted);
  }
  if (c.soundNotificationsEnabled !== undefined) {
    base.soundNotificationsEnabled = Boolean(c.soundNotificationsEnabled);
  }
  if (c.isJailed !== undefined) {
    base.isJailed = Boolean(c.isJailed);
  }
  if (c.jailReason !== undefined) {
    base.jailReason = clampStr(c.jailReason, 400);
  }
  if (c.jailDurationMinutes !== undefined) {
    base.jailDurationMinutes = Math.max(0, Math.min(525600, Math.round(Number(c.jailDurationMinutes) || 0)));
  }
  if (c.jailedAt !== undefined) {
    base.jailedAt = clampStr(c.jailedAt, 64);
  }
  if (c.jailEndsAt !== undefined) {
    base.jailEndsAt = clampStr(c.jailEndsAt, 64);
  }
  if (c.jailedBy !== undefined) {
    base.jailedBy = clampStr(c.jailedBy, 120);
  }
  if (c.jailedByAgency === 'justice' || c.jailedByAgency === 'admin' || c.jailedByAgency === '') {
    base.jailedByAgency = c.jailedByAgency;
  }
  return base;
}

function normalizeCitizenDoc(raw: Partial<Citizen>): Citizen {
  const installedApps = sanitizeInstalledApps(raw.installedApps, raw.mdtInstalled);
  return {
    id: raw.id ?? '',
    firstName: raw.firstName ?? '',
    secondName: raw.secondName ?? '',
    age: Number(raw.age ?? 24),
    province: raw.province ?? DEFAULT_PROVINCES[0],
    nationalId: raw.nationalId ?? '000000',
    generalStatus: raw.generalStatus ?? 'سليم',
    createdAt: raw.createdAt ?? new Date().toISOString(),
    password: raw.password ?? '',
    balance: typeof raw.balance === 'number' ? raw.balance : 1000,
    mdtInstalled: Boolean(raw.mdtInstalled) || installedApps.includes('mdt'),
    avatarUrl: raw.avatarUrl,
    wallpaperId: raw.wallpaperId,
    installedApps,
    jobId: raw.jobId ?? '',
    jobTitle: raw.jobTitle?.trim() || DEFAULT_JOB_TITLE,
    phonePin: raw.phonePin,
    phoneTheme: raw.phoneTheme,
    phoneLanguage: raw.phoneLanguage,
    phoneSetupCompleted: raw.phoneSetupCompleted,
    soundNotificationsEnabled: raw.soundNotificationsEnabled,
    isJailed: Boolean(raw.isJailed),
    jailReason: raw.jailReason ?? '',
    jailDurationMinutes: typeof raw.jailDurationMinutes === 'number' ? raw.jailDurationMinutes : 0,
    jailedAt: raw.jailedAt ?? '',
    jailEndsAt: raw.jailEndsAt ?? '',
    jailedBy: raw.jailedBy ?? '',
    jailedByAgency: raw.jailedByAgency ?? '',
  };
}

function sanitizeAsset(a: CitizenAsset): Record<string, unknown> {
  return {
    id: clampStr(a.id, 64),
    citizenId: clampStr(a.citizenId, 64),
    type: a.type,
    name: clampStr(a.name, 160),
    notes: clampStr(a.notes ?? '', 500),
    addedBy: clampStr(a.addedBy, 120),
    addedAt: clampStr(a.addedAt, 64),
  };
}

function sanitizeOfficer(o: PoliceOfficer): Record<string, unknown> {
  return {
    id: clampStr(o.id, 64),
    citizenId: clampStr(o.citizenId, 64),
    status: o.status,
    rankId: clampStr(o.rankId, 64),
    position: clampStr(o.position ?? '', 120),
    departmentId: clampStr(o.departmentId, 64),
    unit: clampStr(o.unit, 32),
    points: Math.max(-100000, Math.min(1000000, Number(o.points) || 0)),
    specialties: Array.isArray(o.specialties) ? o.specialties.slice(0, 10) : [],
    warnings: {
      w1: Boolean(o.warnings?.w1),
      w2: Boolean(o.warnings?.w2),
      w3: Boolean(o.warnings?.w3),
    },
    comments: clampStr(o.comments ?? '', 500),
    hiredAt: clampStr(o.hiredAt, 64),
  };
}

function sanitizeHealthOfficer(o: HealthOfficer): Record<string, unknown> {
  return {
    id: clampStr(o.id, 64),
    citizenId: clampStr(o.citizenId, 64),
    status: o.status,
    rankId: clampStr(o.rankId, 64),
    position: clampStr(o.position ?? '', 120),
    departmentId: clampStr(o.departmentId, 64),
    unit: clampStr(o.unit, 32),
    points: Math.max(-100000, Math.min(1000000, Number(o.points) || 0)),
    specialties: Array.isArray(o.specialties)
      ? o.specialties.slice(0, 10).map((s) => clampStr(s, 60)).filter(Boolean)
      : [],
    warnings: {
      w1: Boolean(o.warnings?.w1),
      w2: Boolean(o.warnings?.w2),
      w3: Boolean(o.warnings?.w3),
    },
    comments: clampStr(o.comments ?? '', 500),
    hiredAt: clampStr(o.hiredAt, 64),
  };
}

function sanitizeRecord(r: CriminalRecord): Record<string, unknown> {
  return {
    id: clampStr(r.id, 64),
    citizenId: clampStr(r.citizenId, 64),
    charge: clampStr(r.charge, 500),
    type: r.type,
    fineAmount: Math.max(0, Math.min(100000000, Number(r.fineAmount) || 0)),
    jailMonths: Math.max(0, Math.min(10000, Number(r.jailMonths) || 0)),
    status: r.status,
    issuerName: clampStr(r.issuerName, 120),
    issuerRank: clampStr(r.issuerRank, 120),
    issuerAgency: r.issuerAgency,
    createdAt: clampStr(r.createdAt, 64),
  };
}

function sanitizeWarrant(w: Warrant): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(w.id, 64),
    citizenId: clampStr(w.citizenId, 64),
    reason: clampStr(w.reason, 600),
    severity: w.severity,
    requestingAgency: w.requestingAgency,
    status: w.status,
    issuerName: clampStr(w.issuerName, 120),
    issuerRank: clampStr(w.issuerRank, 120),
    createdAt: clampStr(w.createdAt, 64),
  };
  if (w.resolvedAt) base.resolvedAt = clampStr(w.resolvedAt, 64);
  if (w.resolvedBy) base.resolvedBy = clampStr(w.resolvedBy, 120);
  return base;
}

function sanitizeLog(l: OperationLog): Record<string, unknown> {
  return {
    id: clampStr(l.id, 64),
    action: clampStr(l.action, 160),
    details: clampStr(l.details ?? '', 600),
    actorName: clampStr(l.actorName, 120),
    actorAgency: l.actorAgency,
    timestamp: clampStr(l.timestamp, 64),
  };
}

function sanitizeBankTx(tx: BankTransaction): Record<string, unknown> {
  return {
    id: clampStr(tx.id, 64),
    fromCitizenId: clampStr(tx.fromCitizenId, 64),
    fromName: clampStr(tx.fromName, 120),
    fromNationalId: clampStr(tx.fromNationalId, 24),
    toCitizenId: clampStr(tx.toCitizenId, 64),
    toName: clampStr(tx.toName, 120),
    toNationalId: clampStr(tx.toNationalId, 24),
    amount: Math.max(1, Math.min(1000000000, Number(tx.amount) || 1)),
    reason: clampStr(tx.reason ?? '', 300),
    type: tx.type,
    createdAt: clampStr(tx.createdAt, 64),
  };
}

function sanitizeMessageReactions(
  reactions?: Record<string, string>
): Record<string, string> | undefined {
  if (!reactions || typeof reactions !== 'object') return undefined;
  const clean: Record<string, string> = {};
  let count = 0;
  for (const [uid, emoji] of Object.entries(reactions)) {
    if (count >= 50) break;
    const cleanUid = clampStr(uid, 64).trim();
    const cleanEmoji = clampStr(emoji, 16).trim();
    if (cleanUid && cleanEmoji) {
      clean[cleanUid] = cleanEmoji;
      count += 1;
    }
  }
  return clean;
}

function sanitizeChatMessage(m: ChatMessage): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(m.id, 64),
    conversationId: clampStr(m.conversationId, 140),
    senderId: clampStr(m.senderId, 64),
    senderName: clampStr(m.senderName, 120),
    senderNationalId: clampStr(m.senderNationalId, 24),
    receiverId: clampStr(m.receiverId, 64),
    receiverName: clampStr(m.receiverName, 120),
    receiverNationalId: clampStr(m.receiverNationalId, 24),
    text: clampStr(m.text, 1000),
    createdAt: clampStr(m.createdAt, 64),
  };
  if (m.replyToId) base.replyToId = clampStr(m.replyToId, 64);
  if (m.replyToSenderName) base.replyToSenderName = clampStr(m.replyToSenderName, 120);
  if (m.replyToText) base.replyToText = clampStr(m.replyToText, 300);
  if (m.isEdited !== undefined) base.isEdited = Boolean(m.isEdited);
  if (m.editedAt !== undefined) base.editedAt = clampStr(m.editedAt, 64);
  const cleanReactions = sanitizeMessageReactions(m.reactions);
  if (cleanReactions !== undefined) base.reactions = cleanReactions;
  if (m.isDeleted !== undefined) base.isDeleted = Boolean(m.isDeleted);
  if (m.deletedAt !== undefined) base.deletedAt = clampStr(m.deletedAt, 64);
  if (m.deletedBy !== undefined) base.deletedBy = clampStr(m.deletedBy, 120);
  if (m.readAt !== undefined) base.readAt = clampStr(m.readAt, 64);
  if (m.readBy !== undefined) base.readBy = clampStr(m.readBy, 64);
  return base;
}

function sanitizeChatGroup(g: ChatGroup): Record<string, unknown> {
  const uniqueMembers: string[] = [];
  for (const id of Array.isArray(g.memberIds) ? g.memberIds : []) {
    const clean = clampStr(id, 64).trim();
    if (clean && !uniqueMembers.includes(clean)) {
      uniqueMembers.push(clean);
    }
    if (uniqueMembers.length >= 5) break;
  }
  return {
    id: clampStr(g.id, 64),
    name: clampStr((g.name ?? '').trim() || 'مجموعة', 80),
    memberIds: uniqueMembers,
    createdByCitizenId: clampStr(g.createdByCitizenId, 64),
    createdAt: clampStr(g.createdAt, 64),
    updatedAt: clampStr(g.updatedAt, 64),
  };
}

function sanitizeChatGroupMessage(m: ChatGroupMessage): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(m.id, 64),
    groupId: clampStr(m.groupId, 64),
    senderId: clampStr(m.senderId, 64),
    senderName: clampStr(m.senderName, 120),
    senderNationalId: clampStr(m.senderNationalId, 24),
    text: clampStr(m.text, 1000),
    createdAt: clampStr(m.createdAt, 64),
  };
  if (m.replyToId) base.replyToId = clampStr(m.replyToId, 64);
  if (m.replyToSenderName) base.replyToSenderName = clampStr(m.replyToSenderName, 120);
  if (m.replyToText) base.replyToText = clampStr(m.replyToText, 300);
  if (m.isEdited !== undefined) base.isEdited = Boolean(m.isEdited);
  if (m.editedAt !== undefined) base.editedAt = clampStr(m.editedAt, 64);
  const cleanReactions = sanitizeMessageReactions(m.reactions);
  if (cleanReactions !== undefined) base.reactions = cleanReactions;
  if (m.isDeleted !== undefined) base.isDeleted = Boolean(m.isDeleted);
  if (m.deletedAt !== undefined) base.deletedAt = clampStr(m.deletedAt, 64);
  if (m.deletedBy !== undefined) base.deletedBy = clampStr(m.deletedBy, 120);
  return base;
}

function sanitizeCitizenPresence(p: CitizenPresence): Record<string, unknown> {
  return {
    id: clampStr(p.id || p.citizenId, 64),
    citizenId: clampStr(p.citizenId, 64),
    isOnline: Boolean(p.isOnline),
    lastSeenAt: clampStr(p.lastSeenAt, 64),
    typingTargetId: clampStr(p.typingTargetId ?? '', 64),
    typingTargetType:
      p.typingTargetType === 'direct' || p.typingTargetType === 'group' ? p.typingTargetType : '',
    typingUpdatedAt: clampStr(p.typingUpdatedAt ?? '', 64),
    updatedAt: clampStr(p.updatedAt, 64),
  };
}

function sanitizeTikbookLiveStream(s: TikbookLiveStream): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(s.id, 64),
    broadcasterProfileId: clampStr(s.broadcasterProfileId, 64),
    broadcasterOwnerId: clampStr(s.broadcasterOwnerId, 64),
    broadcasterOwnerType: s.broadcasterOwnerType === 'admin' ? 'admin' : 'citizen',
    broadcasterName: clampStr((s.broadcasterName ?? '').trim() || 'مذيع', 120),
    broadcasterUsername: clampStr((s.broadcasterUsername ?? '').trim() || 'live_user', 32),
    broadcasterNationalId: clampStr(s.broadcasterNationalId || '000000', 24),
    title: clampStr(s.title.trim() || 'بث مباشر', 120),
    characterId: normalizeLiveCharId(s.characterId, 'broadcaster'),
    backdropId: normalizeLiveBackdropId(s.backdropId, 'studio'),
    status: s.status === 'ended' ? 'ended' : 'live',
    currentSpeech: clampStr(s.currentSpeech ?? '', 200),
    currentSpeechAt: clampStr(s.currentSpeechAt ?? '', 64),
    likesCount: Math.max(0, Math.min(100000000, Number(s.likesCount) || 0)),
    giftsCount: Math.max(0, Math.min(1000000, Number(s.giftsCount) || 0)),
    totalGiftsValue: Math.max(0, Math.min(10000000000, Number(s.totalGiftsValue) || 0)),
    startedAt: clampStr(s.startedAt, 64),
  };
  if (s.endedReason) base.endedReason = s.endedReason;
  if (s.endedAt) base.endedAt = clampStr(s.endedAt, 64);
  if (s.pkRedirectStreamId !== undefined) base.pkRedirectStreamId = clampStr(s.pkRedirectStreamId, 64);
  if (s.pkActive !== undefined) base.pkActive = Boolean(s.pkActive);
  if (s.pkMatchId !== undefined) base.pkMatchId = clampStr(s.pkMatchId, 64);
  if (s.pkHostStreamId !== undefined) base.pkHostStreamId = clampStr(s.pkHostStreamId, 64);
  if (s.pkHostOwnerId !== undefined) base.pkHostOwnerId = clampStr(s.pkHostOwnerId, 64);
  if (s.pkHostName !== undefined) base.pkHostName = clampStr(s.pkHostName, 80);
  if (s.pkHostCharacterId) base.pkHostCharacterId = s.pkHostCharacterId;
  if (s.pkOpponentStreamId !== undefined) base.pkOpponentStreamId = clampStr(s.pkOpponentStreamId, 64);
  if (s.pkOpponentOwnerId !== undefined) base.pkOpponentOwnerId = clampStr(s.pkOpponentOwnerId, 64);
  if (s.pkOpponentName !== undefined) base.pkOpponentName = clampStr(s.pkOpponentName, 80);
  if (s.pkOpponentCharacterId) base.pkOpponentCharacterId = s.pkOpponentCharacterId;
  if (s.pkOpponentBackdropId !== undefined) {
    base.pkOpponentBackdropId = s.pkOpponentBackdropId
      ? normalizeLiveBackdropId(s.pkOpponentBackdropId, 'arena')
      : '';
  }
  if (s.pkOpponentSpeech !== undefined) {
    base.pkOpponentSpeech = clampStr(s.pkOpponentSpeech, 200);
  }
  if (s.pkOpponentSpeechAt !== undefined) {
    base.pkOpponentSpeechAt = clampStr(s.pkOpponentSpeechAt, 64);
  }
  if (s.pkHostScore !== undefined) {
    base.pkHostScore = Math.max(0, Math.min(1000000000, Math.round(Number(s.pkHostScore) || 0)));
  }
  if (s.pkOpponentScore !== undefined) {
    base.pkOpponentScore = Math.max(
      0,
      Math.min(1000000000, Math.round(Number(s.pkOpponentScore) || 0))
    );
  }
  if (s.pkMultiplier === 1 || s.pkMultiplier === 2 || s.pkMultiplier === 3 || s.pkMultiplier === 5) {
    base.pkMultiplier = s.pkMultiplier;
  }
  if (s.pkDurationSec !== undefined) {
    base.pkDurationSec = Math.max(10, Math.min(3600, Math.round(Number(s.pkDurationSec) || 180)));
  }
  if (s.pkStartedAt !== undefined) base.pkStartedAt = clampStr(s.pkStartedAt, 64);
  if (s.pkEndsAt !== undefined) base.pkEndsAt = clampStr(s.pkEndsAt, 64);
  if (
    s.pkWinner === 'host' ||
    s.pkWinner === 'opponent' ||
    s.pkWinner === 'draw' ||
    s.pkWinner === ''
  ) {
    base.pkWinner = s.pkWinner;
  }
  if (
    s.pkInviteStatus === 'none' ||
    s.pkInviteStatus === 'sent' ||
    s.pkInviteStatus === 'received' ||
    s.pkInviteStatus === 'accepted' ||
    s.pkInviteStatus === ''
  ) {
    base.pkInviteStatus = s.pkInviteStatus;
  }
  if (s.pkInviteFromStreamId !== undefined) base.pkInviteFromStreamId = clampStr(s.pkInviteFromStreamId, 64);
  if (s.pkInviteFromOwnerId !== undefined) base.pkInviteFromOwnerId = clampStr(s.pkInviteFromOwnerId, 64);
  if (s.pkInviteFromName !== undefined) base.pkInviteFromName = clampStr(s.pkInviteFromName, 80);
  if (s.pkInviteFromCharacterId) base.pkInviteFromCharacterId = s.pkInviteFromCharacterId;
  if (s.pkInviteTargetStreamId !== undefined) base.pkInviteTargetStreamId = clampStr(s.pkInviteTargetStreamId, 64);
  if (s.pkInviteTargetOwnerId !== undefined) base.pkInviteTargetOwnerId = clampStr(s.pkInviteTargetOwnerId, 64);
  if (s.pkInviteTargetName !== undefined) base.pkInviteTargetName = clampStr(s.pkInviteTargetName, 80);
  if (s.pkInviteTargetCharacterId) base.pkInviteTargetCharacterId = s.pkInviteTargetCharacterId;
  return base;
}

function sanitizeTikbookLiveMessage(m: TikbookLiveMessage): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(m.id, 64),
    streamId: clampStr(m.streamId, 64),
    senderOwnerId: clampStr(m.senderOwnerId, 64),
    senderName: clampStr(m.senderName, 120),
    senderNationalId: clampStr(m.senderNationalId || '000000', 24),
    kind: m.kind,
    text: clampStr(m.text.trim(), 300),
    createdAt: clampStr(m.createdAt, 64),
  };
  if (m.giftId) base.giftId = m.giftId;
  if (m.giftName) base.giftName = clampStr(m.giftName, 64);
  if (m.giftAmount !== undefined) {
    base.giftAmount = Math.max(0, Math.min(1000000, Number(m.giftAmount) || 0));
  }
  return base;
}

function sanitizeTikbookLiveSpeechLog(l: TikbookLiveSpeechLog): Record<string, unknown> {
  return {
    id: clampStr(l.id, 64),
    streamId: clampStr(l.streamId, 64),
    streamTitle: clampStr(l.streamTitle, 120),
    broadcasterOwnerId: clampStr(l.broadcasterOwnerId, 64),
    broadcasterName: clampStr(l.broadcasterName, 120),
    broadcasterNationalId: clampStr(l.broadcasterNationalId || '000000', 24),
    text: clampStr(l.text.trim(), 200),
    createdAt: clampStr(l.createdAt, 64),
  };
}

function sanitizeTikbookLiveGiftRecord(r: TikbookLiveGiftRecord): Record<string, unknown> {
  return {
    id: clampStr(r.id, 64),
    streamId: clampStr(r.streamId, 64),
    streamTitle: clampStr(r.streamTitle, 120),
    supporterCitizenId: clampStr(r.supporterCitizenId, 64),
    supporterName: clampStr(r.supporterName, 120),
    supporterNationalId: clampStr(r.supporterNationalId, 24),
    broadcasterOwnerId: clampStr(r.broadcasterOwnerId, 64),
    broadcasterName: clampStr(r.broadcasterName, 120),
    broadcasterNationalId: clampStr(r.broadcasterNationalId || '000000', 24),
    giftId: r.giftId,
    giftName: clampStr(r.giftName, 64),
    amount: Math.max(1, Math.min(1000000, Number(r.amount) || 1)),
    createdAt: clampStr(r.createdAt, 64),
  };
}

function sanitizeTikbookLiveBan(b: TikbookLiveBan): Record<string, unknown> {
  return {
    id: clampStr(b.id || b.ownerId, 64),
    ownerId: clampStr(b.ownerId, 64),
    nationalId: clampStr(b.nationalId || '000000', 24),
    displayName: clampStr(b.displayName, 120),
    reason: clampStr((b.reason ?? '').trim(), 300),
    bannedBy: clampStr(b.bannedBy, 120),
    createdAt: clampStr(b.createdAt, 64),
  };
}

function sanitizeTikbookLiveViewer(v: TikbookLiveViewer): Record<string, unknown> {
  return {
    id: clampStr(v.id, 140),
    streamId: clampStr(v.streamId, 64),
    viewerOwnerId: clampStr(v.viewerOwnerId, 64),
    viewerName: clampStr(v.viewerName, 120),
    lastSeenAt: clampStr(v.lastSeenAt, 64),
  };
}

function normalizeMapCoordinate(val: unknown, fallback = 50): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.max(0, Math.min(100, n)) * 100) / 100;
}

function sanitizeMapPin(p: MapPin): Record<string, unknown> {
  return {
    id: clampStr(p.id, 64),
    name: clampStr((p.name ?? '').trim() || 'موقع', 120),
    description: clampStr(p.description ?? '', 500),
    category: p.category,
    x: normalizeMapCoordinate(p.x, 50),
    y: normalizeMapCoordinate(p.y, 50),
    createdBy: clampStr((p.createdBy ?? '').trim() || 'الإدارة', 120),
    createdAt: clampStr(p.createdAt, 64),
    updatedAt: clampStr(p.updatedAt, 64),
  };
}

function sanitizeMinistryAnnouncement(a: MinistryAnnouncement): Record<string, unknown> {
  return {
    id: clampStr(a.id, 64),
    agency: a.agency,
    audience: a.audience,
    title: clampStr(a.title.trim(), 160),
    content: clampStr(a.content.trim(), 2000),
    isUrgent: Boolean(a.isUrgent),
    senderName: clampStr(a.senderName, 120),
    senderRank: clampStr(a.senderRank, 120),
    senderAgency: a.senderAgency,
    createdAt: clampStr(a.createdAt, 64),
  };
}

function sanitizeEmergencyReport(r: EmergencyReport): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(r.id, 64),
    agency: r.agency,
    title: clampStr(r.title, 160),
    details: clampStr(r.details, 1000),
    location: clampStr(r.location, 200),
    reporterCitizenId: clampStr(r.reporterCitizenId, 64),
    reporterName: clampStr(r.reporterName, 120),
    reporterNationalId: clampStr(r.reporterNationalId, 24),
    status: r.status,
    createdAt: clampStr(r.createdAt, 64),
  };
  if (r.acceptedBy) base.acceptedBy = clampStr(r.acceptedBy, 120);
  if (r.acceptedAt) base.acceptedAt = clampStr(r.acceptedAt, 64);
  if (r.closedBy) base.closedBy = clampStr(r.closedBy, 120);
  if (r.closedAt) base.closedAt = clampStr(r.closedAt, 64);
  return base;
}

function sanitizeHealthReport(r: HealthReport): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(r.id, 64),
    citizenId: clampStr(r.citizenId, 64),
    citizenNationalId: clampStr(r.citizenNationalId, 6),
    reportType: clampStr(r.reportType, 160),
    diagnosis: clampStr(r.diagnosis, 800),
    treatment: clampStr(r.treatment, 800),
    doctorName: clampStr(r.doctorName, 120),
    doctorRank: clampStr(r.doctorRank, 120),
    createdAt: clampStr(r.createdAt, 64),
  };
  if (r.notes !== undefined && r.notes.trim()) {
    base.notes = clampStr(r.notes, 500);
  }
  return base;
}

function sanitizeSocialProfile(p: SocialProfile): Record<string, unknown> {
  return {
    id: clampStr(p.id, 64),
    ownerId: clampStr(p.ownerId, 64),
    ownerType: p.ownerType === 'admin' ? 'admin' : 'citizen',
    nationalId: clampStr(p.nationalId || '000000', 24),
    displayName: clampStr(p.displayName, 80),
    username: clampStr(p.username, 32),
    bio: clampStr(p.bio ?? '', 300),
    avatarUrl: clampStr(p.avatarUrl ?? '', 64500),
    verified: Boolean(p.verified),
    createdAt: clampStr(p.createdAt, 64),
  };
}

function sanitizeTweet(t: Tweet): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(t.id, 64),
    authorId: clampStr(t.authorId, 64),
    content: clampStr(t.content, 500),
    createdAt: clampStr(t.createdAt, 64),
  };
  if (t.imageUrl !== undefined && t.imageUrl.trim()) {
    base.imageUrl = clampStr(t.imageUrl.trim(), 119000);
  }
  return base;
}

function sanitizeSocialLike(l: SocialLike): Record<string, unknown> {
  return {
    id: clampStr(l.id, 128),
    targetId: clampStr(l.targetId, 64),
    userId: clampStr(l.userId, 64),
    createdAt: clampStr(l.createdAt, 64),
  };
}

function sanitizeSocialFollow(f: SocialFollow): Record<string, unknown> {
  return {
    id: clampStr(f.id, 128),
    followerId: clampStr(f.followerId, 64),
    targetId: clampStr(f.targetId, 64),
    createdAt: clampStr(f.createdAt, 64),
  };
}

function sanitizeTikbookVideo(v: TikbookVideo): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(v.id, 64),
    authorId: clampStr(v.authorId, 64),
    caption: clampStr(v.caption, 400),
    videoUrl: clampStr(v.videoUrl, 938000),
    createdAt: clampStr(v.createdAt, 64),
  };
  if (v.audioLabel !== undefined && v.audioLabel.trim()) {
    base.audioLabel = clampStr(v.audioLabel.trim(), 120);
  }
  return base;
}

function sanitizeSocialComment(c: SocialComment): Record<string, unknown> {
  return {
    id: clampStr(c.id, 64),
    targetId: clampStr(c.targetId, 64),
    authorProfileId: clampStr(c.authorProfileId, 64),
    content: clampStr(c.content.trim(), 400),
    createdAt: clampStr(c.createdAt, 64),
  };
}

function normalizeHexColor(val: string | undefined, fallback = '#16a34a'): string {
  const raw = (val ?? '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(raw) ? raw : fallback;
}

function sanitizeGang(g: Gang): Record<string, unknown> {
  return {
    id: clampStr(g.id, 64),
    name: clampStr(g.name.trim(), 120),
    color: normalizeHexColor(g.color),
    logoUrl: clampStr(g.logoUrl ?? '', 64500),
    secretCode: clampStr(g.secretCode.trim(), 64),
    createdAt: clampStr(g.createdAt, 64),
  };
}

function sanitizeGangRank(r: GangRank): Record<string, unknown> {
  return {
    id: clampStr(r.id, 64),
    gangId: clampStr(r.gangId, 64),
    name: clampStr(r.name.trim(), 80),
    order: Math.max(0, Math.min(1000, Number(r.order) || 0)),
    permissions: {
      manageMembersAndRanks: Boolean(r.permissions?.manageMembersAndRanks),
      publishAnnouncements: Boolean(r.permissions?.publishAnnouncements),
      sendEmergencyAlerts: Boolean(r.permissions?.sendEmergencyAlerts),
      postDarkWeb: Boolean(r.permissions?.postDarkWeb),
      viewFinance: Boolean(r.permissions?.viewFinance),
    },
    createdAt: clampStr(r.createdAt, 64),
  };
}

function sanitizeGangMember(m: GangMember): Record<string, unknown> {
  return {
    id: clampStr(m.id, 64),
    gangId: clampStr(m.gangId, 64),
    citizenId: clampStr(m.citizenId, 64),
    nationalId: clampStr(m.nationalId, 6),
    rankId: clampStr(m.rankId, 64),
    joinedAt: clampStr(m.joinedAt, 64),
  };
}

function sanitizeGangMessage(m: GangMessage): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(m.id, 64),
    gangId: clampStr(m.gangId, 64),
    senderCitizenId: clampStr(m.senderCitizenId, 64),
    senderName: clampStr(m.senderName, 120),
    senderNationalId: clampStr(m.senderNationalId, 24),
    rankName: clampStr(m.rankName || 'عضو', 80),
    text: clampStr(m.text.trim(), 1000),
    createdAt: clampStr(m.createdAt, 64),
  };
  if (m.senderAvatarUrl !== undefined && m.senderAvatarUrl.trim()) {
    base.senderAvatarUrl = clampStr(m.senderAvatarUrl.trim(), 64500);
  }
  return base;
}

function normalizeAnnouncementPriority(p?: string): GangAnnouncementPriority {
  if (p === 'urgent' || p === 'important' || p === 'normal') return p;
  return 'normal';
}

function sanitizeGangAnnouncement(a: GangAnnouncement): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(a.id, 64),
    gangId: clampStr(a.gangId, 64),
    authorCitizenId: clampStr(a.authorCitizenId, 64),
    authorName: clampStr(a.authorName, 120),
    rankName: clampStr(a.rankName || 'عضو', 80),
    title: clampStr(a.title.trim(), 160),
    content: clampStr(a.content.trim(), 1200),
    isUrgent: Boolean(a.isUrgent),
    createdAt: clampStr(a.createdAt, 64),
  };
  if (a.priority !== undefined) {
    base.priority = normalizeAnnouncementPriority(a.priority);
  }
  if (a.isSupervisorBroadcast !== undefined) {
    base.isSupervisorBroadcast = Boolean(a.isSupervisorBroadcast);
  }
  if (a.authorNationalId !== undefined && a.authorNationalId.trim()) {
    base.authorNationalId = clampStr(a.authorNationalId.trim(), 24);
  }
  if (a.broadcastBatchId !== undefined && a.broadcastBatchId.trim()) {
    base.broadcastBatchId = clampStr(a.broadcastBatchId.trim(), 64);
  }
  return base;
}

function sanitizeGangSupervisor(s: GangSupervisor): Record<string, unknown> {
  const uniqueGangIds: string[] = [];
  if (Array.isArray(s.assignedGangIds)) {
    for (const gid of s.assignedGangIds) {
      const clean = clampStr(gid, 64).trim();
      if (clean && !uniqueGangIds.includes(clean)) {
        uniqueGangIds.push(clean);
      }
    }
  }
  const base: Record<string, unknown> = {
    id: clampStr(s.id, 64),
    citizenId: clampStr(s.citizenId, 64),
    nationalId: clampStr(s.nationalId, 6),
    citizenName: clampStr(s.citizenName, 120),
    assignedGangIds: uniqueGangIds.slice(0, 100),
    active: Boolean(s.active),
    assignedBy: clampStr(s.assignedBy || 'الأدمن', 120),
    createdAt: clampStr(s.createdAt, 64),
    updatedAt: clampStr(s.updatedAt, 64),
  };
  if (s.notes !== undefined && s.notes.trim()) {
    base.notes = clampStr(s.notes.trim(), 400);
  }
  return base;
}

function sanitizeGangBroadcastLog(l: GangBroadcastLog): Record<string, unknown> {
  const cleanIds = (Array.isArray(l.targetGangIds) ? l.targetGangIds : [])
    .map((id) => clampStr(id, 64).trim())
    .filter(Boolean)
    .slice(0, 100);
  const cleanNames = (Array.isArray(l.targetGangNames) ? l.targetGangNames : [])
    .map((n) => clampStr(n, 120).trim())
    .filter(Boolean)
    .slice(0, 100);
  const base: Record<string, unknown> = {
    id: clampStr(l.id, 64),
    supervisorId: clampStr(l.supervisorId, 64),
    supervisorCitizenId: clampStr(l.supervisorCitizenId, 64),
    supervisorNationalId: clampStr(l.supervisorNationalId, 6),
    supervisorName: clampStr(l.supervisorName, 120),
    content: clampStr(l.content.trim(), 1200),
    priority: normalizeAnnouncementPriority(l.priority),
    targetMode: l.targetMode === 'selected' ? 'selected' : 'all_assigned',
    targetGangIds: cleanIds.length > 0 ? cleanIds : ['unknown'],
    targetGangNames: cleanNames.length > 0 ? cleanNames : ['عصابة'],
    createdAt: clampStr(l.createdAt, 64),
  };
  if (l.title !== undefined && l.title.trim()) {
    base.title = clampStr(l.title.trim(), 160);
  }
  return base;
}

function sanitizeTurfZone(z: TurfZone): Record<string, unknown> {
  const cleanPoints = (Array.isArray(z.points) ? z.points : [])
    .slice(0, 60)
    .map((pt) => ({
      x: Math.round(Math.max(0, Math.min(100, Number(pt.x) || 0)) * 100) / 100,
      y: Math.round(Math.max(0, Math.min(100, Number(pt.y) || 0)) * 100) / 100,
    }));
  const base: Record<string, unknown> = {
    id: clampStr(z.id, 64),
    gangId: clampStr(z.gangId, 64),
    name: clampStr(z.name.trim(), 120),
    notes: clampStr((z.notes ?? '').trim(), 500),
    shapeType: z.shapeType,
    points: cleanPoints.length > 0 ? cleanPoints : [{ x: 50, y: 50 }],
    createdBy: clampStr(z.createdBy || 'الأدمن', 120),
    createdAt: clampStr(z.createdAt, 64),
  };
  if (z.shapeType === 'circle') {
    const rad = Math.round(Math.max(0.5, Math.min(100, Number(z.radius) || 5)) * 100) / 100;
    base.radius = rad;
  }
  return base;
}

function sanitizeDarkWebPost(p: DarkWebPost): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(p.id, 64),
    gangId: clampStr(p.gangId, 64),
    authorCitizenId: clampStr(p.authorCitizenId, 64),
    authorGangName: clampStr(p.authorGangName, 120),
    authorGangColor: normalizeHexColor(p.authorGangColor, '#9333ea'),
    identityMode: p.identityMode === 'anonymous' ? 'anonymous' : 'gang',
    category: p.category,
    content: clampStr(p.content.trim(), 1000),
    createdAt: clampStr(p.createdAt, 64),
  };
  if (p.authorGangLogoUrl !== undefined && p.authorGangLogoUrl.trim()) {
    base.authorGangLogoUrl = clampStr(p.authorGangLogoUrl.trim(), 64500);
  }
  return base;
}

function sanitizeDarkWebComment(c: DarkWebComment): Record<string, unknown> {
  return {
    id: clampStr(c.id, 64),
    postId: clampStr(c.postId, 64),
    gangId: clampStr(c.gangId, 64),
    authorCitizenId: clampStr(c.authorCitizenId, 64),
    authorGangName: clampStr(c.authorGangName, 120),
    authorGangColor: normalizeHexColor(c.authorGangColor, '#9333ea'),
    identityMode: c.identityMode === 'anonymous' ? 'anonymous' : 'gang',
    content: clampStr(c.content.trim(), 600),
    createdAt: clampStr(c.createdAt, 64),
  };
}

function sanitizeDarkWebReaction(r: DarkWebReaction): Record<string, unknown> {
  return {
    id: clampStr(r.id, 128),
    postId: clampStr(r.postId, 64),
    userId: clampStr(r.userId, 64),
    emoji: r.emoji,
    createdAt: clampStr(r.createdAt, 64),
  };
}

function sanitizeEntityAccount(a: EntityAccount): Record<string, unknown> {
  const cleanManagers = (Array.isArray(a.managers) ? a.managers : [])
    .slice(0, 40)
    .map((m) => ({
      citizenId: clampStr(m.citizenId, 64),
      nationalId: clampStr(m.nationalId, 6),
      canDeposit: Boolean(m.canDeposit),
      canWithdraw: Boolean(m.canWithdraw),
    }));
  const base: Record<string, unknown> = {
    id: clampStr(a.id, 64),
    name: clampStr(a.name.trim(), 120),
    accountNumber: clampStr(a.accountNumber.trim(), 32),
    type: a.type === 'gang' ? 'gang' : 'ministry',
    balance: Math.max(0, Math.min(100000000000, Number(a.balance) || 0)),
    managers: cleanManagers,
    createdAt: clampStr(a.createdAt, 64),
  };
  if (a.type === 'ministry' && a.linkedAgency) {
    base.linkedAgency = a.linkedAgency;
  }
  if (a.type === 'gang' && a.linkedGangId && a.linkedGangId.trim()) {
    base.linkedGangId = clampStr(a.linkedGangId.trim(), 64);
  }
  return base;
}

function sanitizeEntityTransaction(tx: EntityTransaction): Record<string, unknown> {
  return {
    id: clampStr(tx.id, 64),
    accountId: clampStr(tx.accountId, 64),
    accountName: clampStr(tx.accountName, 120),
    direction: tx.direction,
    amount: Math.max(0, Math.min(10000000000, Number(tx.amount) || 0)),
    actorCitizenId: clampStr(tx.actorCitizenId, 64),
    actorName: clampStr(tx.actorName, 120),
    actorNationalId: clampStr(tx.actorNationalId, 24),
    reason: clampStr(tx.reason ?? '', 300),
    createdAt: clampStr(tx.createdAt, 64),
  };
}

function sanitizeCryptoAsset(a: CryptoAsset): Record<string, unknown> {
  const cleanHistory = (Array.isArray(a.priceHistory) ? a.priceHistory : [a.currentPrice])
    .map((p) => Math.max(0.01, Math.min(10000000, Number(p) || 0.01)))
    .slice(-40);
  const current = Math.max(0.01, Math.min(10000000, Number(a.currentPrice) || 1));
  const previous = Math.max(0.01, Math.min(10000000, Number(a.previousPrice) || current));
  return {
    id: clampStr(a.id, 64),
    symbol: clampStr(a.symbol.trim().toUpperCase(), 16),
    nameAr: clampStr(a.nameAr.trim(), 60),
    nameEn: clampStr(a.nameEn.trim(), 60),
    accentColor: /^#[0-9a-fA-F]{6}$/.test(a.accentColor) ? a.accentColor : '#F59E0B',
    currentPrice: Math.round(current * 100) / 100,
    previousPrice: Math.round(previous * 100) / 100,
    changePercent: Math.max(-99.9, Math.min(10000, Math.round((Number(a.changePercent) || 0) * 100) / 100)),
    marketStatus:
      a.marketStatus === 'bullish' || a.marketStatus === 'crash_risk' ? a.marketStatus : 'volatile',
    rallyStreak: Math.max(0, Math.min(1000, Math.round(Number(a.rallyStreak) || 0))),
    priceHistory: cleanHistory.length > 0 ? cleanHistory : [current],
    updatedAt: clampStr(a.updatedAt, 64),
  };
}

function sanitizeCryptoSettings(s: CryptoMarketSettings): Record<string, unknown> {
  return {
    id: 'main',
    buySpreadPercent: Math.max(0, Math.min(50, Number(s.buySpreadPercent) || 0)),
    sellSpreadPercent: Math.max(0, Math.min(50, Number(s.sellSpreadPercent) || 0)),
    buyFeePercent: Math.max(0, Math.min(50, Number(s.buyFeePercent) || 0)),
    sellTaxPercent: Math.max(0, Math.min(50, Number(s.sellTaxPercent) || 0)),
    cooldownMinutes: Math.max(0, Math.min(1440, Number(s.cooldownMinutes) || 0)),
    maxInvestmentPerCoin: Math.max(100, Math.min(100000000, Number(s.maxInvestmentPerCoin) || 50000)),
    tradingEnabled: Boolean(s.tradingEnabled),
    updatedAt: clampStr(s.updatedAt, 64),
  };
}

function sanitizeCryptoHolding(h: CryptoHolding): Record<string, unknown> {
  return {
    id: clampStr(h.id, 128),
    citizenId: clampStr(h.citizenId, 64),
    assetId: clampStr(h.assetId, 64),
    quantity: Math.max(0, Math.min(100000000, Number(h.quantity) || 0)),
    avgBuyPrice: Math.max(0, Math.min(100000000, Number(h.avgBuyPrice) || 0)),
    totalInvestedAmount: Math.max(0, Math.min(1000000000, Number(h.totalInvestedAmount) || 0)),
    totalCostWithFees: Math.max(0, Math.min(1000000000, Number(h.totalCostWithFees) || 0)),
    lastBuyAt: clampStr(h.lastBuyAt ?? '', 64),
    cooldownUntil: clampStr(h.cooldownUntil ?? '', 64),
    updatedAt: clampStr(h.updatedAt, 64),
  };
}

function sanitizeCryptoNewsItem(n: CryptoNewsItem): Record<string, unknown> {
  return {
    id: clampStr(n.id, 64),
    title: clampStr(n.title.trim(), 160),
    body: clampStr(n.body.trim(), 500),
    impact:
      n.impact === 'bullish' || n.impact === 'bearish' || n.impact === 'crash'
        ? n.impact
        : 'neutral',
    targetAssetId: clampStr(n.targetAssetId ?? '', 64),
    authorName: clampStr(n.authorName || 'الإدارة الاقتصادية', 120),
    createdAt: clampStr(n.createdAt, 64),
  };
}

function sanitizeCryptoTransaction(tx: CryptoTransaction): Record<string, unknown> {
  return {
    id: clampStr(tx.id, 64),
    citizenId: clampStr(tx.citizenId, 64),
    citizenName: clampStr(tx.citizenName, 120),
    citizenNationalId: clampStr(tx.citizenNationalId, 24),
    assetId: clampStr(tx.assetId, 64),
    assetSymbol: clampStr(tx.assetSymbol, 16),
    side: tx.side === 'sell' ? 'sell' : 'buy',
    quantity: Math.max(0.0001, Math.min(100000000, Number(tx.quantity) || 0.0001)),
    marketPrice: Math.max(0.01, Math.min(10000000, Number(tx.marketPrice) || 0.01)),
    executedUnitPrice: Math.max(0.01, Math.min(20000000, Number(tx.executedUnitPrice) || 0.01)),
    grossAmount: Math.max(0.01, Math.min(1000000000, Number(tx.grossAmount) || 0.01)),
    feeOrTaxAmount: Math.max(0, Math.min(1000000000, Number(tx.feeOrTaxAmount) || 0)),
    netBankAmount: Math.max(0.01, Math.min(1000000000, Number(tx.netBankAmount) || 0.01)),
    createdAt: clampStr(tx.createdAt, 64),
  };
}

function sanitizeMarketBidEntry(b: MarketBidEntry): Record<string, unknown> {
  return {
    bidderId: clampStr(b.bidderId, 64),
    bidderName: clampStr(b.bidderName, 120),
    bidderNationalId: clampStr(b.bidderNationalId, 24),
    amount: Math.max(1, Math.min(100000000, Number(b.amount) || 1)),
    createdAt: clampStr(b.createdAt, 64),
  };
}

function sanitizeMarketListing(l: MarketListing): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(l.id, 64),
    sellerId: clampStr(l.sellerId, 64),
    sellerName: clampStr(l.sellerName, 120),
    sellerNationalId: clampStr(l.sellerNationalId, 24),
    category: l.category === 'property' || l.category === 'rare' ? l.category : 'vehicle',
    saleType: l.saleType === 'auction' ? 'auction' : 'fixed',
    title: clampStr(l.title, 160),
    description: clampStr(l.description ?? '', 600),
    price: Math.max(1, Math.min(100000000, Number(l.price) || 1)),
    minBidIncrement: Math.max(0, Math.min(10000000, Number(l.minBidIncrement) || 0)),
    currentBid: Math.max(0, Math.min(100000000, Number(l.currentBid) || 0)),
    bids: Array.isArray(l.bids) ? l.bids.slice(0, 100).map(sanitizeMarketBidEntry) : [],
    status:
      l.status === 'sold' || l.status === 'ended' || l.status === 'cancelled'
        ? l.status
        : 'active',
    createdAt: clampStr(l.createdAt, 64),
    updatedAt: clampStr(l.updatedAt, 64),
  };
  if (l.imageUrl) base.imageUrl = clampStr(l.imageUrl, 120000);
  if (l.highestBidderId) base.highestBidderId = clampStr(l.highestBidderId, 64);
  if (l.highestBidderName) base.highestBidderName = clampStr(l.highestBidderName, 120);
  if (l.highestBidderNationalId) base.highestBidderNationalId = clampStr(l.highestBidderNationalId, 24);
  if (l.endsAt) base.endsAt = clampStr(l.endsAt, 64);
  if (l.buyerId) base.buyerId = clampStr(l.buyerId, 64);
  if (l.buyerName) base.buyerName = clampStr(l.buyerName, 120);
  if (l.buyerNationalId) base.buyerNationalId = clampStr(l.buyerNationalId, 24);
  return base;
}

function sanitizeCityBill(b: CityBill): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(b.id, 64),
    citizenId: clampStr(b.citizenId, 64),
    citizenName: clampStr(b.citizenName, 120),
    citizenNationalId: clampStr(b.citizenNationalId, 24),
    issuerName: clampStr(b.issuerName, 120),
    issuerAgency:
      b.issuerAgency === 'police' ||
      b.issuerAgency === 'justice' ||
      b.issuerAgency === 'health' ||
      b.issuerAgency === 'admin' ||
      b.issuerAgency === 'workshop'
        ? b.issuerAgency
        : 'city',
    category:
      b.category === 'traffic' ||
      b.category === 'workshop' ||
      b.category === 'hospital' ||
      b.category === 'gov'
        ? b.category
        : 'other',
    reason: clampStr(b.reason, 400),
    amount: Math.max(1, Math.min(10000000, Number(b.amount) || 1)),
    status: b.status === 'paid' ? 'paid' : 'unpaid',
    createdAt: clampStr(b.createdAt, 64),
  };
  if (b.issuerCitizenId) base.issuerCitizenId = clampStr(b.issuerCitizenId, 64);
  if (b.paidAt) base.paidAt = clampStr(b.paidAt, 64);
  return base;
}

function sanitizeJobApplication(a: JobApplication): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(a.id, 64),
    jobId: clampStr(a.jobId, 64),
    jobName: clampStr(a.jobName, 120),
    citizenId: clampStr(a.citizenId, 64),
    citizenName: clampStr(a.citizenName, 120),
    citizenNationalId: clampStr(a.citizenNationalId, 24),
    experience: clampStr(a.experience, 800),
    status:
      a.status === 'reviewed' || a.status === 'accepted' || a.status === 'rejected'
        ? a.status
        : 'pending',
    sentViaWebhook: Boolean(a.sentViaWebhook),
    createdAt: clampStr(a.createdAt, 64),
  };
  if (a.discordTag) base.discordTag = clampStr(a.discordTag, 80);
  if (a.adminNote) base.adminNote = clampStr(a.adminNote, 300);
  if (a.reviewedAt) base.reviewedAt = clampStr(a.reviewedAt, 64);
  return base;
}

function sanitizeRideChatMessage(m: RideChatMessage): Record<string, unknown> {
  const msg: Record<string, unknown> = {
    id: clampStr(m.id, 64),
    senderId: clampStr(m.senderId, 64),
    senderName: clampStr(m.senderName, 120),
    senderRole: m.senderRole === 'driver' ? 'driver' : 'passenger',
    text: clampStr(m.text, 300),
    createdAt: clampStr(m.createdAt, 64),
  };
  if (m.kind === 'text' || m.kind === 'offer' || m.kind === 'system') {
    msg.kind = m.kind;
  }
  if (typeof m.offerPrice === 'number' && Number.isFinite(m.offerPrice)) {
    msg.offerPrice = Math.max(0, Math.min(10000000, m.offerPrice));
  }
  return msg;
}

function sanitizeRideRequest(r: RideRequest): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(r.id, 64),
    passengerId: clampStr(r.passengerId, 64),
    passengerName: clampStr(r.passengerName, 120),
    passengerNationalId: clampStr(r.passengerNationalId, 24),
    pickupLocation: clampStr(r.pickupLocation, 160),
    destination: clampStr(r.destination, 160),
    suggestedPrice: Math.max(0, Math.min(10000000, Number(r.suggestedPrice) || 0)),
    status:
      r.status === 'accepted' ||
      r.status === 'en_route' ||
      r.status === 'in_progress' ||
      r.status === 'completed' ||
      r.status === 'cancelled'
        ? r.status
        : 'pending',
    createdAt: clampStr(r.createdAt, 64),
    updatedAt: clampStr(r.updatedAt, 64),
  };
  if (r.notes) base.notes = clampStr(r.notes, 400);
  if (typeof r.initialPrice === 'number') {
    base.initialPrice = Math.max(0, Math.min(10000000, r.initialPrice));
  }
  if (typeof r.counterPrice === 'number') {
    base.counterPrice = Math.max(0, Math.min(10000000, r.counterPrice));
  }
  if (
    r.negotiationStatus === 'none' ||
    r.negotiationStatus === 'driver_counter' ||
    r.negotiationStatus === 'passenger_counter' ||
    r.negotiationStatus === 'agreed' ||
    r.negotiationStatus === 'rejected'
  ) {
    base.negotiationStatus = r.negotiationStatus;
  }
  if (r.negotiatingDriverId !== undefined) {
    base.negotiatingDriverId = clampStr(r.negotiatingDriverId, 64);
  }
  if (r.negotiatingDriverName !== undefined) {
    base.negotiatingDriverName = clampStr(r.negotiatingDriverName, 120);
  }
  if (r.negotiatingDriverNationalId !== undefined) {
    base.negotiatingDriverNationalId = clampStr(r.negotiatingDriverNationalId, 24);
  }
  if (Array.isArray(r.chatMessages)) {
    base.chatMessages = r.chatMessages.slice(-60).map(sanitizeRideChatMessage);
  }
  if (r.expiresAt) base.expiresAt = clampStr(r.expiresAt, 64);
  if (r.cancelReason === 'expired' || r.cancelReason === 'user' || r.cancelReason === '') {
    base.cancelReason = r.cancelReason;
  }
  if (r.driverId) base.driverId = clampStr(r.driverId, 64);
  if (r.driverName) base.driverName = clampStr(r.driverName, 120);
  if (r.driverNationalId) base.driverNationalId = clampStr(r.driverNationalId, 24);
  if (typeof r.paidAmount === 'number') {
    base.paidAmount = Math.max(0, Math.min(10000000, r.paidAmount));
  }
  return base;
}

function sanitizeTaxiDriverApplication(a: TaxiDriverApplication): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(a.id, 64),
    citizenId: clampStr(a.citizenId, 64),
    citizenName: clampStr(a.citizenName, 120),
    citizenNationalId: clampStr(a.citizenNationalId, 24),
    status:
      a.status === 'approved' || a.status === 'rejected' || a.status === 'revoked'
        ? a.status
        : 'pending',
    createdAt: clampStr(a.createdAt, 64),
    updatedAt: clampStr(a.updatedAt, 64),
  };
  if (a.adminNote) base.adminNote = clampStr(a.adminNote, 300);
  if (a.reviewedBy) base.reviewedBy = clampStr(a.reviewedBy, 120);
  if (a.reviewedAt) base.reviewedAt = clampStr(a.reviewedAt, 64);
  return base;
}

const VALID_NOTE_COLORS = new Set<CitizenNoteColorTag>([
  'amber',
  'sky',
  'emerald',
  'rose',
  'violet',
  'slate',
]);

function sanitizeNoteChecklist(items: CitizenNoteChecklistItem[] | undefined): CitizenNoteChecklistItem[] {
  if (!Array.isArray(items)) return [];
  const clean: CitizenNoteChecklistItem[] = [];
  for (const item of items.slice(0, 50)) {
    const id = clampStr(item?.id, 64).trim();
    const text = clampStr(item?.text ?? '', 200);
    if (id) {
      clean.push({
        id,
        text,
        done: Boolean(item?.done),
      });
    }
  }
  return clean;
}

function sanitizeCitizenNote(n: CitizenNote): Record<string, unknown> {
  return {
    id: clampStr(n.id, 64),
    ownerId: clampStr(n.ownerId, 64),
    ownerType: n.ownerType === 'admin' ? 'admin' : 'citizen',
    title: clampStr(n.title ?? '', 160),
    content: clampStr(n.content ?? '', 5000),
    checklist: sanitizeNoteChecklist(n.checklist),
    isPinned: Boolean(n.isPinned),
    colorTag: VALID_NOTE_COLORS.has(n.colorTag) ? n.colorTag : 'amber',
    createdAt: clampStr(n.createdAt, 64),
    updatedAt: clampStr(n.updatedAt, 64),
  };
}

async function commitBatchOps(ops: BatchOp[], fnName?: string): Promise<void> {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const op of chunk) {
      const cleanId = typeof op.id === 'string' ? op.id.trim() : '';
      if (!op.col || !isValidFirestoreDocId(cleanId)) {
        const invalidPath = `${op.col}/${op.id}`;
        const invalidPayload = 'data' in op ? op.data : undefined;
        console.error(`[${fnName ?? 'commitBatchOps'}] Invalid Firestore document ID`, {
          functionName: fnName ?? 'commitBatchOps',
          path: invalidPath,
          payload: invalidPayload,
        });
        throw new Error('معرّف المستند غير صالح أو فارغ.');
      }
      const ref = doc(db, op.col, cleanId);
      if (op.type === 'set') {
        const cleanData = stripUndefined(op.data);
        if (op.merge) {
          batch.set(ref, cleanData, { merge: true });
        } else {
          batch.set(ref, cleanData);
        }
      } else if (op.type === 'update') {
        batch.update(ref, stripUndefined(op.data));
      } else {
        batch.delete(ref);
      }
    }
    try {
      await batch.commit();
    } catch (error) {
      const firstOp = chunk[0];
      const primaryPath = firstOp ? `${firstOp.col}/${firstOp.id}` : 'batch';
      const serializedOps = chunk.map((o) => ({
        path: `${o.col}/${o.id}`,
        type: o.type,
        merge: o.type === 'set' ? Boolean(o.merge) : undefined,
        data: 'data' in o ? stripUndefined(o.data) : undefined,
      }));
      if (fnName) {
        logAndThrowPkFirestoreError(
          fnName,
          primaryPath,
          serializedOps,
          error,
          'تعذر تنفيذ التحديث في قاعدة البيانات.'
        );
      }
      console.error('[commitBatchOps] Firestore batch write failed', {
        functionName: 'commitBatchOps',
        path: primaryPath,
        payload: serializedOps,
        error,
      });
      handleFirestoreError(error, OperationType.WRITE, chunk[0]?.col ?? 'batch');
    }
  }
}

const SEED_SENTINEL_KEY = `mdt_db_seeded_v1_${firebaseConfig.firestoreDatabaseId}`;

export async function ensureDatabaseSeeded(): Promise<void> {
  try {
    if (typeof window !== 'undefined' && window.localStorage.getItem(SEED_SENTINEL_KEY) === '1') {
      return;
    }
  } catch {
    // ignore storage errors
  }

  const settingsRef = doc(db, 'settings', 'main');
  let settingsSnap;
  try {
    settingsSnap = await getDoc(settingsRef);
  } catch (error) {
    if (isFirestoreQuotaError(error) || isFirestoreOfflineError(error)) {
      console.warn('[ensureDatabaseSeeded] Firestore unavailable/quota reached; skipping initial seed check.');
      return;
    }
    handleFirestoreError(error, OperationType.GET, 'settings/main');
  }

  if (settingsSnap.exists()) {
    // Ensure exclusive admin account exists in Firestore
    const adminRef = doc(db, 'accounts', 'acc-admin');
    try {
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        const seedAdmin = INITIAL_SEED_DATA.accounts.find((a) => a.agency === 'admin')!;
        await setDoc(adminRef, sanitizeAccount(seedAdmin));
      } else {
        const data = adminSnap.data() as Partial<UserAccount>;
        if (data.username === 'admin') {
          await updateDoc(adminRef, {
            username: EXCLUSIVE_ADMIN_USERNAME,
            password: EXCLUSIVE_ADMIN_PASSWORD,
          });
        }
      }
    } catch (error) {
      if (isFirestoreQuotaError(error) || isFirestoreOfflineError(error)) {
        console.warn('[ensureDatabaseSeeded] Firestore unavailable/quota reached during admin check.');
        return;
      }
      handleFirestoreError(error, OperationType.WRITE, 'accounts/acc-admin');
    }

    // Upgrade existing DB seamlessly with Health Ministry & starter Jobs metadata (never auto-seed citizens)
    try {
      const settingsData = settingsSnap.data() as Partial<SystemSettings>;
      const upgradeOps: BatchOp[] = [];
      const healthRanksSnap = await getDocs(query(collection(db, 'healthRanks'), limit(1)));
      if (healthRanksSnap.empty) {
        if (!settingsData.healthCommandPin) {
          upgradeOps.push({
            type: 'update',
            col: 'settings',
            id: 'main',
            data: { healthCommandPin: DEFAULT_HEALTH_COMMAND_PIN },
          });
        }
        INITIAL_SEED_DATA.healthRanks.forEach((r) =>
          upgradeOps.push({ type: 'set', col: 'healthRanks', id: r.id, data: sanitizeHealthRank(r) })
        );
        INITIAL_SEED_DATA.healthDepartments.forEach((d) =>
          upgradeOps.push({ type: 'set', col: 'healthDepartments', id: d.id, data: sanitizeDepartment(d) })
        );
      }

      if (!settingsData.jobsInitialized) {
        const jobsSnap = await getDocs(query(collection(db, 'jobs'), limit(1)));
        if (jobsSnap.empty) {
          INITIAL_SEED_DATA.jobs.forEach((j) =>
            upgradeOps.push({ type: 'set', col: 'jobs', id: j.id, data: sanitizeJobDefinition(j) })
          );
        }
        upgradeOps.push({
          type: 'update',
          col: 'settings',
          id: 'main',
          data: { jobsInitialized: true },
        });
      }

      const cryptoSettingsSnap = await getDoc(doc(db, 'cryptoSettings', 'main'));
      if (!cryptoSettingsSnap.exists()) {
        upgradeOps.push({
          type: 'set',
          col: 'cryptoSettings',
          id: 'main',
          data: sanitizeCryptoSettings(INITIAL_SEED_DATA.cryptoSettings),
        });
        const cryptoAssetsSnap = await getDocs(query(collection(db, 'cryptoAssets'), limit(1)));
        if (cryptoAssetsSnap.empty) {
          INITIAL_SEED_DATA.cryptoAssets.forEach((a) =>
            upgradeOps.push({ type: 'set', col: 'cryptoAssets', id: a.id, data: sanitizeCryptoAsset(a) })
          );
        }
        const cryptoNewsSnap = await getDocs(query(collection(db, 'cryptoNews'), limit(1)));
        if (cryptoNewsSnap.empty) {
          INITIAL_SEED_DATA.cryptoNews.forEach((n) =>
            upgradeOps.push({ type: 'set', col: 'cryptoNews', id: n.id, data: sanitizeCryptoNewsItem(n) })
          );
        }
      } else {
        // Rebalance exact legacy default cryptoSettings (4/4/10/15/15) once without touching custom admin settings or balances
        const existingCrypto = cryptoSettingsSnap.data() as Partial<CryptoMarketSettings>;
        if (
          existingCrypto.buySpreadPercent === 4 &&
          existingCrypto.sellSpreadPercent === 4 &&
          existingCrypto.buyFeePercent === 10 &&
          existingCrypto.sellTaxPercent === 15 &&
          existingCrypto.cooldownMinutes === 15
        ) {
          upgradeOps.push({
            type: 'update',
            col: 'cryptoSettings',
            id: 'main',
            data: {
              buySpreadPercent: INITIAL_SEED_DATA.cryptoSettings.buySpreadPercent,
              sellSpreadPercent: INITIAL_SEED_DATA.cryptoSettings.sellSpreadPercent,
              buyFeePercent: INITIAL_SEED_DATA.cryptoSettings.buyFeePercent,
              sellTaxPercent: INITIAL_SEED_DATA.cryptoSettings.sellTaxPercent,
              cooldownMinutes: INITIAL_SEED_DATA.cryptoSettings.cooldownMinutes,
              updatedAt: new Date().toISOString(),
            },
          });
        }
      }

      if (upgradeOps.length > 0) {
        await commitBatchOps(upgradeOps);
      }
      try {
        if (typeof window !== 'undefined') window.localStorage.setItem(SEED_SENTINEL_KEY, '1');
      } catch {
        // ignore storage errors
      }
    } catch (error) {
      if (isFirestoreQuotaError(error) || isFirestoreOfflineError(error)) {
        console.warn('[ensureDatabaseSeeded] Firestore unavailable/quota reached during upgrade check.');
        return;
      }
      handleFirestoreError(error, OperationType.WRITE, 'healthRanks');
    }

    return;
  }

  // Fresh Firestore database -> Seed INITIAL_SEED_DATA atomically
  const ops: BatchOp[] = [];
  ops.push({
    type: 'set',
    col: 'settings',
    id: 'main',
    data: sanitizeSettings(INITIAL_SEED_DATA.settings),
  });
  INITIAL_SEED_DATA.provinces.slice(0, MAX_PROVINCES).forEach((name, idx) => {
    const id = `prov-${idx + 1}`;
    ops.push({
      type: 'set',
      col: 'provinces',
      id,
      data: sanitizeProvinceDoc({ id, name, order: idx }),
    });
  });
  INITIAL_SEED_DATA.jobs.forEach((j) =>
    ops.push({ type: 'set', col: 'jobs', id: j.id, data: sanitizeJobDefinition(j) })
  );
  INITIAL_SEED_DATA.policeRanks.forEach((r) =>
    ops.push({ type: 'set', col: 'policeRanks', id: r.id, data: sanitizePoliceRank(r) })
  );
  INITIAL_SEED_DATA.healthRanks.forEach((r) =>
    ops.push({ type: 'set', col: 'healthRanks', id: r.id, data: sanitizeHealthRank(r) })
  );
  INITIAL_SEED_DATA.judgeRanks.forEach((r) =>
    ops.push({ type: 'set', col: 'judgeRanks', id: r.id, data: sanitizeJudgeRank(r) })
  );
  INITIAL_SEED_DATA.departments.forEach((d) =>
    ops.push({ type: 'set', col: 'departments', id: d.id, data: sanitizeDepartment(d) })
  );
  INITIAL_SEED_DATA.healthDepartments.forEach((d) =>
    ops.push({ type: 'set', col: 'healthDepartments', id: d.id, data: sanitizeDepartment(d) })
  );
  INITIAL_SEED_DATA.accounts.forEach((a) =>
    ops.push({ type: 'set', col: 'accounts', id: a.id, data: sanitizeAccount(a) })
  );
  INITIAL_SEED_DATA.citizens.forEach((c) =>
    ops.push({ type: 'set', col: 'citizens', id: c.id, data: sanitizeCitizen(c) })
  );
  INITIAL_SEED_DATA.assets.forEach((a) =>
    ops.push({ type: 'set', col: 'assets', id: a.id, data: sanitizeAsset(a) })
  );
  INITIAL_SEED_DATA.policeRoster.forEach((o) =>
    ops.push({ type: 'set', col: 'policeRoster', id: o.id, data: sanitizeOfficer(o) })
  );
  INITIAL_SEED_DATA.healthRoster.forEach((o) =>
    ops.push({ type: 'set', col: 'healthRoster', id: o.id, data: sanitizeHealthOfficer(o) })
  );
  INITIAL_SEED_DATA.records.forEach((r) =>
    ops.push({ type: 'set', col: 'records', id: r.id, data: sanitizeRecord(r) })
  );
  INITIAL_SEED_DATA.warrants.forEach((w) =>
    ops.push({ type: 'set', col: 'warrants', id: w.id, data: sanitizeWarrant(w) })
  );
  INITIAL_SEED_DATA.logs.forEach((l) =>
    ops.push({ type: 'set', col: 'logs', id: l.id, data: sanitizeLog(l) })
  );
  INITIAL_SEED_DATA.bankTransactions.forEach((tx) =>
    ops.push({ type: 'set', col: 'bankTransactions', id: tx.id, data: sanitizeBankTx(tx) })
  );
  INITIAL_SEED_DATA.messages.forEach((m) =>
    ops.push({ type: 'set', col: 'messages', id: m.id, data: sanitizeChatMessage(m) })
  );
  INITIAL_SEED_DATA.emergencyReports.forEach((r) =>
    ops.push({ type: 'set', col: 'emergencyReports', id: r.id, data: sanitizeEmergencyReport(r) })
  );
  INITIAL_SEED_DATA.healthReports.forEach((r) =>
    ops.push({ type: 'set', col: 'healthReports', id: r.id, data: sanitizeHealthReport(r) })
  );
  ops.push({
    type: 'set',
    col: 'cryptoSettings',
    id: 'main',
    data: sanitizeCryptoSettings(INITIAL_SEED_DATA.cryptoSettings),
  });
  INITIAL_SEED_DATA.cryptoAssets.forEach((a) =>
    ops.push({ type: 'set', col: 'cryptoAssets', id: a.id, data: sanitizeCryptoAsset(a) })
  );
  INITIAL_SEED_DATA.cryptoNews.forEach((n) =>
    ops.push({ type: 'set', col: 'cryptoNews', id: n.id, data: sanitizeCryptoNewsItem(n) })
  );

  try {
    await commitBatchOps(ops);
    try {
      if (typeof window !== 'undefined') window.localStorage.setItem(SEED_SENTINEL_KEY, '1');
    } catch {
      // ignore storage errors
    }
  } catch (error) {
    if (isFirestoreQuotaError(error) || isFirestoreOfflineError(error)) {
      console.warn('[ensureDatabaseSeeded] Firestore unavailable/quota reached during fresh seed.');
      return;
    }
    throw error;
  }
}

export function subscribeToMdtDatabase(
  onUpdate: (snapshot: FirestoreSyncSnapshot) => void,
  onReady: () => void,
  onFatalError: (err: unknown) => void,
  onQuotaError?: (err: unknown) => void
): () => void {
  const state: {
    settings: SystemSettings;
    provinceDocs: ProvinceDoc[];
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
    gangs: Gang[];
    gangRanks: GangRank[];
    gangMembers: GangMember[];
    gangMessages: GangMessage[];
    gangAnnouncements: GangAnnouncement[];
    gangSupervisors: GangSupervisor[];
    gangBroadcastLogs: GangBroadcastLog[];
    turfZones: TurfZone[];
    mapPins: MapPin[];
    darkWebPosts: DarkWebPost[];
    darkWebComments: DarkWebComment[];
    darkWebReactions: DarkWebReaction[];
    entityAccounts: EntityAccount[];
    entityTransactions: EntityTransaction[];
    ministryAnnouncements: MinistryAnnouncement[];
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
  } = {
    settings: { ...INITIAL_SEED_DATA.settings },
    provinceDocs: DEFAULT_PROVINCES.map((name, idx) => ({ id: `prov-${idx + 1}`, name, order: idx })),
    jobs: [],
    policeRanks: [],
    healthRanks: [],
    judgeRanks: [],
    departments: [],
    healthDepartments: [],
    accounts: [],
    citizens: [],
    assets: [],
    policeRoster: [],
    healthRoster: [],
    records: [],
    warrants: [],
    logs: [],
    bankTransactions: [],
    messages: [],
    chatGroups: [],
    chatGroupMessages: [],
    chatPresence: [],
    emergencyReports: [],
    healthReports: [],
    taghreedaProfiles: [],
    tweets: [],
    tweetLikes: [],
    tweetComments: [],
    taghreedaFollows: [],
    tikbookProfiles: [],
    tikbookVideos: [],
    tikbookLikes: [],
    tikbookComments: [],
    tikbookCommentLikes: [],
    tikbookFollows: [],
    tikbookLiveStreams: [],
    tikbookLiveMessages: [],
    tikbookLiveSpeechLogs: [],
    tikbookLiveGiftRecords: [],
    tikbookLiveBans: [],
    tikbookLiveViewers: [],
    gangs: [],
    gangRanks: [],
    gangMembers: [],
    gangMessages: [],
    gangAnnouncements: [],
    gangSupervisors: [],
    gangBroadcastLogs: [],
    turfZones: [],
    mapPins: [],
    darkWebPosts: [],
    darkWebComments: [],
    darkWebReactions: [],
    entityAccounts: [],
    entityTransactions: [],
    ministryAnnouncements: [],
    cryptoAssets: [...INITIAL_SEED_DATA.cryptoAssets],
    cryptoSettings: { ...INITIAL_SEED_DATA.cryptoSettings },
    cryptoHoldings: [],
    cryptoNews: [],
    cryptoTransactions: [],
    marketListings: [],
    cityBills: [],
    jobApplications: [],
    rideRequests: [],
    taxiDriverApplications: [],
    citizenNotes: [],
  };

  const readyKeys = new Set<string>();
  const TOTAL_STREAMS = 66;
  let notifiedReady = false;

  const emit = (key: string) => {
    readyKeys.add(key);
    onUpdate({
      database: {
        settings: state.settings,
        provinces:
          state.provinceDocs.length > 0
            ? state.provinceDocs.slice(0, MAX_PROVINCES).map((p) => p.name)
            : [...DEFAULT_PROVINCES],
        jobs: state.jobs,
        policeRanks: state.policeRanks,
        healthRanks: state.healthRanks,
        judgeRanks: state.judgeRanks,
        departments: state.departments,
        healthDepartments: state.healthDepartments,
        accounts: state.accounts,
        citizens: state.citizens,
        assets: state.assets,
        policeRoster: state.policeRoster,
        healthRoster: state.healthRoster,
        records: state.records,
        warrants: state.warrants,
        logs: state.logs,
        bankTransactions: state.bankTransactions,
        messages: state.messages,
        chatGroups: state.chatGroups,
        chatGroupMessages: state.chatGroupMessages,
        chatPresence: state.chatPresence,
        emergencyReports: state.emergencyReports,
        healthReports: state.healthReports,
        taghreedaProfiles: state.taghreedaProfiles,
        tweets: state.tweets,
        tweetLikes: state.tweetLikes,
        tweetComments: state.tweetComments,
        taghreedaFollows: state.taghreedaFollows,
        tikbookProfiles: state.tikbookProfiles,
        tikbookVideos: state.tikbookVideos,
        tikbookLikes: state.tikbookLikes,
        tikbookComments: state.tikbookComments,
        tikbookCommentLikes: state.tikbookCommentLikes,
        tikbookFollows: state.tikbookFollows,
        tikbookLiveStreams: state.tikbookLiveStreams,
        tikbookLiveMessages: state.tikbookLiveMessages,
        tikbookLiveSpeechLogs: state.tikbookLiveSpeechLogs,
        tikbookLiveGiftRecords: state.tikbookLiveGiftRecords,
        tikbookLiveBans: state.tikbookLiveBans,
        tikbookLiveViewers: state.tikbookLiveViewers,
        gangs: state.gangs,
        gangRanks: state.gangRanks,
        gangMembers: state.gangMembers,
        gangMessages: state.gangMessages,
        gangAnnouncements: state.gangAnnouncements,
        gangSupervisors: state.gangSupervisors,
        gangBroadcastLogs: state.gangBroadcastLogs,
        turfZones: state.turfZones,
        mapPins: state.mapPins,
        darkWebPosts: state.darkWebPosts,
        darkWebComments: state.darkWebComments,
        darkWebReactions: state.darkWebReactions,
        entityAccounts: state.entityAccounts,
        entityTransactions: state.entityTransactions,
        ministryAnnouncements: state.ministryAnnouncements,
        cryptoAssets: state.cryptoAssets,
        cryptoSettings: state.cryptoSettings,
        cryptoHoldings: state.cryptoHoldings,
        cryptoNews: state.cryptoNews,
        cryptoTransactions: state.cryptoTransactions,
        marketListings: state.marketListings,
        cityBills: state.cityBills,
        jobApplications: state.jobApplications,
        rideRequests: state.rideRequests,
        taxiDriverApplications: state.taxiDriverApplications,
        citizenNotes: state.citizenNotes,
      },
      provinceDocs: state.provinceDocs,
    });
    if (!notifiedReady && readyKeys.size >= TOTAL_STREAMS) {
      notifiedReady = true;
      onReady();
    }
  };

  const markReadyIfDone = () => {
    if (!notifiedReady && readyKeys.size >= TOTAL_STREAMS) {
      notifiedReady = true;
      onReady();
    }
  };

  let notifiedQuota = false;
  const readyFallbackTimer =
    typeof window !== 'undefined'
      ? window.setTimeout(() => {
          if (!notifiedReady) {
            notifiedReady = true;
            onReady();
          }
        }, 4000)
      : null;

  const unsubs: (() => void)[] = [];
  let disposed = false;
  const waveTimers: number[] = [];
  const retryCallbacks = new WeakMap<(err: unknown) => void, () => void>();

  const scheduleWave = (delayMs: number, fn: () => void) => {
    if (typeof window === 'undefined') {
      fn();
      return;
    }
    const id = window.setTimeout(() => {
      if (!disposed) fn();
    }, delayMs);
    waveTimers.push(id);
  };

  const onSnapError = (path: string, key?: string) => {
    const handler = (err: unknown) => {
      if (isFirestoreQuotaError(err)) {
        if (!notifiedQuota) {
          notifiedQuota = true;
          console.warn(`[subscribeToMdtDatabase] Firestore quota exceeded on ${path}`);
          onQuotaError?.(err);
        }
        if (key) {
          readyKeys.add(key);
          markReadyIfDone();
        }
        return;
      }
      if (isFirestoreOfflineError(err)) {
        console.warn(`[subscribeToMdtDatabase] Transient Firestore error on ${path}; recovering listener.`);
        if (key) {
          readyKeys.add(key);
          markReadyIfDone();
        }
        retryCallbacks.get(handler)?.();
        return;
      }
      try {
        handleFirestoreError(err, OperationType.GET, path);
      } catch (wrapped) {
        onFatalError(wrapped);
      }
    };
    return handler;
  };

  function onSnapshot(
    target: DocumentReference<DocumentData>,
    onNext: (snap: DocumentSnapshot<DocumentData>) => void,
    onErr: (err: unknown) => void
  ): () => void;
  function onSnapshot(
    target: Query<DocumentData>,
    onNext: (snap: QuerySnapshot<DocumentData>) => void,
    onErr: (err: unknown) => void
  ): () => void;
  function onSnapshot(
    target: DocumentReference<DocumentData> | Query<DocumentData>,
    onNext:
      | ((snap: DocumentSnapshot<DocumentData>) => void)
      | ((snap: QuerySnapshot<DocumentData>) => void),
    onErr: (err: unknown) => void
  ): () => void {
    let activeUnsub: (() => void) | null = null;
    let listenerStopped = false;
    let retries = 0;

    const attach = () => {
      if (disposed || listenerStopped) return;
      if ('type' in target && target.type === 'document') {
        activeUnsub = firebaseOnSnapshot(
          target,
          onNext as (snap: DocumentSnapshot<DocumentData>) => void,
          onErr
        );
      } else {
        activeUnsub = firebaseOnSnapshot(
          target as Query<DocumentData>,
          onNext as (snap: QuerySnapshot<DocumentData>) => void,
          onErr
        );
      }
    };

    retryCallbacks.set(onErr, () => {
      if (disposed || listenerStopped || retries >= 3 || typeof window === 'undefined') {
        return;
      }
      retries += 1;
      const delayMs = 1500 * retries;
      const timerId = window.setTimeout(() => {
        if (disposed || listenerStopped) return;
        try {
          activeUnsub?.();
        } catch {
          // ignore
        }
        attach();
      }, delayMs);
      waveTimers.push(timerId);
    });

    attach();
    return () => {
      listenerStopped = true;
      try {
        activeUnsub?.();
      } catch {
        // ignore
      }
    };
  }

  unsubs.push(
    onSnapshot(
      doc(db, 'settings', 'main'),
      (snap) => {
        if (snap.exists()) {
          state.settings = {
            ...INITIAL_SEED_DATA.settings,
            ...(snap.data() as Partial<SystemSettings>),
          };
        }
        emit('settings');
      },
      onSnapError('settings/main', 'settings')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'provinces'), limit(150)),
      (snap) => {
        state.provinceDocs = snap.docs
          .map((d) => d.data() as ProvinceDoc)
          .sort((a, b) => a.order - b.order);
        emit('provinces');
      },
      onSnapError('provinces', 'provinces')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'jobs'), limit(200)),
      (snap) => {
        state.jobs = snap.docs
          .map((d) => d.data() as JobDefinition)
          .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
        emit('jobs');
      },
      onSnapError('jobs', 'jobs')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'policeRanks'), limit(150)),
      (snap) => {
        state.policeRanks = snap.docs
          .map((d) => d.data() as PoliceRank)
          .sort((a, b) => a.order - b.order);
        emit('policeRanks');
      },
      onSnapError('policeRanks', 'policeRanks')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'healthRanks'), limit(150)),
      (snap) => {
        state.healthRanks = snap.docs
          .map((d) => d.data() as HealthRank)
          .sort((a, b) => a.order - b.order);
        emit('healthRanks');
      },
      onSnapError('healthRanks', 'healthRanks')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'judgeRanks'), limit(150)),
      (snap) => {
        state.judgeRanks = snap.docs
          .map((d) => d.data() as JudgeRank)
          .sort((a, b) => a.order - b.order);
        emit('judgeRanks');
      },
      onSnapError('judgeRanks', 'judgeRanks')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'departments'), limit(150)),
      (snap) => {
        state.departments = snap.docs.map((d) => d.data() as Department);
        emit('departments');
      },
      onSnapError('departments', 'departments')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'healthDepartments'), limit(150)),
      (snap) => {
        state.healthDepartments = snap.docs.map((d) => d.data() as Department);
        emit('healthDepartments');
      },
      onSnapError('healthDepartments', 'healthDepartments')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'accounts'), limit(200)),
      (snap) => {
        state.accounts = snap.docs
          .map((d) => d.data() as UserAccount)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('accounts');
      },
      onSnapError('accounts', 'accounts')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'citizens'), orderBy('createdAt', 'desc'), limit(250)),
      (snap) => {
        state.citizens = snap.docs.map((d) => normalizeCitizenDoc(d.data() as Partial<Citizen>));
        emit('citizens');
      },
      onSnapError('citizens', 'citizens')
    )
  );

  scheduleWave(180, () => {
  unsubs.push(
    onSnapshot(
      query(collection(db, 'assets'), orderBy('addedAt', 'desc'), limit(250)),
      (snap) => {
        state.assets = snap.docs.map((d) => d.data() as CitizenAsset);
        emit('assets');
      },
      onSnapError('assets', 'assets')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'policeRoster'), limit(200)),
      (snap) => {
        state.policeRoster = snap.docs
          .map((d) => d.data() as PoliceOfficer)
          .sort((a, b) => a.hiredAt.localeCompare(b.hiredAt));
        emit('policeRoster');
      },
      onSnapError('policeRoster', 'policeRoster')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'healthRoster'), limit(200)),
      (snap) => {
        state.healthRoster = snap.docs
          .map((d) => d.data() as HealthOfficer)
          .sort((a, b) => a.hiredAt.localeCompare(b.hiredAt));
        emit('healthRoster');
      },
      onSnapError('healthRoster', 'healthRoster')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'records'), orderBy('createdAt', 'desc'), limit(200)),
      (snap) => {
        state.records = snap.docs.map((d) => d.data() as CriminalRecord);
        emit('records');
      },
      onSnapError('records', 'records')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'warrants'), orderBy('createdAt', 'desc'), limit(200)),
      (snap) => {
        state.warrants = snap.docs.map((d) => d.data() as Warrant);
        emit('warrants');
      },
      onSnapError('warrants', 'warrants')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'logs'), orderBy('timestamp', 'desc'), limit(200)),
      (snap) => {
        state.logs = snap.docs.map((d) => d.data() as OperationLog);
        emit('logs');
      },
      onSnapError('logs', 'logs')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'bankTransactions'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.bankTransactions = snap.docs.map((d) => d.data() as BankTransaction);
        emit('bankTransactions');
      },
      onSnapError('bankTransactions', 'bankTransactions')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'messages'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.messages = snap.docs
          .map((d) => d.data() as ChatMessage)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('messages');
      },
      onSnapError('messages', 'messages')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'chatGroups'), orderBy('updatedAt', 'desc'), limit(150)),
      (snap) => {
        state.chatGroups = snap.docs.map((d) => d.data() as ChatGroup);
        emit('chatGroups');
      },
      onSnapError('chatGroups', 'chatGroups')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'chatGroupMessages'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.chatGroupMessages = snap.docs
          .map((d) => d.data() as ChatGroupMessage)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('chatGroupMessages');
      },
      onSnapError('chatGroupMessages', 'chatGroupMessages')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'emergencyReports'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.emergencyReports = snap.docs.map((d) => d.data() as EmergencyReport);
        emit('emergencyReports');
      },
      onSnapError('emergencyReports', 'emergencyReports')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'healthReports'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.healthReports = snap.docs.map((d) => d.data() as HealthReport);
        emit('healthReports');
      },
      onSnapError('healthReports', 'healthReports')
    )
  );

  });

  scheduleWave(360, () => {
  unsubs.push(
    onSnapshot(
      query(collection(db, 'taghreedaProfiles'), limit(250)),
      (snap) => {
        state.taghreedaProfiles = snap.docs
          .map((d) => d.data() as SocialProfile)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('taghreedaProfiles');
      },
      onSnapError('taghreedaProfiles', 'taghreedaProfiles')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tweets'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.tweets = snap.docs.map((d) => d.data() as Tweet);
        emit('tweets');
      },
      onSnapError('tweets', 'tweets')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tweetLikes'), limit(300)),
      (snap) => {
        state.tweetLikes = snap.docs.map((d) => d.data() as SocialLike);
        emit('tweetLikes');
      },
      onSnapError('tweetLikes', 'tweetLikes')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'taghreedaFollows'), limit(300)),
      (snap) => {
        state.taghreedaFollows = snap.docs.map((d) => d.data() as SocialFollow);
        emit('taghreedaFollows');
      },
      onSnapError('taghreedaFollows', 'taghreedaFollows')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tikbookProfiles'), limit(250)),
      (snap) => {
        state.tikbookProfiles = snap.docs
          .map((d) => d.data() as SocialProfile)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('tikbookProfiles');
      },
      onSnapError('tikbookProfiles', 'tikbookProfiles')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tikbookVideos'), orderBy('createdAt', 'desc'), limit(120)),
      (snap) => {
        state.tikbookVideos = snap.docs.map((d) => d.data() as TikbookVideo);
        emit('tikbookVideos');
      },
      onSnapError('tikbookVideos', 'tikbookVideos')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tikbookLikes'), limit(300)),
      (snap) => {
        state.tikbookLikes = snap.docs.map((d) => d.data() as SocialLike);
        emit('tikbookLikes');
      },
      onSnapError('tikbookLikes', 'tikbookLikes')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tikbookFollows'), limit(300)),
      (snap) => {
        state.tikbookFollows = snap.docs.map((d) => d.data() as SocialFollow);
        emit('tikbookFollows');
      },
      onSnapError('tikbookFollows', 'tikbookFollows')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tweetComments'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.tweetComments = snap.docs
          .map((d) => d.data() as SocialComment)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('tweetComments');
      },
      onSnapError('tweetComments', 'tweetComments')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tikbookComments'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.tikbookComments = snap.docs
          .map((d) => d.data() as SocialComment)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('tikbookComments');
      },
      onSnapError('tikbookComments', 'tikbookComments')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tikbookCommentLikes'), limit(300)),
      (snap) => {
        state.tikbookCommentLikes = snap.docs.map((d) => d.data() as SocialLike);
        emit('tikbookCommentLikes');
      },
      onSnapError('tikbookCommentLikes', 'tikbookCommentLikes')
    )
  );

  });

  scheduleWave(540, () => {
  unsubs.push(
    onSnapshot(
      query(collection(db, 'gangs'), limit(150)),
      (snap) => {
        state.gangs = snap.docs
          .map((d) => d.data() as Gang)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('gangs');
      },
      onSnapError('gangs', 'gangs')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'gangRanks'), limit(200)),
      (snap) => {
        state.gangRanks = snap.docs
          .map((d) => d.data() as GangRank)
          .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
        emit('gangRanks');
      },
      onSnapError('gangRanks', 'gangRanks')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'gangMembers'), limit(250)),
      (snap) => {
        state.gangMembers = snap.docs
          .map((d) => d.data() as GangMember)
          .sort((a, b) => a.joinedAt.localeCompare(b.joinedAt));
        emit('gangMembers');
      },
      onSnapError('gangMembers', 'gangMembers')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'gangMessages'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.gangMessages = snap.docs
          .map((d) => d.data() as GangMessage)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('gangMessages');
      },
      onSnapError('gangMessages', 'gangMessages')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'gangAnnouncements'), orderBy('createdAt', 'desc'), limit(120)),
      (snap) => {
        state.gangAnnouncements = snap.docs.map((d) => d.data() as GangAnnouncement);
        emit('gangAnnouncements');
      },
      onSnapError('gangAnnouncements', 'gangAnnouncements')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'gangSupervisors'), limit(150)),
      (snap) => {
        state.gangSupervisors = snap.docs
          .map((d) => d.data() as GangSupervisor)
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        emit('gangSupervisors');
      },
      onSnapError('gangSupervisors', 'gangSupervisors')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'gangBroadcastLogs'), orderBy('createdAt', 'desc'), limit(120)),
      (snap) => {
        state.gangBroadcastLogs = snap.docs.map((d) => d.data() as GangBroadcastLog);
        emit('gangBroadcastLogs');
      },
      onSnapError('gangBroadcastLogs', 'gangBroadcastLogs')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'turfZones'), limit(200)),
      (snap) => {
        state.turfZones = snap.docs
          .map((d) => d.data() as TurfZone)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        emit('turfZones');
      },
      onSnapError('turfZones', 'turfZones')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'darkWebPosts'), orderBy('createdAt', 'desc'), limit(120)),
      (snap) => {
        state.darkWebPosts = snap.docs.map((d) => d.data() as DarkWebPost);
        emit('darkWebPosts');
      },
      onSnapError('darkWebPosts', 'darkWebPosts')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'darkWebComments'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.darkWebComments = snap.docs
          .map((d) => d.data() as DarkWebComment)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('darkWebComments');
      },
      onSnapError('darkWebComments', 'darkWebComments')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'darkWebReactions'), limit(300)),
      (snap) => {
        state.darkWebReactions = snap.docs.map((d) => d.data() as DarkWebReaction);
        emit('darkWebReactions');
      },
      onSnapError('darkWebReactions', 'darkWebReactions')
    )
  );

  });

  scheduleWave(720, () => {
  unsubs.push(
    onSnapshot(
      query(collection(db, 'entityAccounts'), limit(150)),
      (snap) => {
        state.entityAccounts = snap.docs
          .map((d) => d.data() as EntityAccount)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('entityAccounts');
      },
      onSnapError('entityAccounts', 'entityAccounts')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'entityTransactions'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.entityTransactions = snap.docs.map((d) => d.data() as EntityTransaction);
        emit('entityTransactions');
      },
      onSnapError('entityTransactions', 'entityTransactions')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'chatPresence'), limit(250)),
      (snap) => {
        state.chatPresence = snap.docs.map((d) => d.data() as CitizenPresence);
        emit('chatPresence');
      },
      onSnapError('chatPresence', 'chatPresence')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tikbookLiveStreams'), limit(150)),
      (snap) => {
        state.tikbookLiveStreams = snap.docs
          .map((d) => d.data() as TikbookLiveStream)
          .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
        emit('tikbookLiveStreams');
      },
      onSnapError('tikbookLiveStreams', 'tikbookLiveStreams')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tikbookLiveMessages'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.tikbookLiveMessages = snap.docs
          .map((d) => d.data() as TikbookLiveMessage)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('tikbookLiveMessages');
      },
      onSnapError('tikbookLiveMessages', 'tikbookLiveMessages')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tikbookLiveSpeechLogs'), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        state.tikbookLiveSpeechLogs = snap.docs.map((d) => d.data() as TikbookLiveSpeechLog);
        emit('tikbookLiveSpeechLogs');
      },
      onSnapError('tikbookLiveSpeechLogs', 'tikbookLiveSpeechLogs')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tikbookLiveGiftRecords'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.tikbookLiveGiftRecords = snap.docs.map((d) => d.data() as TikbookLiveGiftRecord);
        emit('tikbookLiveGiftRecords');
      },
      onSnapError('tikbookLiveGiftRecords', 'tikbookLiveGiftRecords')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tikbookLiveBans'), limit(200)),
      (snap) => {
        state.tikbookLiveBans = snap.docs
          .map((d) => d.data() as TikbookLiveBan)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        emit('tikbookLiveBans');
      },
      onSnapError('tikbookLiveBans', 'tikbookLiveBans')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tikbookLiveViewers'), limit(250)),
      (snap) => {
        state.tikbookLiveViewers = snap.docs.map((d) => d.data() as TikbookLiveViewer);
        emit('tikbookLiveViewers');
      },
      onSnapError('tikbookLiveViewers', 'tikbookLiveViewers')
    )
  );

  });

  scheduleWave(900, () => {
  unsubs.push(
    onSnapshot(
      query(collection(db, 'mapPins'), limit(250)),
      (snap) => {
        state.mapPins = snap.docs
          .map((d) => d.data() as MapPin)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('mapPins');
      },
      onSnapError('mapPins', 'mapPins')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'ministryAnnouncements'), orderBy('createdAt', 'desc'), limit(120)),
      (snap) => {
        state.ministryAnnouncements = snap.docs.map((d) => d.data() as MinistryAnnouncement);
        emit('ministryAnnouncements');
      },
      onSnapError('ministryAnnouncements', 'ministryAnnouncements')
    )
  );

  unsubs.push(
    onSnapshot(
      doc(db, 'cryptoSettings', 'main'),
      (snap) => {
        if (snap.exists()) {
          state.cryptoSettings = {
            ...INITIAL_SEED_DATA.cryptoSettings,
            ...(snap.data() as Partial<CryptoMarketSettings>),
          };
        }
        emit('cryptoSettings');
      },
      onSnapError('cryptoSettings/main', 'cryptoSettings')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'cryptoAssets'), limit(100)),
      (snap) => {
        const docs = snap.docs.map((d) => d.data() as CryptoAsset);
        state.cryptoAssets =
          docs.length > 0
            ? docs.sort((a, b) => a.id.localeCompare(b.id))
            : [...INITIAL_SEED_DATA.cryptoAssets];
        emit('cryptoAssets');
      },
      onSnapError('cryptoAssets', 'cryptoAssets')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'cryptoHoldings'), limit(250)),
      (snap) => {
        state.cryptoHoldings = snap.docs.map((d) => d.data() as CryptoHolding);
        emit('cryptoHoldings');
      },
      onSnapError('cryptoHoldings', 'cryptoHoldings')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'cryptoNews'), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        state.cryptoNews = snap.docs.map((d) => d.data() as CryptoNewsItem);
        emit('cryptoNews');
      },
      onSnapError('cryptoNews', 'cryptoNews')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'cryptoTransactions'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.cryptoTransactions = snap.docs.map((d) => d.data() as CryptoTransaction);
        emit('cryptoTransactions');
      },
      onSnapError('cryptoTransactions', 'cryptoTransactions')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'marketListings'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.marketListings = snap.docs.map((d) => d.data() as MarketListing);
        emit('marketListings');
      },
      onSnapError('marketListings', 'marketListings')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'cityBills'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.cityBills = snap.docs.map((d) => d.data() as CityBill);
        emit('cityBills');
      },
      onSnapError('cityBills', 'cityBills')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'jobApplications'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.jobApplications = snap.docs.map((d) => d.data() as JobApplication);
        emit('jobApplications');
      },
      onSnapError('jobApplications', 'jobApplications')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'rideRequests'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        state.rideRequests = snap.docs.map((d) => d.data() as RideRequest);
        emit('rideRequests');
      },
      onSnapError('rideRequests', 'rideRequests')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'taxiDriverApplications'), orderBy('updatedAt', 'desc'), limit(150)),
      (snap) => {
        state.taxiDriverApplications = snap.docs.map((d) => d.data() as TaxiDriverApplication);
        emit('taxiDriverApplications');
      },
      onSnapError('taxiDriverApplications', 'taxiDriverApplications')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'citizenNotes'), limit(250)),
      (snap) => {
        state.citizenNotes = snap.docs
          .map((d) => d.data() as CitizenNote)
          .filter((n) => !String(n.id).startsWith('sys_cyber_'))
          .sort((a, b) => {
            if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
            return b.updatedAt.localeCompare(a.updatedAt);
          });
        emit('citizenNotes');
      },
      onSnapError('citizenNotes', 'citizenNotes')
    )
  );

  });

  return () => {
    disposed = true;
    waveTimers.forEach((t) => window.clearTimeout(t));
    if (readyFallbackTimer !== null) {
      window.clearTimeout(readyFallbackTimer);
    }
    unsubs.forEach((u) => u());
  };
}

// Atomic Single & Multi-Document Mutations
export async function fsAppendLog(log: OperationLog): Promise<void> {
  try {
    await setDoc(doc(db, 'logs', log.id), sanitizeLog(log));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `logs/${log.id}`);
  }
}

export async function fsUpdateSettings(
  settings: SystemSettings,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    { type: 'set', col: 'settings', id: 'main', data: sanitizeSettings(settings) },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsCreateCitizen(citizen: Citizen, log: OperationLog): Promise<void> {
  await commitBatchOps([
    { type: 'set', col: 'citizens', id: citizen.id, data: sanitizeCitizen(citizen) },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

export async function fsUpdateCitizen(
  citizenId: string,
  updates: Partial<
    Pick<
      Citizen,
      | 'firstName'
      | 'secondName'
      | 'age'
      | 'province'
      | 'generalStatus'
      | 'password'
      | 'balance'
      | 'mdtInstalled'
      | 'avatarUrl'
      | 'wallpaperId'
      | 'installedApps'
      | 'jobId'
      | 'jobTitle'
      | 'phonePin'
      | 'phoneTheme'
      | 'phoneLanguage'
      | 'phoneSetupCompleted'
      | 'soundNotificationsEnabled'
      | 'isJailed'
      | 'jailReason'
      | 'jailDurationMinutes'
      | 'jailedAt'
      | 'jailEndsAt'
      | 'jailedBy'
      | 'jailedByAgency'
    >
  >,
  log?: OperationLog,
  syncedAccountIds?: string[],
  syncedFullName?: string
): Promise<void> {
  const sanitized: Record<string, unknown> = {};
  if (updates.firstName !== undefined) sanitized.firstName = clampStr(updates.firstName, 80);
  if (updates.secondName !== undefined) sanitized.secondName = clampStr(updates.secondName, 80);
  if (updates.age !== undefined) sanitized.age = Math.max(1, Math.min(150, Number(updates.age) || 18));
  if (updates.province !== undefined) sanitized.province = clampStr(updates.province, 80);
  if (updates.generalStatus !== undefined) sanitized.generalStatus = updates.generalStatus;
  if (updates.password !== undefined && updates.password.trim()) {
    sanitized.password = clampStr(updates.password.trim(), 120);
  }
  if (updates.balance !== undefined)
    sanitized.balance = Math.max(0, Math.min(10000000000, Number(updates.balance) || 0));
  if (updates.mdtInstalled !== undefined) sanitized.mdtInstalled = Boolean(updates.mdtInstalled);
  if (updates.avatarUrl !== undefined) sanitized.avatarUrl = clampStr(updates.avatarUrl, 64500);
  if (updates.wallpaperId !== undefined) sanitized.wallpaperId = clampStr(updates.wallpaperId, 40);
  if (updates.installedApps !== undefined) {
    sanitized.installedApps = sanitizeInstalledApps(updates.installedApps, updates.mdtInstalled);
  }
  if (updates.jobId !== undefined) {
    sanitized.jobId = clampStr(updates.jobId, 64);
  }
  if (updates.jobTitle !== undefined) {
    sanitized.jobTitle = clampStr(updates.jobTitle.trim() || DEFAULT_JOB_TITLE, 120);
  }
  if (updates.phonePin !== undefined) {
    sanitized.phonePin = clampStr(updates.phonePin, 10);
  }
  if (updates.phoneTheme === 'dark' || updates.phoneTheme === 'light') {
    sanitized.phoneTheme = updates.phoneTheme;
  }
  if (updates.phoneLanguage === 'ar' || updates.phoneLanguage === 'en') {
    sanitized.phoneLanguage = updates.phoneLanguage;
  }
  if (updates.phoneSetupCompleted !== undefined) {
    sanitized.phoneSetupCompleted = Boolean(updates.phoneSetupCompleted);
  }
  if (updates.soundNotificationsEnabled !== undefined) {
    sanitized.soundNotificationsEnabled = Boolean(updates.soundNotificationsEnabled);
  }
  if (updates.isJailed !== undefined) {
    sanitized.isJailed = Boolean(updates.isJailed);
  }
  if (updates.jailReason !== undefined) {
    sanitized.jailReason = clampStr(updates.jailReason, 400);
  }
  if (updates.jailDurationMinutes !== undefined) {
    sanitized.jailDurationMinutes = Math.max(0, Math.min(525600, Math.round(Number(updates.jailDurationMinutes) || 0)));
  }
  if (updates.jailedAt !== undefined) {
    sanitized.jailedAt = clampStr(updates.jailedAt, 64);
  }
  if (updates.jailEndsAt !== undefined) {
    sanitized.jailEndsAt = clampStr(updates.jailEndsAt, 64);
  }
  if (updates.jailedBy !== undefined) {
    sanitized.jailedBy = clampStr(updates.jailedBy, 120);
  }
  if (
    updates.jailedByAgency === 'justice' ||
    updates.jailedByAgency === 'admin' ||
    updates.jailedByAgency === ''
  ) {
    sanitized.jailedByAgency = updates.jailedByAgency;
  }

  const ops: BatchOp[] = [{ type: 'update', col: 'citizens', id: citizenId, data: sanitized }];

  const accountSyncData: Record<string, unknown> = {};
  if (updates.password !== undefined && updates.password.trim()) {
    accountSyncData.password = clampStr(updates.password.trim(), 120);
  }
  if (syncedFullName !== undefined && syncedFullName.trim()) {
    accountSyncData.fullName = clampStr(syncedFullName.trim(), 120);
  }
  if (syncedAccountIds && syncedAccountIds.length > 0 && Object.keys(accountSyncData).length > 0) {
    syncedAccountIds.forEach((accId) => {
      ops.push({ type: 'update', col: 'accounts', id: accId, data: accountSyncData });
    });
  }

  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsDeleteCitizenCascade(
  citizenId: string,
  recordIds: string[],
  warrantIds: string[],
  assetIds: string[],
  officerIds: string[],
  healthOfficerIds: string[],
  healthReportIds: string[],
  affectedAccounts: UserAccount[],
  log: OperationLog,
  gangMemberIds: string[] = [],
  chatGroupUpdates: { groupId: string; nextMemberIds: string[] }[] = [],
  deletedChatGroupIds: string[] = [],
  deletedChatGroupMessageIds: string[] = [],
  gangSupervisorId?: string
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'citizens', id: citizenId }];
  recordIds.forEach((id) => ops.push({ type: 'delete', col: 'records', id }));
  warrantIds.forEach((id) => ops.push({ type: 'delete', col: 'warrants', id }));
  assetIds.forEach((id) => ops.push({ type: 'delete', col: 'assets', id }));
  officerIds.forEach((id) => ops.push({ type: 'delete', col: 'policeRoster', id }));
  healthOfficerIds.forEach((id) => ops.push({ type: 'delete', col: 'healthRoster', id }));
  healthReportIds.forEach((id) => ops.push({ type: 'delete', col: 'healthReports', id }));
  gangMemberIds.forEach((id) => ops.push({ type: 'delete', col: 'gangMembers', id }));
  if (gangSupervisorId) {
    ops.push({ type: 'delete', col: 'gangSupervisors', id: gangSupervisorId });
  }
  chatGroupUpdates.forEach(({ groupId, nextMemberIds }) => {
    if (nextMemberIds.length > 0) {
      ops.push({
        type: 'update',
        col: 'chatGroups',
        id: groupId,
        data: { memberIds: nextMemberIds.slice(0, 5), updatedAt: new Date().toISOString() },
      });
    }
  });
  deletedChatGroupIds.forEach((id) => ops.push({ type: 'delete', col: 'chatGroups', id }));
  deletedChatGroupMessageIds.forEach((id) =>
    ops.push({ type: 'delete', col: 'chatGroupMessages', id })
  );
  affectedAccounts.forEach((acc) => {
    const cleaned = sanitizeAccount({ ...acc, citizenId: undefined });
    ops.push({ type: 'set', col: 'accounts', id: acc.id, data: cleaned });
  });
  ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

// Smartphone Bank Atomic Operations
export async function fsBankTransfer(
  senderId: string,
  senderNextBalance: number,
  recipientId: string,
  recipientNextBalance: number,
  tx: BankTransaction
): Promise<void> {
  await commitBatchOps([
    {
      type: 'update',
      col: 'citizens',
      id: senderId,
      data: { balance: Math.max(0, Math.min(10000000000, Number(senderNextBalance) || 0)) },
    },
    {
      type: 'update',
      col: 'citizens',
      id: recipientId,
      data: { balance: Math.max(0, Math.min(10000000000, Number(recipientNextBalance) || 0)) },
    },
    { type: 'set', col: 'bankTransactions', id: tx.id, data: sanitizeBankTx(tx) },
  ]);
}

export async function fsAdminAdjustBalance(
  targetCitizenId: string,
  nextBalance: number,
  tx: BankTransaction | null,
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    {
      type: 'update',
      col: 'citizens',
      id: targetCitizenId,
      data: { balance: Math.max(0, Math.min(10000000000, Number(nextBalance) || 0)) },
    },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ];
  if (tx) {
    ops.push({ type: 'set', col: 'bankTransactions', id: tx.id, data: sanitizeBankTx(tx) });
  }
  await commitBatchOps(ops);
}

export async function fsAdminBatchSalary(
  updates: { citizenId: string; nextBalance: number; tx: BankTransaction }[],
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [];
  updates.forEach(({ citizenId, nextBalance, tx }) => {
    ops.push({
      type: 'update',
      col: 'citizens',
      id: citizenId,
      data: { balance: Math.max(0, Math.min(10000000000, Number(nextBalance) || 0)) },
    });
    ops.push({ type: 'set', col: 'bankTransactions', id: tx.id, data: sanitizeBankTx(tx) });
  });
  ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

// Smartphone Messages
export async function fsSendMessage(msg: ChatMessage): Promise<void> {
  try {
    await setDoc(doc(db, 'messages', msg.id), sanitizeChatMessage(msg));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `messages/${msg.id}`);
  }
}

export async function fsDeleteChatMessage(msgId: string, deletedByName: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'messages', msgId), {
      text: 'قام بحذف رسالته',
      isDeleted: true,
      deletedAt: new Date().toISOString(),
      deletedBy: clampStr(deletedByName, 120),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `messages/${msgId}`);
  }
}

export async function fsEditChatMessage(msgId: string, nextText: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'messages', msgId), {
      text: clampStr(nextText.trim(), 1000),
      isEdited: true,
      editedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `messages/${msgId}`);
  }
}

export async function fsToggleChatReaction(
  msgId: string,
  nextReactions: Record<string, string>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'messages', msgId), {
      reactions: sanitizeMessageReactions(nextReactions) ?? {},
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `messages/${msgId}`);
  }
}

export async function fsCreateChatGroup(group: ChatGroup): Promise<void> {
  try {
    await setDoc(doc(db, 'chatGroups', group.id), sanitizeChatGroup(group));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `chatGroups/${group.id}`);
  }
}

export async function fsLeaveChatGroup(
  groupId: string,
  remainingMemberIds: string[],
  groupMsgIdsToDelete: string[] = []
): Promise<void> {
  if (remainingMemberIds.length === 0) {
    const ops: BatchOp[] = [{ type: 'delete', col: 'chatGroups', id: groupId }];
    groupMsgIdsToDelete.forEach((id) =>
      ops.push({ type: 'delete', col: 'chatGroupMessages', id })
    );
    await commitBatchOps(ops);
    return;
  }
  try {
    await updateDoc(doc(db, 'chatGroups', groupId), {
      memberIds: remainingMemberIds.slice(0, 5),
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chatGroups/${groupId}`);
  }
}

export async function fsSendGroupMessage(msg: ChatGroupMessage): Promise<void> {
  await commitBatchOps([
    { type: 'set', col: 'chatGroupMessages', id: msg.id, data: sanitizeChatGroupMessage(msg) },
    {
      type: 'update',
      col: 'chatGroups',
      id: msg.groupId,
      data: { updatedAt: clampStr(msg.createdAt, 64) },
    },
  ]);
}

export async function fsDeleteGroupMessage(msgId: string, deletedByName: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'chatGroupMessages', msgId), {
      text: 'قام بحذف رسالته',
      isDeleted: true,
      deletedAt: new Date().toISOString(),
      deletedBy: clampStr(deletedByName, 120),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chatGroupMessages/${msgId}`);
  }
}

export async function fsEditGroupMessage(msgId: string, nextText: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'chatGroupMessages', msgId), {
      text: clampStr(nextText.trim(), 1000),
      isEdited: true,
      editedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chatGroupMessages/${msgId}`);
  }
}

export async function fsToggleGroupReaction(
  msgId: string,
  nextReactions: Record<string, string>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'chatGroupMessages', msgId), {
      reactions: sanitizeMessageReactions(nextReactions) ?? {},
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chatGroupMessages/${msgId}`);
  }
}

export async function fsUpdateChatPresence(presence: CitizenPresence): Promise<void> {
  try {
    await setDoc(doc(db, 'chatPresence', presence.citizenId), sanitizeCitizenPresence(presence));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `chatPresence/${presence.citizenId}`);
  }
}

// 911 Emergency Reports
export async function fsCreateEmergencyReport(
  report: EmergencyReport,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    { type: 'set', col: 'emergencyReports', id: report.id, data: sanitizeEmergencyReport(report) },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsUpdateEmergencyReportStatus(
  reportId: string,
  updates: {
    status: EmergencyReport['status'];
    acceptedBy?: string;
    acceptedAt?: string;
    closedBy?: string;
    closedAt?: string;
  },
  log: OperationLog
): Promise<void> {
  const cleanUpdates: Record<string, unknown> = { status: updates.status };
  if (updates.acceptedBy !== undefined) cleanUpdates.acceptedBy = clampStr(updates.acceptedBy, 120);
  if (updates.acceptedAt !== undefined) cleanUpdates.acceptedAt = clampStr(updates.acceptedAt, 64);
  if (updates.closedBy !== undefined) cleanUpdates.closedBy = clampStr(updates.closedBy, 120);
  if (updates.closedAt !== undefined) cleanUpdates.closedAt = clampStr(updates.closedAt, 64);

  await commitBatchOps([
    { type: 'update', col: 'emergencyReports', id: reportId, data: cleanUpdates },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

// Health Reports
export async function fsCreateHealthReport(
  report: HealthReport,
  log: OperationLog
): Promise<void> {
  await commitBatchOps([
    { type: 'set', col: 'healthReports', id: report.id, data: sanitizeHealthReport(report) },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

export async function fsDeleteHealthReport(
  reportId: string,
  log: OperationLog
): Promise<void> {
  await commitBatchOps([
    { type: 'delete', col: 'healthReports', id: reportId },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

// Citizen Assets
export async function fsAddAsset(asset: CitizenAsset, log: OperationLog): Promise<void> {
  await commitBatchOps([
    { type: 'set', col: 'assets', id: asset.id, data: sanitizeAsset(asset) },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

export async function fsUpdateAsset(
  assetId: string,
  updates: Pick<CitizenAsset, 'type' | 'name' | 'notes'>,
  log: OperationLog
): Promise<void> {
  await commitBatchOps([
    {
      type: 'update',
      col: 'assets',
      id: assetId,
      data: {
        type: updates.type,
        name: clampStr(updates.name, 160),
        notes: clampStr(updates.notes ?? '', 500),
      },
    },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

export async function fsDeleteAsset(assetId: string, log: OperationLog): Promise<void> {
  await commitBatchOps([
    { type: 'delete', col: 'assets', id: assetId },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

export async function fsCreateRecordWithStatus(
  record: CriminalRecord,
  citizenId: string,
  generalStatus: CitizenStatus,
  log: OperationLog
): Promise<void> {
  await commitBatchOps([
    { type: 'set', col: 'records', id: record.id, data: sanitizeRecord(record) },
    { type: 'update', col: 'citizens', id: citizenId, data: { generalStatus } },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

export async function fsUpdateRecordStatus(
  recordId: string,
  status: RecordStatus,
  citizenId: string | null,
  generalStatus: CitizenStatus | null,
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'update', col: 'records', id: recordId, data: { status } }];
  if (citizenId && generalStatus) {
    ops.push({ type: 'update', col: 'citizens', id: citizenId, data: { generalStatus } });
  }
  ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsDeleteRecord(
  recordId: string,
  citizenId: string | null,
  generalStatus: CitizenStatus | null,
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'records', id: recordId }];
  if (citizenId && generalStatus) {
    ops.push({ type: 'update', col: 'citizens', id: citizenId, data: { generalStatus } });
  }
  ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsCreateWarrantWithStatus(
  warrant: Warrant,
  citizenId: string,
  generalStatus: CitizenStatus,
  log: OperationLog
): Promise<void> {
  await commitBatchOps([
    { type: 'set', col: 'warrants', id: warrant.id, data: sanitizeWarrant(warrant) },
    { type: 'update', col: 'citizens', id: citizenId, data: { generalStatus } },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

export async function fsUpdateWarrantStatus(
  warrantId: string,
  status: WarrantStatus,
  resolvedAt: string,
  resolvedBy: string,
  citizenId: string | null,
  generalStatus: CitizenStatus | null,
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    {
      type: 'update',
      col: 'warrants',
      id: warrantId,
      data: {
        status,
        resolvedAt: clampStr(resolvedAt, 64),
        resolvedBy: clampStr(resolvedBy, 120),
      },
    },
  ];
  if (citizenId && generalStatus) {
    ops.push({ type: 'update', col: 'citizens', id: citizenId, data: { generalStatus } });
  }
  ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

// Police Roster & Departments
export async function fsHireOfficer(
  officer: PoliceOfficer,
  newAccount: UserAccount | null,
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    { type: 'set', col: 'policeRoster', id: officer.id, data: sanitizeOfficer(officer) },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ];
  if (newAccount) {
    ops.push({ type: 'set', col: 'accounts', id: newAccount.id, data: sanitizeAccount(newAccount) });
  }
  await commitBatchOps(ops);
}

export async function fsUpdateOfficer(
  officerId: string,
  updates: Partial<Omit<PoliceOfficer, 'id' | 'citizenId' | 'hiredAt'>>,
  syncedAccountIds: string[],
  newRankId: string | undefined,
  log: OperationLog
): Promise<void> {
  const officerUpdates: Record<string, unknown> = {};
  if (updates.status !== undefined) officerUpdates.status = updates.status;
  if (updates.rankId !== undefined) officerUpdates.rankId = clampStr(updates.rankId, 64);
  if (updates.position !== undefined) officerUpdates.position = clampStr(updates.position, 120);
  if (updates.departmentId !== undefined) officerUpdates.departmentId = clampStr(updates.departmentId, 64);
  if (updates.unit !== undefined) officerUpdates.unit = clampStr(updates.unit, 32);
  if (updates.points !== undefined)
    officerUpdates.points = Math.max(-100000, Math.min(1000000, Number(updates.points) || 0));
  if (updates.specialties !== undefined)
    officerUpdates.specialties = updates.specialties.slice(0, 10);
  if (updates.warnings !== undefined) officerUpdates.warnings = updates.warnings;
  if (updates.comments !== undefined) officerUpdates.comments = clampStr(updates.comments, 500);

  const ops: BatchOp[] = [
    { type: 'update', col: 'policeRoster', id: officerId, data: officerUpdates },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ];
  if (newRankId) {
    syncedAccountIds.forEach((accId) => {
      ops.push({
        type: 'update',
        col: 'accounts',
        id: accId,
        data: { rankId: clampStr(newRankId, 64) },
      });
    });
  }
  await commitBatchOps(ops);
}

export async function fsFireOfficer(
  officerId: string,
  accountIdsToDelete: string[],
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'policeRoster', id: officerId }];
  accountIdsToDelete.forEach((accId) => ops.push({ type: 'delete', col: 'accounts', id: accId }));
  ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsSaveDepartment(
  dept: Department,
  isNew: boolean,
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    isNew
      ? { type: 'set', col: 'departments', id: dept.id, data: sanitizeDepartment(dept) }
      : {
          type: 'update',
          col: 'departments',
          id: dept.id,
          data: {
            code: clampStr(dept.code, 24),
            name: clampStr(dept.name, 120),
            description: clampStr(dept.description ?? '', 500),
          },
        },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ];
  await commitBatchOps(ops);
}

export async function fsDeleteDepartment(deptId: string, log: OperationLog): Promise<void> {
  await commitBatchOps([
    { type: 'delete', col: 'departments', id: deptId },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

// Health Roster & Departments
export async function fsHireHealthOfficer(
  officer: HealthOfficer,
  newAccount: UserAccount | null,
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    { type: 'set', col: 'healthRoster', id: officer.id, data: sanitizeHealthOfficer(officer) },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ];
  if (newAccount) {
    ops.push({ type: 'set', col: 'accounts', id: newAccount.id, data: sanitizeAccount(newAccount) });
  }
  await commitBatchOps(ops);
}

export async function fsUpdateHealthOfficer(
  officerId: string,
  updates: Partial<Omit<HealthOfficer, 'id' | 'citizenId' | 'hiredAt'>>,
  syncedAccountIds: string[],
  newRankId: string | undefined,
  log: OperationLog
): Promise<void> {
  const officerUpdates: Record<string, unknown> = {};
  if (updates.status !== undefined) officerUpdates.status = updates.status;
  if (updates.rankId !== undefined) officerUpdates.rankId = clampStr(updates.rankId, 64);
  if (updates.position !== undefined) officerUpdates.position = clampStr(updates.position, 120);
  if (updates.departmentId !== undefined) officerUpdates.departmentId = clampStr(updates.departmentId, 64);
  if (updates.unit !== undefined) officerUpdates.unit = clampStr(updates.unit, 32);
  if (updates.points !== undefined)
    officerUpdates.points = Math.max(-100000, Math.min(1000000, Number(updates.points) || 0));
  if (updates.specialties !== undefined)
    officerUpdates.specialties = updates.specialties
      .slice(0, 10)
      .map((s) => clampStr(s, 60))
      .filter(Boolean);
  if (updates.warnings !== undefined) officerUpdates.warnings = updates.warnings;
  if (updates.comments !== undefined) officerUpdates.comments = clampStr(updates.comments, 500);

  const ops: BatchOp[] = [
    { type: 'update', col: 'healthRoster', id: officerId, data: officerUpdates },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ];
  if (newRankId) {
    syncedAccountIds.forEach((accId) => {
      ops.push({
        type: 'update',
        col: 'accounts',
        id: accId,
        data: { rankId: clampStr(newRankId, 64) },
      });
    });
  }
  await commitBatchOps(ops);
}

export async function fsFireHealthOfficer(
  officerId: string,
  accountIdsToDelete: string[],
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'healthRoster', id: officerId }];
  accountIdsToDelete.forEach((accId) => ops.push({ type: 'delete', col: 'accounts', id: accId }));
  ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsSaveHealthDepartment(
  dept: Department,
  isNew: boolean,
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    isNew
      ? { type: 'set', col: 'healthDepartments', id: dept.id, data: sanitizeDepartment(dept) }
      : {
          type: 'update',
          col: 'healthDepartments',
          id: dept.id,
          data: {
            code: clampStr(dept.code, 24),
            name: clampStr(dept.name, 120),
            description: clampStr(dept.description ?? '', 500),
          },
        },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ];
  await commitBatchOps(ops);
}

export async function fsDeleteHealthDepartment(deptId: string, log: OperationLog): Promise<void> {
  await commitBatchOps([
    { type: 'delete', col: 'healthDepartments', id: deptId },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

export async function fsImportCsvBatch(
  newCitizens: Citizen[],
  rosterUpserts: { officer: PoliceOfficer; isNew: boolean }[],
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [];
  newCitizens.forEach((c) =>
    ops.push({ type: 'set', col: 'citizens', id: c.id, data: sanitizeCitizen(c) })
  );
  rosterUpserts.forEach(({ officer, isNew }) => {
    if (isNew) {
      ops.push({ type: 'set', col: 'policeRoster', id: officer.id, data: sanitizeOfficer(officer) });
    } else {
      ops.push({
        type: 'update',
        col: 'policeRoster',
        id: officer.id,
        data: {
          status: officer.status,
          rankId: clampStr(officer.rankId, 64),
          position: clampStr(officer.position, 120),
          departmentId: clampStr(officer.departmentId, 64),
          unit: clampStr(officer.unit, 32),
          points: Math.max(-100000, Math.min(1000000, Number(officer.points) || 0)),
          specialties: officer.specialties.slice(0, 10),
          warnings: officer.warnings,
          comments: clampStr(officer.comments, 500),
        },
      });
    }
  });
  ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsImportHealthCsvBatch(
  newCitizens: Citizen[],
  rosterUpserts: { officer: HealthOfficer; isNew: boolean }[],
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [];
  newCitizens.forEach((c) =>
    ops.push({ type: 'set', col: 'citizens', id: c.id, data: sanitizeCitizen(c) })
  );
  rosterUpserts.forEach(({ officer, isNew }) => {
    if (isNew) {
      ops.push({
        type: 'set',
        col: 'healthRoster',
        id: officer.id,
        data: sanitizeHealthOfficer(officer),
      });
    } else {
      ops.push({
        type: 'update',
        col: 'healthRoster',
        id: officer.id,
        data: {
          status: officer.status,
          rankId: clampStr(officer.rankId, 64),
          position: clampStr(officer.position, 120),
          departmentId: clampStr(officer.departmentId, 64),
          unit: clampStr(officer.unit, 32),
          points: Math.max(-100000, Math.min(1000000, Number(officer.points) || 0)),
          specialties: officer.specialties.slice(0, 10),
          warnings: officer.warnings,
          comments: clampStr(officer.comments, 500),
        },
      });
    }
  });
  ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

// Ranks CRUD
export async function fsSavePoliceRank(
  rank: PoliceRank,
  isNew: boolean,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    isNew
      ? { type: 'set', col: 'policeRanks', id: rank.id, data: sanitizePoliceRank(rank) }
      : {
          type: 'update',
          col: 'policeRanks',
          id: rank.id,
          data: { name: clampStr(rank.name, 120), order: rank.order },
        },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsReorderPoliceRanks(ranks: PoliceRank[]): Promise<void> {
  const ops: BatchOp[] = ranks.map((r) => ({
    type: 'update',
    col: 'policeRanks',
    id: r.id,
    data: { order: r.order },
  }));
  await commitBatchOps(ops);
}

export async function fsDeletePoliceRank(
  rankId: string,
  remainingRanks: PoliceRank[]
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'policeRanks', id: rankId }];
  remainingRanks.forEach((r, idx) =>
    ops.push({ type: 'update', col: 'policeRanks', id: r.id, data: { order: idx + 1 } })
  );
  await commitBatchOps(ops);
}

export async function fsSaveHealthRank(
  rank: HealthRank,
  isNew: boolean,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    isNew
      ? { type: 'set', col: 'healthRanks', id: rank.id, data: sanitizeHealthRank(rank) }
      : {
          type: 'update',
          col: 'healthRanks',
          id: rank.id,
          data: { name: clampStr(rank.name, 120), order: rank.order },
        },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsReorderHealthRanks(ranks: HealthRank[]): Promise<void> {
  const ops: BatchOp[] = ranks.map((r) => ({
    type: 'update',
    col: 'healthRanks',
    id: r.id,
    data: { order: r.order },
  }));
  await commitBatchOps(ops);
}

export async function fsDeleteHealthRank(
  rankId: string,
  remainingRanks: HealthRank[]
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'healthRanks', id: rankId }];
  remainingRanks.forEach((r, idx) =>
    ops.push({ type: 'update', col: 'healthRanks', id: r.id, data: { order: idx + 1 } })
  );
  await commitBatchOps(ops);
}

export async function fsSaveJudgeRank(
  rank: JudgeRank,
  isNew: boolean,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    isNew
      ? { type: 'set', col: 'judgeRanks', id: rank.id, data: sanitizeJudgeRank(rank) }
      : {
          type: 'update',
          col: 'judgeRanks',
          id: rank.id,
          data: {
            name: clampStr(rank.name, 120),
            permissions: sanitizeJudgeRank(rank).permissions,
          },
        },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsDeleteJudgeRank(rankId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'judgeRanks', rankId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `judgeRanks/${rankId}`);
  }
}

export async function fsSaveAccount(
  account: UserAccount,
  isNew: boolean,
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    isNew
      ? { type: 'set', col: 'accounts', id: account.id, data: sanitizeAccount(account) }
      : {
          type: 'update',
          col: 'accounts',
          id: account.id,
          data: {
            fullName: clampStr(account.fullName, 120),
            username: clampStr(account.username, 80),
            password: clampStr(account.password, 120),
            agency: account.agency,
            rankId: clampStr(account.rankId, 64),
            active: Boolean(account.active),
            canManageCitizens: Boolean(account.canManageCitizens),
            ...(account.citizenId ? { citizenId: clampStr(account.citizenId, 64) } : {}),
          },
        },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ];
  await commitBatchOps(ops);
}

export async function fsChangeAdminPassword(
  adminId: string,
  newPassword: string,
  log: OperationLog
): Promise<void> {
  await commitBatchOps([
    {
      type: 'update',
      col: 'accounts',
      id: adminId,
      data: { password: clampStr(newPassword, 120) },
    },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

export async function fsDeleteAccount(accountId: string, log: OperationLog): Promise<void> {
  await commitBatchOps([
    { type: 'delete', col: 'accounts', id: accountId },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

export async function fsAddProvince(prov: ProvinceDoc, log: OperationLog): Promise<void> {
  await commitBatchOps([
    { type: 'set', col: 'provinces', id: prov.id, data: sanitizeProvinceDoc(prov) },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

export async function fsUpdateProvince(
  provId: string,
  newName: string,
  affectedCitizenIds: string[],
  log: OperationLog
): Promise<void> {
  const cleanName = clampStr(newName, 80);
  const ops: BatchOp[] = [
    { type: 'update', col: 'provinces', id: provId, data: { name: cleanName } },
  ];
  affectedCitizenIds.forEach((citId) =>
    ops.push({ type: 'update', col: 'citizens', id: citId, data: { province: cleanName } })
  );
  ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsDeleteProvince(provId: string, log: OperationLog): Promise<void> {
  await commitBatchOps([
    { type: 'delete', col: 'provinces', id: provId },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

export async function fsCreateJob(job: JobDefinition, log: OperationLog): Promise<void> {
  await commitBatchOps([
    { type: 'set', col: 'jobs', id: job.id, data: sanitizeJobDefinition(job) },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

export async function fsUpdateJobWithCitizenSync(
  job: JobDefinition,
  affectedCitizenIds: string[],
  log: OperationLog
): Promise<void> {
  const cleanName = clampStr(job.name.trim(), 120);
  const updateData: Record<string, unknown> = {
    name: cleanName,
    sector: clampStr((job.sector ?? '').trim(), 80),
    description: clampStr((job.description ?? '').trim(), 300),
    requirements: clampStr((job.requirements ?? '').trim(), 500),
    isOpen: job.isOpen !== false,
    discordChannelUrl: clampStr((job.discordChannelUrl ?? '').trim(), 500),
    discordChannelId: clampStr((job.discordChannelId ?? '').trim(), 64),
    discordGuildId: clampStr((job.discordGuildId ?? '').trim(), 64),
    discordWebhookUrl: clampStr((job.discordWebhookUrl ?? '').trim(), 400),
    order: Math.max(0, Math.min(1000, Number(job.order) || 0)),
  };
  if (job.entityType && VALID_JOB_ENTITY_TYPES.has(job.entityType)) {
    updateData.entityType = job.entityType;
  }
  if (job.entityIcon && VALID_JOB_CARD_ICONS.has(job.entityIcon)) {
    updateData.entityIcon = job.entityIcon;
  }
  if (job.cardColor && VALID_JOB_CARD_COLORS.has(job.cardColor)) {
    updateData.cardColor = job.cardColor;
  }
  const ops: BatchOp[] = [
    {
      type: 'update',
      col: 'jobs',
      id: job.id,
      data: updateData,
    },
  ];
  affectedCitizenIds.forEach((citId) =>
    ops.push({ type: 'update', col: 'citizens', id: citId, data: { jobTitle: cleanName } })
  );
  ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsDeleteJobSafely(
  jobId: string,
  affectedCitizenIds: string[],
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'jobs', id: jobId }];
  // Preserve each affected citizen's stored jobTitle text while detaching the deleted jobId reference
  affectedCitizenIds.forEach((citId) =>
    ops.push({ type: 'update', col: 'citizens', id: citId, data: { jobId: '' } })
  );
  ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsReplaceEntireDatabase(
  targetDb: MDTDatabase,
  existingState: {
    provinceIds: string[];
    jobIds?: string[];
    policeRankIds: string[];
    healthRankIds: string[];
    judgeRankIds: string[];
    departmentIds: string[];
    healthDepartmentIds: string[];
    accountIds: string[];
    citizenIds: string[];
    assetIds: string[];
    rosterIds: string[];
    healthRosterIds: string[];
    recordIds: string[];
    warrantIds: string[];
    logIds: string[];
    bankTransactionIds: string[];
    messageIds: string[];
    chatGroupIds?: string[];
    chatGroupMessageIds?: string[];
    emergencyReportIds: string[];
    healthReportIds: string[];
    taghreedaProfileIds?: string[];
    tweetIds?: string[];
    tweetLikeIds?: string[];
    tweetCommentIds?: string[];
    taghreedaFollowIds?: string[];
    tikbookProfileIds?: string[];
    tikbookVideoIds?: string[];
    tikbookLikeIds?: string[];
    tikbookCommentIds?: string[];
    tikbookCommentLikeIds?: string[];
    tikbookFollowIds?: string[];
    gangIds?: string[];
    gangRankIds?: string[];
    gangMemberIds?: string[];
    gangMessageIds?: string[];
    gangAnnouncementIds?: string[];
    gangSupervisorIds?: string[];
    gangBroadcastLogIds?: string[];
    turfZoneIds?: string[];
    darkWebPostIds?: string[];
    darkWebCommentIds?: string[];
    darkWebReactionIds?: string[];
    entityAccountIds?: string[];
    entityTransactionIds?: string[];
    chatPresenceIds?: string[];
    tikbookLiveStreamIds?: string[];
    tikbookLiveMessageIds?: string[];
    tikbookLiveSpeechLogIds?: string[];
    tikbookLiveGiftRecordIds?: string[];
    tikbookLiveBanIds?: string[];
    tikbookLiveViewerIds?: string[];
    mapPinIds?: string[];
    ministryAnnouncementIds?: string[];
    cryptoAssetIds?: string[];
    cryptoHoldingIds?: string[];
    cryptoNewsIds?: string[];
    cryptoTransactionIds?: string[];
    marketListingIds?: string[];
    cityBillIds?: string[];
    jobApplicationIds?: string[];
    rideRequestIds?: string[];
    taxiDriverApplicationIds?: string[];
    citizenNoteIds?: string[];
    adminAccountId: string;
  }
): Promise<void> {
  const deleteOps: BatchOp[] = [];
  existingState.provinceIds.forEach((id) => deleteOps.push({ type: 'delete', col: 'provinces', id }));
  (existingState.jobIds ?? []).forEach((id) => deleteOps.push({ type: 'delete', col: 'jobs', id }));
  existingState.policeRankIds.forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'policeRanks', id })
  );
  existingState.healthRankIds.forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'healthRanks', id })
  );
  existingState.judgeRankIds.forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'judgeRanks', id })
  );
  existingState.departmentIds.forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'departments', id })
  );
  existingState.healthDepartmentIds.forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'healthDepartments', id })
  );
  existingState.accountIds
    .filter((id) => id !== existingState.adminAccountId)
    .forEach((id) => deleteOps.push({ type: 'delete', col: 'accounts', id }));
  existingState.citizenIds.forEach((id) => deleteOps.push({ type: 'delete', col: 'citizens', id }));
  existingState.assetIds.forEach((id) => deleteOps.push({ type: 'delete', col: 'assets', id }));
  existingState.rosterIds.forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'policeRoster', id })
  );
  existingState.healthRosterIds.forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'healthRoster', id })
  );
  existingState.recordIds.forEach((id) => deleteOps.push({ type: 'delete', col: 'records', id }));
  existingState.warrantIds.forEach((id) => deleteOps.push({ type: 'delete', col: 'warrants', id }));
  existingState.logIds.forEach((id) => deleteOps.push({ type: 'delete', col: 'logs', id }));
  existingState.bankTransactionIds.forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'bankTransactions', id })
  );
  existingState.messageIds.forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'messages', id })
  );
  (existingState.chatGroupIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'chatGroups', id })
  );
  (existingState.chatGroupMessageIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'chatGroupMessages', id })
  );
  (existingState.chatPresenceIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'chatPresence', id })
  );
  existingState.emergencyReportIds.forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'emergencyReports', id })
  );
  existingState.healthReportIds.forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'healthReports', id })
  );
  (existingState.taghreedaProfileIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'taghreedaProfiles', id })
  );
  (existingState.tweetIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tweets', id })
  );
  (existingState.tweetLikeIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tweetLikes', id })
  );
  (existingState.tweetCommentIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tweetComments', id })
  );
  (existingState.taghreedaFollowIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'taghreedaFollows', id })
  );
  (existingState.tikbookProfileIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tikbookProfiles', id })
  );
  (existingState.tikbookVideoIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tikbookVideos', id })
  );
  (existingState.tikbookLikeIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tikbookLikes', id })
  );
  (existingState.tikbookCommentIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tikbookComments', id })
  );
  (existingState.tikbookCommentLikeIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tikbookCommentLikes', id })
  );
  (existingState.tikbookFollowIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tikbookFollows', id })
  );
  (existingState.tikbookLiveStreamIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tikbookLiveStreams', id })
  );
  (existingState.tikbookLiveMessageIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tikbookLiveMessages', id })
  );
  (existingState.tikbookLiveSpeechLogIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tikbookLiveSpeechLogs', id })
  );
  (existingState.tikbookLiveGiftRecordIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tikbookLiveGiftRecords', id })
  );
  (existingState.tikbookLiveBanIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tikbookLiveBans', id })
  );
  (existingState.gangIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'gangs', id })
  );
  (existingState.gangRankIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'gangRanks', id })
  );
  (existingState.gangMemberIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'gangMembers', id })
  );
  (existingState.gangMessageIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'gangMessages', id })
  );
  (existingState.gangAnnouncementIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'gangAnnouncements', id })
  );
  (existingState.gangSupervisorIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'gangSupervisors', id })
  );
  (existingState.gangBroadcastLogIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'gangBroadcastLogs', id })
  );
  (existingState.turfZoneIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'turfZones', id })
  );
  (existingState.darkWebPostIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'darkWebPosts', id })
  );
  (existingState.darkWebCommentIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'darkWebComments', id })
  );
  (existingState.darkWebReactionIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'darkWebReactions', id })
  );
  (existingState.entityAccountIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'entityAccounts', id })
  );
  (existingState.entityTransactionIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'entityTransactions', id })
  );
  (existingState.tikbookLiveViewerIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tikbookLiveViewers', id })
  );
  (existingState.mapPinIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'mapPins', id })
  );
  (existingState.ministryAnnouncementIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'ministryAnnouncements', id })
  );
  (existingState.cryptoAssetIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'cryptoAssets', id })
  );
  (existingState.cryptoHoldingIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'cryptoHoldings', id })
  );
  (existingState.cryptoNewsIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'cryptoNews', id })
  );
  (existingState.cryptoTransactionIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'cryptoTransactions', id })
  );
  (existingState.marketListingIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'marketListings', id })
  );
  (existingState.cityBillIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'cityBills', id })
  );
  (existingState.jobApplicationIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'jobApplications', id })
  );
  (existingState.rideRequestIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'rideRequests', id })
  );
  (existingState.taxiDriverApplicationIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'taxiDriverApplications', id })
  );
  (existingState.citizenNoteIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'citizenNotes', id })
  );

  if (deleteOps.length > 0) {
    await commitBatchOps(deleteOps);
  }

  const createOps: BatchOp[] = [];
  createOps.push({
    type: 'set',
    col: 'settings',
    id: 'main',
    data: sanitizeSettings(targetDb.settings),
  });

  const adminAcc = targetDb.accounts.find((a) => a.agency === 'admin');
  if (adminAcc) {
    createOps.push({
      type: 'update',
      col: 'accounts',
      id: existingState.adminAccountId,
      data: {
        fullName: clampStr(adminAcc.fullName, 120),
        username: clampStr(adminAcc.username, 80),
        password: clampStr(adminAcc.password, 120),
        agency: 'admin',
        rankId: clampStr(adminAcc.rankId, 64),
        active: Boolean(adminAcc.active),
        canManageCitizens: true,
      },
    });
  }

  targetDb.provinces.slice(0, MAX_PROVINCES).forEach((name, idx) => {
    const id = `prov-${idx + 1}`;
    createOps.push({
      type: 'set',
      col: 'provinces',
      id,
      data: sanitizeProvinceDoc({ id, name, order: idx }),
    });
  });

  (targetDb.jobs ?? []).forEach((j) =>
    createOps.push({ type: 'set', col: 'jobs', id: j.id, data: sanitizeJobDefinition(j) })
  );

  targetDb.policeRanks.forEach((r) =>
    createOps.push({ type: 'set', col: 'policeRanks', id: r.id, data: sanitizePoliceRank(r) })
  );
  targetDb.healthRanks.forEach((r) =>
    createOps.push({ type: 'set', col: 'healthRanks', id: r.id, data: sanitizeHealthRank(r) })
  );
  targetDb.judgeRanks.forEach((r) =>
    createOps.push({ type: 'set', col: 'judgeRanks', id: r.id, data: sanitizeJudgeRank(r) })
  );
  targetDb.departments.forEach((d) =>
    createOps.push({ type: 'set', col: 'departments', id: d.id, data: sanitizeDepartment(d) })
  );
  targetDb.healthDepartments.forEach((d) =>
    createOps.push({ type: 'set', col: 'healthDepartments', id: d.id, data: sanitizeDepartment(d) })
  );
  targetDb.accounts
    .filter((a) => a.agency !== 'admin')
    .forEach((a) =>
      createOps.push({ type: 'set', col: 'accounts', id: a.id, data: sanitizeAccount(a) })
    );
  targetDb.citizens.forEach((c) =>
    createOps.push({ type: 'set', col: 'citizens', id: c.id, data: sanitizeCitizen(c) })
  );
  targetDb.assets.forEach((a) =>
    createOps.push({ type: 'set', col: 'assets', id: a.id, data: sanitizeAsset(a) })
  );
  targetDb.policeRoster.forEach((o) =>
    createOps.push({ type: 'set', col: 'policeRoster', id: o.id, data: sanitizeOfficer(o) })
  );
  targetDb.healthRoster.forEach((o) =>
    createOps.push({ type: 'set', col: 'healthRoster', id: o.id, data: sanitizeHealthOfficer(o) })
  );
  targetDb.records.forEach((r) =>
    createOps.push({ type: 'set', col: 'records', id: r.id, data: sanitizeRecord(r) })
  );
  targetDb.warrants.forEach((w) =>
    createOps.push({ type: 'set', col: 'warrants', id: w.id, data: sanitizeWarrant(w) })
  );
  targetDb.logs.slice(0, 250).forEach((l) =>
    createOps.push({ type: 'set', col: 'logs', id: l.id, data: sanitizeLog(l) })
  );
  targetDb.bankTransactions.forEach((tx) =>
    createOps.push({ type: 'set', col: 'bankTransactions', id: tx.id, data: sanitizeBankTx(tx) })
  );
  targetDb.messages.forEach((m) =>
    createOps.push({ type: 'set', col: 'messages', id: m.id, data: sanitizeChatMessage(m) })
  );
  (targetDb.chatGroups ?? []).forEach((g) =>
    createOps.push({ type: 'set', col: 'chatGroups', id: g.id, data: sanitizeChatGroup(g) })
  );
  (targetDb.chatGroupMessages ?? []).forEach((m) =>
    createOps.push({
      type: 'set',
      col: 'chatGroupMessages',
      id: m.id,
      data: sanitizeChatGroupMessage(m),
    })
  );
  (targetDb.chatPresence ?? []).forEach((p) =>
    createOps.push({ type: 'set', col: 'chatPresence', id: p.id, data: sanitizeCitizenPresence(p) })
  );
  targetDb.emergencyReports.forEach((r) =>
    createOps.push({ type: 'set', col: 'emergencyReports', id: r.id, data: sanitizeEmergencyReport(r) })
  );
  targetDb.healthReports.forEach((r) =>
    createOps.push({ type: 'set', col: 'healthReports', id: r.id, data: sanitizeHealthReport(r) })
  );
  (targetDb.taghreedaProfiles ?? []).forEach((p) =>
    createOps.push({ type: 'set', col: 'taghreedaProfiles', id: p.id, data: sanitizeSocialProfile(p) })
  );
  (targetDb.tweets ?? []).forEach((t) =>
    createOps.push({ type: 'set', col: 'tweets', id: t.id, data: sanitizeTweet(t) })
  );
  (targetDb.tweetLikes ?? []).forEach((l) =>
    createOps.push({ type: 'set', col: 'tweetLikes', id: l.id, data: sanitizeSocialLike(l) })
  );
  (targetDb.tweetComments ?? []).forEach((c) =>
    createOps.push({ type: 'set', col: 'tweetComments', id: c.id, data: sanitizeSocialComment(c) })
  );
  (targetDb.taghreedaFollows ?? []).forEach((f) =>
    createOps.push({ type: 'set', col: 'taghreedaFollows', id: f.id, data: sanitizeSocialFollow(f) })
  );
  (targetDb.tikbookProfiles ?? []).forEach((p) =>
    createOps.push({ type: 'set', col: 'tikbookProfiles', id: p.id, data: sanitizeSocialProfile(p) })
  );
  (targetDb.tikbookVideos ?? []).forEach((v) =>
    createOps.push({ type: 'set', col: 'tikbookVideos', id: v.id, data: sanitizeTikbookVideo(v) })
  );
  (targetDb.tikbookLikes ?? []).forEach((l) =>
    createOps.push({ type: 'set', col: 'tikbookLikes', id: l.id, data: sanitizeSocialLike(l) })
  );
  (targetDb.tikbookComments ?? []).forEach((c) =>
    createOps.push({ type: 'set', col: 'tikbookComments', id: c.id, data: sanitizeSocialComment(c) })
  );
  (targetDb.tikbookCommentLikes ?? []).forEach((l) =>
    createOps.push({ type: 'set', col: 'tikbookCommentLikes', id: l.id, data: sanitizeSocialLike(l) })
  );
  (targetDb.tikbookFollows ?? []).forEach((f) =>
    createOps.push({ type: 'set', col: 'tikbookFollows', id: f.id, data: sanitizeSocialFollow(f) })
  );
  (targetDb.tikbookLiveStreams ?? []).forEach((s) =>
    createOps.push({
      type: 'set',
      col: 'tikbookLiveStreams',
      id: s.id,
      data: sanitizeTikbookLiveStream(s),
    })
  );
  (targetDb.tikbookLiveMessages ?? []).forEach((m) =>
    createOps.push({
      type: 'set',
      col: 'tikbookLiveMessages',
      id: m.id,
      data: sanitizeTikbookLiveMessage(m),
    })
  );
  (targetDb.tikbookLiveSpeechLogs ?? []).forEach((l) =>
    createOps.push({
      type: 'set',
      col: 'tikbookLiveSpeechLogs',
      id: l.id,
      data: sanitizeTikbookLiveSpeechLog(l),
    })
  );
  (targetDb.tikbookLiveGiftRecords ?? []).forEach((r) =>
    createOps.push({
      type: 'set',
      col: 'tikbookLiveGiftRecords',
      id: r.id,
      data: sanitizeTikbookLiveGiftRecord(r),
    })
  );
  (targetDb.tikbookLiveBans ?? []).forEach((b) =>
    createOps.push({
      type: 'set',
      col: 'tikbookLiveBans',
      id: b.id,
      data: sanitizeTikbookLiveBan(b),
    })
  );
  (targetDb.gangs ?? []).forEach((g) =>
    createOps.push({ type: 'set', col: 'gangs', id: g.id, data: sanitizeGang(g) })
  );
  (targetDb.gangRanks ?? []).forEach((r) =>
    createOps.push({ type: 'set', col: 'gangRanks', id: r.id, data: sanitizeGangRank(r) })
  );
  (targetDb.gangMembers ?? []).forEach((m) =>
    createOps.push({ type: 'set', col: 'gangMembers', id: m.id, data: sanitizeGangMember(m) })
  );
  (targetDb.gangMessages ?? []).forEach((m) =>
    createOps.push({ type: 'set', col: 'gangMessages', id: m.id, data: sanitizeGangMessage(m) })
  );
  (targetDb.gangAnnouncements ?? []).forEach((a) =>
    createOps.push({
      type: 'set',
      col: 'gangAnnouncements',
      id: a.id,
      data: sanitizeGangAnnouncement(a),
    })
  );
  (targetDb.gangSupervisors ?? []).forEach((s) =>
    createOps.push({
      type: 'set',
      col: 'gangSupervisors',
      id: s.id,
      data: sanitizeGangSupervisor(s),
    })
  );
  (targetDb.gangBroadcastLogs ?? []).forEach((l) =>
    createOps.push({
      type: 'set',
      col: 'gangBroadcastLogs',
      id: l.id,
      data: sanitizeGangBroadcastLog(l),
    })
  );
  (targetDb.turfZones ?? []).forEach((z) =>
    createOps.push({ type: 'set', col: 'turfZones', id: z.id, data: sanitizeTurfZone(z) })
  );
  (targetDb.darkWebPosts ?? []).forEach((p) =>
    createOps.push({ type: 'set', col: 'darkWebPosts', id: p.id, data: sanitizeDarkWebPost(p) })
  );
  (targetDb.darkWebComments ?? []).forEach((c) =>
    createOps.push({ type: 'set', col: 'darkWebComments', id: c.id, data: sanitizeDarkWebComment(c) })
  );
  (targetDb.darkWebReactions ?? []).forEach((r) =>
    createOps.push({ type: 'set', col: 'darkWebReactions', id: r.id, data: sanitizeDarkWebReaction(r) })
  );
  (targetDb.entityAccounts ?? []).forEach((a) =>
    createOps.push({ type: 'set', col: 'entityAccounts', id: a.id, data: sanitizeEntityAccount(a) })
  );
  (targetDb.entityTransactions ?? []).forEach((tx) =>
    createOps.push({
      type: 'set',
      col: 'entityTransactions',
      id: tx.id,
      data: sanitizeEntityTransaction(tx),
    })
  );
  (targetDb.tikbookLiveViewers ?? []).forEach((v) =>
    createOps.push({
      type: 'set',
      col: 'tikbookLiveViewers',
      id: v.id,
      data: sanitizeTikbookLiveViewer(v),
    })
  );
  (targetDb.mapPins ?? []).forEach((p) =>
    createOps.push({
      type: 'set',
      col: 'mapPins',
      id: p.id,
      data: sanitizeMapPin(p),
    })
  );
  (targetDb.ministryAnnouncements ?? []).forEach((a) =>
    createOps.push({
      type: 'set',
      col: 'ministryAnnouncements',
      id: a.id,
      data: sanitizeMinistryAnnouncement(a),
    })
  );
  createOps.push({
    type: 'set',
    col: 'cryptoSettings',
    id: 'main',
    data: sanitizeCryptoSettings(targetDb.cryptoSettings ?? INITIAL_SEED_DATA.cryptoSettings),
  });
  (targetDb.cryptoAssets ?? INITIAL_SEED_DATA.cryptoAssets).forEach((a) =>
    createOps.push({ type: 'set', col: 'cryptoAssets', id: a.id, data: sanitizeCryptoAsset(a) })
  );
  (targetDb.cryptoHoldings ?? []).forEach((h) =>
    createOps.push({ type: 'set', col: 'cryptoHoldings', id: h.id, data: sanitizeCryptoHolding(h) })
  );
  (targetDb.cryptoNews ?? []).forEach((n) =>
    createOps.push({ type: 'set', col: 'cryptoNews', id: n.id, data: sanitizeCryptoNewsItem(n) })
  );
  (targetDb.cryptoTransactions ?? []).slice(0, 250).forEach((tx) =>
    createOps.push({
      type: 'set',
      col: 'cryptoTransactions',
      id: tx.id,
      data: sanitizeCryptoTransaction(tx),
    })
  );
  (targetDb.marketListings ?? []).forEach((l) =>
    createOps.push({ type: 'set', col: 'marketListings', id: l.id, data: sanitizeMarketListing(l) })
  );
  (targetDb.cityBills ?? []).forEach((b) =>
    createOps.push({ type: 'set', col: 'cityBills', id: b.id, data: sanitizeCityBill(b) })
  );
  (targetDb.jobApplications ?? []).forEach((a) =>
    createOps.push({ type: 'set', col: 'jobApplications', id: a.id, data: sanitizeJobApplication(a) })
  );
  (targetDb.rideRequests ?? []).forEach((r) =>
    createOps.push({ type: 'set', col: 'rideRequests', id: r.id, data: sanitizeRideRequest(r) })
  );
  (targetDb.taxiDriverApplications ?? []).forEach((a) =>
    createOps.push({
      type: 'set',
      col: 'taxiDriverApplications',
      id: a.id,
      data: sanitizeTaxiDriverApplication(a),
    })
  );
  (targetDb.citizenNotes ?? []).forEach((n) =>
    createOps.push({
      type: 'set',
      col: 'citizenNotes',
      id: n.id,
      data: sanitizeCitizenNote(n),
    })
  );

  await commitBatchOps(createOps);
}

// ==================== SOCIAL APPS (TAGHREEDA & TIKBOOK) ====================

export async function fsSaveSocialProfile(
  col: 'taghreedaProfiles' | 'tikbookProfiles',
  profile: SocialProfile,
  isNew: boolean
): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, col, profile.id), sanitizeSocialProfile(profile));
    } else {
      await updateDoc(doc(db, col, profile.id), {
        displayName: clampStr(profile.displayName, 80),
        username: clampStr(profile.username, 32),
        bio: clampStr(profile.bio ?? '', 300),
        avatarUrl: clampStr(profile.avatarUrl ?? '', 64500),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `${col}/${profile.id}`);
  }
}

export async function fsSetSocialVerified(
  col: 'taghreedaProfiles' | 'tikbookProfiles',
  profileId: string,
  verified: boolean,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    { type: 'update', col, id: profileId, data: { verified: Boolean(verified) } },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsCreateTweet(tweet: Tweet): Promise<void> {
  try {
    await setDoc(doc(db, 'tweets', tweet.id), sanitizeTweet(tweet));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tweets/${tweet.id}`);
  }
}

export async function fsDeleteTweet(
  tweetId: string,
  likeIds: string[],
  commentIds: string[] = []
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'tweets', id: tweetId }];
  likeIds.forEach((lid) => ops.push({ type: 'delete', col: 'tweetLikes', id: lid }));
  commentIds.forEach((cid) => ops.push({ type: 'delete', col: 'tweetComments', id: cid }));
  await commitBatchOps(ops);
}

const resolvedChunkedVideoCache = new Map<string, string>();
const inflightChunkVideoLoads = new Map<string, Promise<string>>();

export function parseChunkedTikbookVideoRef(videoUrl: string): {
  videoId: string;
  count: number;
  mimeType: string;
} | null {
  if (!videoUrl.startsWith('chunked://')) return null;
  try {
    const withoutScheme = videoUrl.slice('chunked://'.length);
    const [videoIdRaw, queryStr = ''] = withoutScheme.split('?');
    const videoId = (videoIdRaw ?? '').trim();
    const params = new URLSearchParams(queryStr);
    const count = Number(params.get('count') ?? '0');
    const mimeType = params.get('mime') || 'video/mp4';
    if (!videoId || !Number.isInteger(count) || count <= 0 || count > 30) {
      return null;
    }
    return { videoId, count, mimeType };
  } catch {
    return null;
  }
}

export async function fsLoadChunkedTikbookVideoUrl(videoUrl: string): Promise<string> {
  const cached = resolvedChunkedVideoCache.get(videoUrl);
  if (cached) return cached;

  const existingPromise = inflightChunkVideoLoads.get(videoUrl);
  if (existingPromise) return existingPromise;

  const parsed = parseChunkedTikbookVideoRef(videoUrl);
  if (!parsed) {
    throw new Error('مرجع الفيديو السحابي غير صالح.');
  }

  const loaderPromise = (async () => {
    try {
      const chunkDocs = await Promise.all(
        Array.from({ length: parsed.count }, (_, idx) =>
          getDoc(doc(db, 'tikbookVideoChunks', `${parsed.videoId}_${idx}`))
        )
      );
      const base64Parts: string[] = [];
      for (let i = 0; i < chunkDocs.length; i++) {
        const snap = chunkDocs[i];
        if (!snap.exists()) {
          throw new Error('بعض أجزاء الفيديو غير متوفرة في السحابة.');
        }
        const chunkData = snap.data()?.data;
        if (typeof chunkData !== 'string' || !chunkData) {
          throw new Error('بيانات جزء الفيديو غير صالحة.');
        }
        base64Parts.push(chunkData);
      }
      const blobUrl = decodeBase64ChunksToBlobUrl(base64Parts, parsed.mimeType);
      resolvedChunkedVideoCache.set(videoUrl, blobUrl);
      return blobUrl;
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message.includes('Missing or insufficient permissions') ||
          error.message.includes('PERMISSION_DENIED'))
      ) {
        handleFirestoreError(error, OperationType.GET, `tikbookVideoChunks/${parsed.videoId}`);
      }
      throw error;
    } finally {
      inflightChunkVideoLoads.delete(videoUrl);
    }
  })();

  inflightChunkVideoLoads.set(videoUrl, loaderPromise);
  return loaderPromise;
}

export async function fsCreateTikbookVideo(video: TikbookVideo): Promise<void> {
  try {
    await setDoc(doc(db, 'tikbookVideos', video.id), sanitizeTikbookVideo(video));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tikbookVideos/${video.id}`);
  }
}

export async function fsCreateTikbookVideoWithChunks(
  video: TikbookVideo,
  chunks: string[],
  onProgress?: (uploadedCount: number, totalCount: number) => void
): Promise<void> {
  const total = chunks.length;
  for (let i = 0; i < total; i++) {
    const chunkId = `${video.id}_${i}`;
    try {
      await setDoc(doc(db, 'tikbookVideoChunks', chunkId), {
        id: chunkId,
        videoId: clampStr(video.id, 64),
        chunkIndex: i,
        data: clampStr(chunks[i], 700000),
        createdAt: clampStr(video.createdAt, 64),
      });
      onProgress?.(i + 1, total);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `tikbookVideoChunks/${chunkId}`);
    }
  }
  await fsCreateTikbookVideo(video);
}

export async function fsDeleteTikbookVideo(
  videoId: string,
  likeIds: string[],
  videoUrl?: string,
  commentIds: string[] = [],
  commentLikeIds: string[] = []
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'tikbookVideos', id: videoId }];
  likeIds.forEach((lid) => ops.push({ type: 'delete', col: 'tikbookLikes', id: lid }));
  commentIds.forEach((cid) => ops.push({ type: 'delete', col: 'tikbookComments', id: cid }));
  commentLikeIds.forEach((clid) =>
    ops.push({ type: 'delete', col: 'tikbookCommentLikes', id: clid })
  );

  if (videoUrl) {
    const cachedBlob = resolvedChunkedVideoCache.get(videoUrl);
    if (cachedBlob) {
      URL.revokeObjectURL(cachedBlob);
      resolvedChunkedVideoCache.delete(videoUrl);
    }
    const parsed = parseChunkedTikbookVideoRef(videoUrl);
    if (parsed) {
      for (let i = 0; i < parsed.count; i++) {
        ops.push({ type: 'delete', col: 'tikbookVideoChunks', id: `${videoId}_${i}` });
      }
    }
  } else {
    try {
      const snap = await getDocs(
        query(collection(db, 'tikbookVideoChunks'), where('videoId', '==', videoId), limit(30))
      );
      snap.forEach((d) => ops.push({ type: 'delete', col: 'tikbookVideoChunks', id: d.id }));
    } catch {
      // ignore fallback chunk cleanup failure
    }
  }

  await commitBatchOps(ops);
}

export async function fsToggleSocialLike(
  col: 'tweetLikes' | 'tikbookLikes' | 'tikbookCommentLikes',
  likeDoc: SocialLike,
  exists: boolean
): Promise<void> {
  try {
    if (exists) {
      await deleteDoc(doc(db, col, likeDoc.id));
    } else {
      await setDoc(doc(db, col, likeDoc.id), sanitizeSocialLike(likeDoc));
    }
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.DELETE : OperationType.CREATE, `${col}/${likeDoc.id}`);
  }
}

export async function fsToggleSocialFollow(
  col: 'taghreedaFollows' | 'tikbookFollows',
  followDoc: SocialFollow,
  exists: boolean
): Promise<void> {
  try {
    if (exists) {
      await deleteDoc(doc(db, col, followDoc.id));
    } else {
      await setDoc(doc(db, col, followDoc.id), sanitizeSocialFollow(followDoc));
    }
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.DELETE : OperationType.CREATE, `${col}/${followDoc.id}`);
  }
}

export async function fsCreateSocialComment(
  col: 'tweetComments' | 'tikbookComments',
  comment: SocialComment
): Promise<void> {
  try {
    await setDoc(doc(db, col, comment.id), sanitizeSocialComment(comment));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${col}/${comment.id}`);
  }
}

export async function fsDeleteSocialComment(
  col: 'tweetComments' | 'tikbookComments',
  commentId: string,
  commentLikeIds: string[] = []
): Promise<void> {
  if (col === 'tikbookComments' && commentLikeIds.length > 0) {
    const ops: BatchOp[] = [{ type: 'delete', col: 'tikbookComments', id: commentId }];
    commentLikeIds.forEach((lid) =>
      ops.push({ type: 'delete', col: 'tikbookCommentLikes', id: lid })
    );
    await commitBatchOps(ops);
    return;
  }
  try {
    await deleteDoc(doc(db, col, commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${col}/${commentId}`);
  }
}

// ==================== GANG TABLET, TURF MAP & DARKNET ====================

export async function fsSaveGang(
  gang: Gang,
  isNew: boolean,
  starterRanks: GangRank[] = [],
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [];
  if (isNew) {
    ops.push({ type: 'set', col: 'gangs', id: gang.id, data: sanitizeGang(gang) });
    starterRanks.forEach((r) =>
      ops.push({ type: 'set', col: 'gangRanks', id: r.id, data: sanitizeGangRank(r) })
    );
  } else {
    ops.push({
      type: 'update',
      col: 'gangs',
      id: gang.id,
      data: {
        name: clampStr(gang.name.trim(), 120),
        color: normalizeHexColor(gang.color),
        logoUrl: clampStr(gang.logoUrl ?? '', 64500),
        secretCode: clampStr(gang.secretCode.trim(), 64),
      },
    });
  }
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsDeleteGangCascade(
  gangId: string,
  related: {
    rankIds: string[];
    memberIds: string[];
    messageIds: string[];
    announcementIds: string[];
    zoneIds: string[];
    linkedEntityAccountIds?: string[];
    supervisorUpdates?: { id: string; assignedGangIds: string[]; updatedAt: string }[];
  },
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'gangs', id: gangId }];
  related.rankIds.forEach((id) => ops.push({ type: 'delete', col: 'gangRanks', id }));
  related.memberIds.forEach((id) => ops.push({ type: 'delete', col: 'gangMembers', id }));
  related.messageIds.forEach((id) => ops.push({ type: 'delete', col: 'gangMessages', id }));
  related.announcementIds.forEach((id) =>
    ops.push({ type: 'delete', col: 'gangAnnouncements', id })
  );
  related.zoneIds.forEach((id) => ops.push({ type: 'delete', col: 'turfZones', id }));
  (related.linkedEntityAccountIds ?? []).forEach((id) =>
    ops.push({ type: 'update', col: 'entityAccounts', id, data: { linkedGangId: '' } })
  );
  (related.supervisorUpdates ?? []).forEach((sup) =>
    ops.push({
      type: 'update',
      col: 'gangSupervisors',
      id: sup.id,
      data: { assignedGangIds: sup.assignedGangIds, updatedAt: sup.updatedAt },
    })
  );
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsSaveGangRank(
  rank: GangRank,
  isNew: boolean,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    isNew
      ? { type: 'set', col: 'gangRanks', id: rank.id, data: sanitizeGangRank(rank) }
      : {
          type: 'update',
          col: 'gangRanks',
          id: rank.id,
          data: {
            name: clampStr(rank.name.trim(), 80),
            order: Math.max(0, Math.min(1000, Number(rank.order) || 0)),
            permissions: sanitizeGangRank(rank).permissions,
          },
        },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsDeleteGangRank(rankId: string, log?: OperationLog): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'gangRanks', id: rankId }];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsSaveGangMember(member: GangMember, log?: OperationLog): Promise<void> {
  const ops: BatchOp[] = [
    { type: 'set', col: 'gangMembers', id: member.id, data: sanitizeGangMember(member) },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsUpdateGangMemberRank(
  memberId: string,
  rankId: string,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    { type: 'update', col: 'gangMembers', id: memberId, data: { rankId: clampStr(rankId, 64) } },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsDeleteGangMember(memberId: string, log?: OperationLog): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'gangMembers', id: memberId }];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsCreateGangMessage(msg: GangMessage): Promise<void> {
  try {
    await setDoc(doc(db, 'gangMessages', msg.id), sanitizeGangMessage(msg));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `gangMessages/${msg.id}`);
  }
}

export async function fsDeleteGangMessage(msgId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'gangMessages', msgId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gangMessages/${msgId}`);
  }
}

export async function fsCreateGangAnnouncement(ann: GangAnnouncement): Promise<void> {
  try {
    await setDoc(doc(db, 'gangAnnouncements', ann.id), sanitizeGangAnnouncement(ann));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `gangAnnouncements/${ann.id}`);
  }
}

export async function fsDeleteGangAnnouncement(annId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'gangAnnouncements', annId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gangAnnouncements/${annId}`);
  }
}

export async function fsSaveGangSupervisor(
  supervisor: GangSupervisor,
  isNew: boolean,
  log?: OperationLog
): Promise<void> {
  const sanitized = sanitizeGangSupervisor(supervisor);
  const ops: BatchOp[] = [
    isNew
      ? { type: 'set', col: 'gangSupervisors', id: supervisor.id, data: sanitized }
      : {
          type: 'update',
          col: 'gangSupervisors',
          id: supervisor.id,
          data: {
            nationalId: sanitized.nationalId,
            citizenName: sanitized.citizenName,
            assignedGangIds: sanitized.assignedGangIds,
            active: sanitized.active,
            notes: sanitized.notes ?? '',
            assignedBy: sanitized.assignedBy,
            updatedAt: sanitized.updatedAt,
          },
        },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsDeleteGangSupervisor(
  supervisorId: string,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'gangSupervisors', id: supervisorId }];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsSendGangBroadcast(
  announcements: GangAnnouncement[],
  broadcastLog: GangBroadcastLog
): Promise<void> {
  const ops: BatchOp[] = announcements.map((ann) => ({
    type: 'set',
    col: 'gangAnnouncements',
    id: ann.id,
    data: sanitizeGangAnnouncement(ann),
  }));
  ops.push({
    type: 'set',
    col: 'gangBroadcastLogs',
    id: broadcastLog.id,
    data: sanitizeGangBroadcastLog(broadcastLog),
  });
  await commitBatchOps(ops);
}

export async function fsSaveTurfZone(
  zone: TurfZone,
  isNew: boolean,
  log?: OperationLog
): Promise<void> {
  const sanitized = sanitizeTurfZone(zone);
  const ops: BatchOp[] = [];
  if (isNew) {
    ops.push({ type: 'set', col: 'turfZones', id: zone.id, data: sanitized });
  } else {
    const updatePayload: Record<string, unknown> = {
      gangId: sanitized.gangId,
      name: sanitized.name,
      notes: sanitized.notes,
      shapeType: sanitized.shapeType,
      points: sanitized.points,
    };
    if (sanitized.radius !== undefined) {
      updatePayload.radius = sanitized.radius;
    }
    ops.push({ type: 'update', col: 'turfZones', id: zone.id, data: updatePayload });
  }
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsDeleteTurfZone(zoneId: string, log?: OperationLog): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'turfZones', id: zoneId }];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsCreateDarkWebPost(post: DarkWebPost): Promise<void> {
  try {
    await setDoc(doc(db, 'darkWebPosts', post.id), sanitizeDarkWebPost(post));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `darkWebPosts/${post.id}`);
  }
}

export async function fsDeleteDarkWebPost(
  postId: string,
  commentIds: string[] = [],
  reactionIds: string[] = []
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'darkWebPosts', id: postId }];
  commentIds.forEach((cid) => ops.push({ type: 'delete', col: 'darkWebComments', id: cid }));
  reactionIds.forEach((rid) => ops.push({ type: 'delete', col: 'darkWebReactions', id: rid }));
  await commitBatchOps(ops);
}

export async function fsCreateDarkWebComment(comment: DarkWebComment): Promise<void> {
  try {
    await setDoc(doc(db, 'darkWebComments', comment.id), sanitizeDarkWebComment(comment));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `darkWebComments/${comment.id}`);
  }
}

export async function fsDeleteDarkWebComment(commentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'darkWebComments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `darkWebComments/${commentId}`);
  }
}

export async function fsToggleDarkWebReaction(
  reactionDoc: DarkWebReaction,
  exists: boolean
): Promise<void> {
  try {
    if (exists) {
      await deleteDoc(doc(db, 'darkWebReactions', reactionDoc.id));
    } else {
      await setDoc(
        doc(db, 'darkWebReactions', reactionDoc.id),
        sanitizeDarkWebReaction(reactionDoc)
      );
    }
  } catch (error) {
    handleFirestoreError(
      error,
      exists ? OperationType.DELETE : OperationType.CREATE,
      `darkWebReactions/${reactionDoc.id}`
    );
  }
}

// ==================== ENTITY & GANG FINANCIAL ACCOUNTS ====================

export async function fsSaveEntityAccount(
  account: EntityAccount,
  isNew: boolean,
  log?: OperationLog
): Promise<void> {
  const sanitized = sanitizeEntityAccount(account);
  const ops: BatchOp[] = [];
  if (isNew) {
    ops.push({ type: 'set', col: 'entityAccounts', id: account.id, data: sanitized });
  } else {
    const updatePayload: Record<string, unknown> = {
      name: sanitized.name,
      type: sanitized.type,
      balance: sanitized.balance,
      managers: sanitized.managers,
    };
    if (sanitized.linkedAgency !== undefined) {
      updatePayload.linkedAgency = sanitized.linkedAgency;
    }
    if (sanitized.linkedGangId !== undefined) {
      updatePayload.linkedGangId = sanitized.linkedGangId;
    } else {
      updatePayload.linkedGangId = '';
    }
    ops.push({ type: 'update', col: 'entityAccounts', id: account.id, data: updatePayload });
  }
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsDeleteEntityAccount(
  accountId: string,
  txIds: string[] = [],
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'entityAccounts', id: accountId }];
  txIds.forEach((id) => ops.push({ type: 'delete', col: 'entityTransactions', id }));
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsAdminAdjustEntityAccount(
  accountId: string,
  nextBalance: number,
  tx: EntityTransaction,
  log: OperationLog
): Promise<void> {
  await commitBatchOps([
    {
      type: 'update',
      col: 'entityAccounts',
      id: accountId,
      data: { balance: Math.max(0, Math.min(100000000000, Number(nextBalance) || 0)) },
    },
    { type: 'set', col: 'entityTransactions', id: tx.id, data: sanitizeEntityTransaction(tx) },
    { type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) },
  ]);
}

export async function fsCitizenEntityAccountTransfer(params: {
  citizenId: string;
  citizenNextBalance: number;
  entityAccountId: string;
  entityNextBalance: number;
  entityTx: EntityTransaction;
  bankTx: BankTransaction;
}): Promise<void> {
  await commitBatchOps([
    {
      type: 'update',
      col: 'citizens',
      id: params.citizenId,
      data: { balance: Math.max(0, Math.min(10000000000, Number(params.citizenNextBalance) || 0)) },
    },
    {
      type: 'update',
      col: 'entityAccounts',
      id: params.entityAccountId,
      data: { balance: Math.max(0, Math.min(100000000000, Number(params.entityNextBalance) || 0)) },
    },
    {
      type: 'set',
      col: 'entityTransactions',
      id: params.entityTx.id,
      data: sanitizeEntityTransaction(params.entityTx),
    },
    {
      type: 'set',
      col: 'bankTransactions',
      id: params.bankTx.id,
      data: sanitizeBankTx(params.bankTx),
    },
  ]);
}

// ==================== TIKBOOK LIVE STREAMS & SUPPORT LEDGER ====================

export async function fsStartTikbookLiveStream(stream: TikbookLiveStream): Promise<void> {
  try {
    await setDoc(doc(db, 'tikbookLiveStreams', stream.id), sanitizeTikbookLiveStream(stream));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tikbookLiveStreams/${stream.id}`);
  }
}

export async function fsEndTikbookLiveStream(
  streamId: string,
  reason: 'owner_ended' | 'admin_stopped' | 'pk_merged',
  endedAt: string,
  systemMsg?: TikbookLiveMessage,
  log?: OperationLog,
  pkCleanup?: {
    partnerStreamId?: string;
    winner?: 'host' | 'opponent' | 'draw';
    clearTargetStreamId?: string;
    clearFromStreamId?: string;
  }
): Promise<void> {
  const cleanStreamId = (streamId ?? '').trim();
  if (!isValidFirestoreDocId(cleanStreamId, 64)) {
    console.error('[fsEndTikbookLiveStream] Invalid streamId', {
      functionName: 'fsEndTikbookLiveStream',
      path: `tikbookLiveStreams/${streamId ?? ''}`,
      payload: { streamId, reason, endedAt, pkCleanup },
    });
    throw new Error('معرّف البث غير صالح أو فارغ.');
  }

  const mainSnap = await getDoc(doc(db, 'tikbookLiveStreams', cleanStreamId)).catch((error) =>
    logAndThrowPkFirestoreError(
      'fsEndTikbookLiveStream',
      `tikbookLiveStreams/${cleanStreamId}`,
      { step: 'getDoc', cleanStreamId },
      error,
      'تعذر التحقق من مستند البث في قاعدة البيانات.'
    )
  );
  if (!mainSnap.exists()) {
    console.error('[fsEndTikbookLiveStream] Target stream document does not exist', {
      functionName: 'fsEndTikbookLiveStream',
      path: `tikbookLiveStreams/${cleanStreamId}`,
      payload: { cleanStreamId, reason },
    });
    throw new Error('مستند البث المستهدف غير موجود في قاعدة البيانات.');
  }

  const ops: BatchOp[] = [
    {
      type: 'set',
      merge: true,
      col: 'tikbookLiveStreams',
      id: cleanStreamId,
      data: {
        status: 'ended',
        endedReason: reason,
        endedAt: clampStr(endedAt, 64),
        pkActive: false,
        pkInviteStatus: 'none',
        pkInviteFromStreamId: '',
        pkInviteFromOwnerId: '',
        pkInviteFromName: '',
        pkInviteTargetStreamId: '',
        pkInviteTargetOwnerId: '',
        pkInviteTargetName: '',
      },
    },
  ];

  const cleanPartnerId = pkCleanup?.partnerStreamId?.trim();
  if (
    cleanPartnerId &&
    !cleanPartnerId.startsWith('pk-chat-') &&
    isValidFirestoreDocId(cleanPartnerId, 64) &&
    cleanPartnerId !== cleanStreamId
  ) {
    const partnerSnap = await getDoc(doc(db, 'tikbookLiveStreams', cleanPartnerId)).catch(() => null);
    if (partnerSnap?.exists()) {
      ops.push({
        type: 'set',
        merge: true,
        col: 'tikbookLiveStreams',
        id: cleanPartnerId,
        data: {
          pkActive: false,
          ...(pkCleanup?.winner ? { pkWinner: pkCleanup.winner } : {}),
          pkInviteStatus: 'none',
        },
      });
    }
  }

  const cleanClearTargetId = pkCleanup?.clearTargetStreamId?.trim();
  if (
    cleanClearTargetId &&
    isValidFirestoreDocId(cleanClearTargetId, 64) &&
    cleanClearTargetId !== cleanStreamId
  ) {
    const targetSnap = await getDoc(doc(db, 'tikbookLiveStreams', cleanClearTargetId)).catch(
      () => null
    );
    if (targetSnap?.exists()) {
      ops.push({
        type: 'set',
        merge: true,
        col: 'tikbookLiveStreams',
        id: cleanClearTargetId,
        data: {
          pkInviteStatus: 'none',
          pkInviteFromStreamId: '',
          pkInviteFromOwnerId: '',
          pkInviteFromName: '',
        },
      });
    }
  }

  const cleanClearFromId = pkCleanup?.clearFromStreamId?.trim();
  if (
    cleanClearFromId &&
    isValidFirestoreDocId(cleanClearFromId, 64) &&
    cleanClearFromId !== cleanStreamId
  ) {
    const fromSnap = await getDoc(doc(db, 'tikbookLiveStreams', cleanClearFromId)).catch(
      () => null
    );
    if (fromSnap?.exists()) {
      ops.push({
        type: 'set',
        merge: true,
        col: 'tikbookLiveStreams',
        id: cleanClearFromId,
        data: {
          pkInviteStatus: 'none',
          pkInviteTargetStreamId: '',
          pkInviteTargetOwnerId: '',
          pkInviteTargetName: '',
        },
      });
    }
  }

  if (systemMsg && isValidFirestoreDocId(systemMsg.id, 64)) {
    ops.push({
      type: 'set',
      merge: true,
      col: 'tikbookLiveMessages',
      id: systemMsg.id,
      data: sanitizeTikbookLiveMessage(systemMsg),
    });
  }
  if (log && isValidFirestoreDocId(log.id, 64)) {
    ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  }
  await commitBatchOps(ops, 'fsEndTikbookLiveStream');
}

export async function fsSendTikbookLiveSpeech(
  streamId: string,
  speechText: string,
  speechLog: TikbookLiveSpeechLog,
  speakerSide: 'host' | 'opponent' = 'host'
): Promise<void> {
  const cleanStreamId = (streamId ?? '').trim();
  if (!isValidFirestoreDocId(cleanStreamId, 64)) {
    console.error('[fsSendTikbookLiveSpeech] Invalid streamId', {
      functionName: 'fsSendTikbookLiveSpeech',
      path: `tikbookLiveStreams/${streamId ?? ''}`,
      payload: { streamId, speechText, speakerSide },
    });
    throw new Error('معرّف البث غير صالح أو فارغ.');
  }
  const speechFields =
    speakerSide === 'opponent'
      ? {
          pkOpponentSpeech: clampStr(speechText.trim(), 200),
          pkOpponentSpeechAt: clampStr(speechLog.createdAt, 64),
        }
      : {
          currentSpeech: clampStr(speechText.trim(), 200),
          currentSpeechAt: clampStr(speechLog.createdAt, 64),
        };
  await commitBatchOps(
    [
      {
        type: 'set',
        merge: true,
        col: 'tikbookLiveStreams',
        id: cleanStreamId,
        data: speechFields,
      },
      {
        type: 'set',
        merge: true,
        col: 'tikbookLiveSpeechLogs',
        id: speechLog.id,
        data: sanitizeTikbookLiveSpeechLog(speechLog),
      },
    ],
    'fsSendTikbookLiveSpeech'
  );
}

export async function fsSendTikbookLiveChatMessage(msg: TikbookLiveMessage): Promise<void> {
  const path = `tikbookLiveMessages/${msg.id}`;
  const payload = stripUndefined(sanitizeTikbookLiveMessage(msg));
  try {
    await setDoc(doc(db, 'tikbookLiveMessages', msg.id), payload, { merge: true });
  } catch (error) {
    logAndThrowPkFirestoreError(
      'fsSendTikbookLiveChatMessage',
      path,
      payload,
      error,
      'تعذر إرسال الرسالة في البث المباشر.'
    );
  }
}

export async function fsSendTikbookPkInvite(params: {
  fromStreamId: string;
  fromOwnerId: string;
  fromName: string;
  fromCharacterId: TikbookLiveCharacterId;
  targetStreamId?: string;
  targetHasLiveStream?: boolean;
  targetOwnerId: string;
  targetName: string;
  targetCharacterId: TikbookLiveCharacterId;
  durationSec: number;
}): Promise<void> {
  const cleanFromStreamId = (params.fromStreamId ?? '').trim();
  const cleanFromOwnerId = (params.fromOwnerId ?? '').trim();
  const cleanTargetOwnerId = (params.targetOwnerId ?? '').trim();

  if (
    !isValidFirestoreDocId(cleanFromStreamId, 64) ||
    !cleanFromOwnerId ||
    !cleanTargetOwnerId ||
    cleanTargetOwnerId === cleanFromOwnerId
  ) {
    console.error('[fsSendTikbookPkInvite] Invalid PK invite identifiers', {
      functionName: 'fsSendTikbookPkInvite',
      path: `tikbookLiveStreams/${cleanFromStreamId}`,
      payload: stripUndefined(params as unknown as Record<string, unknown>),
    });
    throw new Error('بيانات المضيف أو الخصم غير صالحة لإرسال دعوة الجولة.');
  }

  const rawTargetStreamId = (params.targetStreamId ?? '').trim();
  const cleanTargetStreamId = clampStr(
    rawTargetStreamId ||
      `pk-chat-${cleanFromStreamId}-${cleanTargetOwnerId}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
    64
  );
  const isVirtualTargetStream =
    params.targetHasLiveStream === false || cleanTargetStreamId.startsWith('pk-chat-');

  if (!isValidFirestoreDocId(cleanTargetStreamId, 64)) {
    console.error('[fsSendTikbookPkInvite] Invalid targetStreamId', {
      functionName: 'fsSendTikbookPkInvite',
      path: `tikbookLiveStreams/${cleanTargetStreamId}`,
      payload: stripUndefined(params as unknown as Record<string, unknown>),
    });
    throw new Error('معرّف بث الخصم غير صالح.');
  }

  const fromPath = `tikbookLiveStreams/${cleanFromStreamId}`;
  const fromRef = doc(db, 'tikbookLiveStreams', cleanFromStreamId);
  const fromSnap = await getDoc(fromRef).catch((error) =>
    logAndThrowPkFirestoreError(
      'fsSendTikbookPkInvite',
      fromPath,
      { step: 'getDoc_from', cleanFromStreamId },
      error,
      'تعذر التحقق من بثك المباشر في قاعدة البيانات.'
    )
  );
  if (!fromSnap.exists()) {
    console.error('[fsSendTikbookPkInvite] Host stream document not found', {
      functionName: 'fsSendTikbookPkInvite',
      path: fromPath,
      payload: stripUndefined(params as unknown as Record<string, unknown>),
    });
    throw new Error('مستند بثك المباشر غير موجود في قاعدة البيانات.');
  }
  const fromData = fromSnap.data() as Partial<TikbookLiveStream>;
  if (fromData.status !== 'live') {
    throw new Error('بثك المباشر قد انتهى ولا يمكن إرسال دعوة جولة.');
  }

  const safeDuration = Math.max(10, Math.min(3600, Math.round(params.durationSec)));
  const safeFromChar = normalizeLiveCharId(params.fromCharacterId, 'broadcaster');
  const safeTargetChar = normalizeLiveCharId(params.targetCharacterId, 'suit');

  const hostInvitePayload = stripUndefined({
    pkInviteStatus: 'sent',
    pkInviteTargetStreamId: cleanTargetStreamId,
    pkInviteTargetOwnerId: clampStr(cleanTargetOwnerId, 64),
    pkInviteTargetName: clampStr((params.targetName || 'المنافس').trim(), 80),
    pkInviteTargetCharacterId: safeTargetChar,
    pkDurationSec: safeDuration,
    pkWinner: '',
  });

  try {
    await setDoc(fromRef, hostInvitePayload, { merge: true });
  } catch (error) {
    logAndThrowPkFirestoreError(
      'fsSendTikbookPkInvite',
      fromPath,
      hostInvitePayload,
      error,
      'تعذر حفظ دعوة الجولة في مستند بثك المباشر.'
    );
  }

  if (!isVirtualTargetStream && cleanTargetStreamId !== cleanFromStreamId) {
    const targetPath = `tikbookLiveStreams/${cleanTargetStreamId}`;
    const targetRef = doc(db, 'tikbookLiveStreams', cleanTargetStreamId);
    const targetSnap = await getDoc(targetRef).catch((error) =>
      logAndThrowPkFirestoreError(
        'fsSendTikbookPkInvite',
        targetPath,
        { step: 'getDoc_target', cleanTargetStreamId },
        error,
        'تعذر التحقق من بث الخصم في قاعدة البيانات.'
      )
    );
    if (targetSnap.exists()) {
      const targetData = targetSnap.data() as Partial<TikbookLiveStream>;
      if (targetData.status === 'live') {
        const targetInvitePayload = stripUndefined({
          pkInviteStatus: 'received',
          pkInviteFromStreamId: clampStr(cleanFromStreamId, 64),
          pkInviteFromOwnerId: clampStr(cleanFromOwnerId, 64),
          pkInviteFromName: clampStr((params.fromName || 'المضيف').trim(), 80),
          pkInviteFromCharacterId: safeFromChar,
          pkDurationSec: safeDuration,
          pkWinner: '',
        });
        try {
          await setDoc(targetRef, targetInvitePayload, { merge: true });
        } catch (error) {
          logAndThrowPkFirestoreError(
            'fsSendTikbookPkInvite',
            targetPath,
            targetInvitePayload,
            error,
            'تعذر إيصال دعوة الجولة إلى بث الخصم في قاعدة البيانات.'
          );
        }
      }
    }
  }
}

export async function fsCancelTikbookPkInvite(params: {
  fromStreamId: string;
  targetStreamId?: string;
}): Promise<void> {
  const cleanFromStreamId = (params.fromStreamId ?? '').trim();
  if (!isValidFirestoreDocId(cleanFromStreamId, 64)) {
    console.error('[fsCancelTikbookPkInvite] Invalid fromStreamId', {
      functionName: 'fsCancelTikbookPkInvite',
      path: `tikbookLiveStreams/${params.fromStreamId ?? ''}`,
      payload: stripUndefined(params as unknown as Record<string, unknown>),
    });
    throw new Error('معرّف البث غير صالح لإلغاء الدعوة.');
  }

  const fromPath = `tikbookLiveStreams/${cleanFromStreamId}`;
  const fromRef = doc(db, 'tikbookLiveStreams', cleanFromStreamId);
  const fromSnap = await getDoc(fromRef).catch((error) =>
    logAndThrowPkFirestoreError(
      'fsCancelTikbookPkInvite',
      fromPath,
      stripUndefined(params as unknown as Record<string, unknown>),
      error,
      'تعذر التحقق من مستند البث عند إلغاء الدعوة.'
    )
  );

  if (fromSnap.exists()) {
    const clearHostPayload = stripUndefined({
      pkInviteStatus: 'none',
      pkInviteTargetStreamId: '',
      pkInviteTargetOwnerId: '',
      pkInviteTargetName: '',
    });
    try {
      await setDoc(fromRef, clearHostPayload, { merge: true });
    } catch (error) {
      logAndThrowPkFirestoreError(
        'fsCancelTikbookPkInvite',
        fromPath,
        clearHostPayload,
        error,
        'تعذر إلغاء دعوة التحدي في مستند بثك.'
      );
    }
  }

  const cleanTargetStreamId = (params.targetStreamId ?? '').trim();
  if (
    cleanTargetStreamId &&
    !cleanTargetStreamId.startsWith('pk-chat-') &&
    isValidFirestoreDocId(cleanTargetStreamId, 64) &&
    cleanTargetStreamId !== cleanFromStreamId
  ) {
    const targetPath = `tikbookLiveStreams/${cleanTargetStreamId}`;
    const targetRef = doc(db, 'tikbookLiveStreams', cleanTargetStreamId);
    const targetSnap = await getDoc(targetRef).catch(() => null);
    if (targetSnap?.exists()) {
      const clearTargetPayload = stripUndefined({
        pkInviteStatus: 'none',
        pkInviteFromStreamId: '',
        pkInviteFromOwnerId: '',
        pkInviteFromName: '',
      });
      try {
        await setDoc(targetRef, clearTargetPayload, { merge: true });
      } catch (error) {
        logAndThrowPkFirestoreError(
          'fsCancelTikbookPkInvite',
          targetPath,
          clearTargetPayload,
          error,
          'تعذر مسح الدعوة من بث الطرف الآخر.'
        );
      }
    }
  }
}

export async function fsRespondTikbookPkInvite(params: {
  accept: boolean;
  matchId: string;
  hostStreamId: string;
  hostOwnerId: string;
  hostName: string;
  hostCharacterId: TikbookLiveCharacterId;
  opponentStreamId: string;
  hasLiveOpponentStream?: boolean;
  opponentOwnerId: string;
  opponentName: string;
  opponentCharacterId: TikbookLiveCharacterId;
  opponentBackdropId?: TikbookLiveBackdropId;
  durationSec: number;
  startedAt: string;
  endsAt: string;
  hostSysMsg?: TikbookLiveMessage;
  opponentSysMsg?: TikbookLiveMessage;
}): Promise<void> {
  const cleanHostStreamId = (params.hostStreamId ?? '').trim();
  const cleanHostOwnerId = (params.hostOwnerId ?? '').trim();
  const cleanOpponentOwnerId = (params.opponentOwnerId ?? '').trim();
  const cleanMatchId = (params.matchId ?? '').trim();
  const rawOppStreamId = (params.opponentStreamId ?? '').trim();
  const fallbackVirtualOppId = `pk-chat-${cleanHostStreamId}-${cleanOpponentOwnerId}`
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 64);
  const cleanOppStreamId = clampStr(
    rawOppStreamId && rawOppStreamId !== cleanHostStreamId ? rawOppStreamId : fallbackVirtualOppId,
    64
  );
  const isVirtualOppStream =
    params.hasLiveOpponentStream === false || cleanOppStreamId.startsWith('pk-chat-');

  if (!isValidFirestoreDocId(cleanHostStreamId, 64)) {
    console.error('[fsRespondTikbookPkInvite] Invalid or empty hostStreamId', {
      functionName: 'fsRespondTikbookPkInvite',
      path: `tikbookLiveStreams/${params.hostStreamId ?? ''}`,
      payload: stripUndefined(params as unknown as Record<string, unknown>),
    });
    throw new Error('معرّف بث المضيف غير صالح أو فارغ.');
  }

  if (!cleanHostOwnerId || !cleanOpponentOwnerId || cleanHostOwnerId === cleanOpponentOwnerId) {
    console.error('[fsRespondTikbookPkInvite] Invalid hostOwnerId or opponentOwnerId', {
      functionName: 'fsRespondTikbookPkInvite',
      path: `tikbookLiveStreams/${cleanHostStreamId}`,
      payload: stripUndefined(params as unknown as Record<string, unknown>),
    });
    throw new Error('معرّف المضيف أو الخصم غير صالح أو فارغ.');
  }

  if (params.accept && !isValidFirestoreDocId(cleanMatchId, 64)) {
    console.error('[fsRespondTikbookPkInvite] Invalid matchId', {
      functionName: 'fsRespondTikbookPkInvite',
      path: `tikbookLiveStreams/${cleanHostStreamId}`,
      payload: stripUndefined(params as unknown as Record<string, unknown>),
    });
    throw new Error('معرّف جولة التحدي غير صالح.');
  }

  if (!isValidFirestoreDocId(cleanOppStreamId, 64)) {
    console.error('[fsRespondTikbookPkInvite] Invalid opponentStreamId', {
      functionName: 'fsRespondTikbookPkInvite',
      path: `tikbookLiveStreams/${cleanOppStreamId}`,
      payload: stripUndefined(params as unknown as Record<string, unknown>),
    });
    throw new Error('معرّف بث الخصم غير صالح.');
  }

  const hostPath = `tikbookLiveStreams/${cleanHostStreamId}`;
  const hostRef = doc(db, 'tikbookLiveStreams', cleanHostStreamId);

  const hostSnap = await getDoc(hostRef).catch((error) =>
    logAndThrowPkFirestoreError(
      'fsRespondTikbookPkInvite',
      hostPath,
      { step: 'getDoc_host', cleanHostStreamId },
      error,
      'تعذر قراءة بيانات بث المضيف من قاعدة البيانات.'
    )
  );

  if (!hostSnap.exists()) {
    console.error('[fsRespondTikbookPkInvite] Host stream document does not exist', {
      functionName: 'fsRespondTikbookPkInvite',
      path: hostPath,
      payload: {
        cleanHostStreamId,
        cleanOppStreamId,
        cleanOpponentOwnerId,
        accept: params.accept,
      },
    });
    throw new Error('مستند بث المضيف غير موجود في قاعدة البيانات (ربما انتهى البث).');
  }

  const hostData = hostSnap.data() as Partial<TikbookLiveStream>;
  if (hostData.status !== 'live') {
    console.error('[fsRespondTikbookPkInvite] Host stream is no longer live', {
      functionName: 'fsRespondTikbookPkInvite',
      path: hostPath,
      payload: { hostStatus: hostData.status, accept: params.accept },
    });
    throw new Error('البث المرسل للدعوة قد انتهى ولم يعد نشطاً.');
  }

  const shouldCheckLiveOppDoc = !isVirtualOppStream && cleanOppStreamId !== cleanHostStreamId;
  const oppPath = shouldCheckLiveOppDoc ? `tikbookLiveStreams/${cleanOppStreamId}` : '';
  const oppRef = shouldCheckLiveOppDoc ? doc(db, 'tikbookLiveStreams', cleanOppStreamId) : null;
  const oppSnap = oppRef
    ? await getDoc(oppRef).catch((error) =>
        logAndThrowPkFirestoreError(
          'fsRespondTikbookPkInvite',
          oppPath,
          { step: 'getDoc_opponent', cleanOppStreamId },
          error,
          'تعذر قراءة بيانات بثك المباشر من قاعدة البيانات.'
        )
      )
    : null;
  const oppData = oppSnap && oppSnap.exists() ? (oppSnap.data() as Partial<TikbookLiveStream>) : null;

  if (!params.accept) {
    const hostDeclinePayload = stripUndefined({
      pkInviteStatus: 'none',
      pkInviteTargetStreamId: '',
      pkInviteTargetOwnerId: '',
      pkInviteTargetName: '',
    });
    try {
      await setDoc(hostRef, hostDeclinePayload, { merge: true });
    } catch (error) {
      logAndThrowPkFirestoreError(
        'fsRespondTikbookPkInvite',
        hostPath,
        hostDeclinePayload,
        error,
        'تعذر تحديث حالة رفض الدعوة في مستند بث المضيف.'
      );
    }

    if (oppRef && oppSnap && oppSnap.exists() && oppData?.status === 'live') {
      const oppDeclinePayload = stripUndefined({
        pkInviteStatus: 'none',
        pkInviteFromStreamId: '',
        pkInviteFromOwnerId: '',
        pkInviteFromName: '',
      });
      try {
        await setDoc(oppRef, oppDeclinePayload, { merge: true });
      } catch (error) {
        logAndThrowPkFirestoreError(
          'fsRespondTikbookPkInvite',
          oppPath,
          oppDeclinePayload,
          error,
          'تعذر مسح دعوة الجولة من مستند بثك.'
        );
      }
    }

    if (params.hostSysMsg && isValidFirestoreDocId(params.hostSysMsg.id, 64)) {
      const msgPath = `tikbookLiveMessages/${params.hostSysMsg.id}`;
      const msgPayload = stripUndefined(sanitizeTikbookLiveMessage(params.hostSysMsg));
      try {
        await setDoc(doc(db, 'tikbookLiveMessages', params.hostSysMsg.id), msgPayload, {
          merge: true,
        });
      } catch (error) {
        console.error('[fsRespondTikbookPkInvite] Failed to write decline system message', {
          functionName: 'fsRespondTikbookPkInvite',
          path: msgPath,
          payload: msgPayload,
          error,
        });
      }
    }
    return;
  }

  if (hostData.pkActive) {
    if (hostData.pkOpponentOwnerId === cleanOpponentOwnerId) {
      if (oppRef && oppSnap && oppSnap.exists() && oppData?.status === 'live') {
        const oppIdempotentMergePayload = stripUndefined({
          status: 'ended',
          endedReason: 'pk_merged',
          endedAt: clampStr(params.startedAt, 64),
          pkRedirectStreamId: clampStr(cleanHostStreamId, 64),
          pkActive: false,
          pkInviteStatus: 'none',
          pkInviteFromStreamId: '',
          pkInviteFromOwnerId: '',
          pkInviteFromName: '',
          pkInviteTargetStreamId: '',
          pkInviteTargetOwnerId: '',
          pkInviteTargetName: '',
        });
        try {
          await setDoc(oppRef, oppIdempotentMergePayload, { merge: true });
        } catch (error) {
          logAndThrowPkFirestoreError(
            'fsRespondTikbookPkInvite',
            oppPath,
            oppIdempotentMergePayload,
            error,
            'تعذر إغلاق بثك بعد تفعيل الجولة.'
          );
        }
      }
      return;
    }
    throw new Error('بدأ المضيف جولة تحدي مع منافس آخر بالفعل.');
  }

  const hostInviteMatches =
    hostData.pkInviteStatus === 'sent' &&
    (!hostData.pkInviteTargetOwnerId || hostData.pkInviteTargetOwnerId === cleanOpponentOwnerId);
  const oppInviteMatches = Boolean(
    oppData &&
      oppData.pkInviteStatus === 'received' &&
      oppData.pkInviteFromStreamId === cleanHostStreamId
  );

  if (!hostInviteMatches && !oppInviteMatches) {
    console.error('[fsRespondTikbookPkInvite] Invite is no longer active or does not match opponent', {
      functionName: 'fsRespondTikbookPkInvite',
      path: hostPath,
      payload: {
        hostInviteStatus: hostData.pkInviteStatus ?? '',
        hostInviteTargetOwnerId: hostData.pkInviteTargetOwnerId ?? '',
        oppInviteStatus: oppData?.pkInviteStatus ?? '',
        oppInviteFromStreamId: oppData?.pkInviteFromStreamId ?? '',
        cleanOpponentOwnerId,
        cleanOppStreamId,
      },
    });
    throw new Error('لم تعد دعوة التحدي نشطة أو تم إلغاؤها من المضيف.');
  }

  const safeDuration = Math.max(10, Math.min(3600, Math.round(Number(params.durationSec) || 180)));
  const safeHostChar = normalizeLiveCharId(params.hostCharacterId || hostData.characterId, 'broadcaster');
  const safeOppChar = normalizeLiveCharId(params.opponentCharacterId || oppData?.characterId, 'suit');
  const safeOppBackdrop = normalizeLiveBackdropId(
    params.opponentBackdropId || oppData?.backdropId || hostData.backdropId,
    'arena'
  );

  const hostAcceptPayload = stripUndefined({
    pkActive: true,
    pkMatchId: clampStr(cleanMatchId, 64),
    pkHostStreamId: clampStr(cleanHostStreamId, 64),
    pkHostOwnerId: clampStr(cleanHostOwnerId, 64),
    pkHostName: clampStr((params.hostName || hostData.broadcasterName || 'المضيف').trim(), 80),
    pkHostCharacterId: safeHostChar,
    pkOpponentStreamId: clampStr(cleanOppStreamId, 64),
    pkOpponentOwnerId: clampStr(cleanOpponentOwnerId, 64),
    pkOpponentName: clampStr((params.opponentName || 'المنافس').trim(), 80),
    pkOpponentCharacterId: safeOppChar,
    pkOpponentBackdropId: safeOppBackdrop,
    pkOpponentSpeech: '',
    pkOpponentSpeechAt: '',
    pkHostScore: 0,
    pkOpponentScore: 0,
    pkMultiplier: 1,
    pkDurationSec: safeDuration,
    pkStartedAt: clampStr(params.startedAt, 64),
    pkEndsAt: clampStr(params.endsAt, 64),
    pkWinner: '',
    pkInviteStatus: 'none',
    pkInviteFromStreamId: '',
    pkInviteFromOwnerId: '',
    pkInviteFromName: '',
    pkInviteTargetStreamId: '',
    pkInviteTargetOwnerId: '',
    pkInviteTargetName: '',
  });

  try {
    await setDoc(hostRef, hostAcceptPayload, { merge: true });
  } catch (error) {
    logAndThrowPkFirestoreError(
      'fsRespondTikbookPkInvite',
      hostPath,
      hostAcceptPayload,
      error,
      'تعذر تحديث مستند بث المضيف لبدء الجولة المباشرة.'
    );
  }

  if (oppRef && oppSnap && oppSnap.exists() && oppData?.status === 'live') {
    const oppMergePayload = stripUndefined({
      status: 'ended',
      endedReason: 'pk_merged',
      endedAt: clampStr(params.startedAt, 64),
      pkRedirectStreamId: clampStr(cleanHostStreamId, 64),
      pkActive: false,
      pkInviteStatus: 'none',
      pkInviteFromStreamId: '',
      pkInviteFromOwnerId: '',
      pkInviteFromName: '',
      pkInviteTargetStreamId: '',
      pkInviteTargetOwnerId: '',
      pkInviteTargetName: '',
    });
    try {
      await setDoc(oppRef, oppMergePayload, { merge: true });
    } catch (error) {
      logAndThrowPkFirestoreError(
        'fsRespondTikbookPkInvite',
        oppPath,
        oppMergePayload,
        error,
        'بدأت الجولة ولكن تعذر تحديث وإغلاق مستند بثك السابق.'
      );
    }
  }

  if (params.hostSysMsg && isValidFirestoreDocId(params.hostSysMsg.id, 64)) {
    const hostMsgPath = `tikbookLiveMessages/${params.hostSysMsg.id}`;
    const hostMsgPayload = stripUndefined(sanitizeTikbookLiveMessage(params.hostSysMsg));
    try {
      await setDoc(doc(db, 'tikbookLiveMessages', params.hostSysMsg.id), hostMsgPayload, {
        merge: true,
      });
    } catch (error) {
      console.error('[fsRespondTikbookPkInvite] Failed to write host start message', {
        functionName: 'fsRespondTikbookPkInvite',
        path: hostMsgPath,
        payload: hostMsgPayload,
        error,
      });
    }
  }

  if (
    shouldCheckLiveOppDoc &&
    params.opponentSysMsg &&
    isValidFirestoreDocId(params.opponentSysMsg.id, 64)
  ) {
    const oppMsgPath = `tikbookLiveMessages/${params.opponentSysMsg.id}`;
    const oppMsgPayload = stripUndefined(sanitizeTikbookLiveMessage(params.opponentSysMsg));
    try {
      await setDoc(doc(db, 'tikbookLiveMessages', params.opponentSysMsg.id), oppMsgPayload, {
        merge: true,
      });
    } catch (error) {
      console.error('[fsRespondTikbookPkInvite] Failed to write opponent merge message', {
        functionName: 'fsRespondTikbookPkInvite',
        path: oppMsgPath,
        payload: oppMsgPayload,
        error,
      });
    }
  }
}

export async function fsSetTikbookPkMultiplier(
  streamId: string,
  multiplier: 1 | 2 | 3 | 5,
  partnerStreamId?: string
): Promise<void> {
  const cleanStreamId = (streamId ?? '').trim();
  if (!isValidFirestoreDocId(cleanStreamId, 64)) {
    console.error('[fsSetTikbookPkMultiplier] Invalid streamId', {
      functionName: 'fsSetTikbookPkMultiplier',
      path: `tikbookLiveStreams/${streamId ?? ''}`,
      payload: { streamId, multiplier, partnerStreamId },
    });
    throw new Error('معرّف البث غير صالح لتحديث المضاعف.');
  }

  const streamPath = `tikbookLiveStreams/${cleanStreamId}`;
  const streamRef = doc(db, 'tikbookLiveStreams', cleanStreamId);
  const streamSnap = await getDoc(streamRef).catch((error) =>
    logAndThrowPkFirestoreError(
      'fsSetTikbookPkMultiplier',
      streamPath,
      { multiplier },
      error,
      'تعذر التحقق من مستند البث لتحديث المضاعف.'
    )
  );
  if (!streamSnap.exists()) {
    throw new Error('مستند البث غير موجود في قاعدة البيانات.');
  }

  const multPayload = { pkMultiplier: multiplier };
  try {
    await setDoc(streamRef, multPayload, { merge: true });
  } catch (error) {
    logAndThrowPkFirestoreError(
      'fsSetTikbookPkMultiplier',
      streamPath,
      multPayload,
      error,
      'تعذر تحديث مضاعف النقاط في قاعدة البيانات.'
    );
  }

  const cleanPartnerId = (partnerStreamId ?? '').trim();
  if (
    cleanPartnerId &&
    !cleanPartnerId.startsWith('pk-chat-') &&
    isValidFirestoreDocId(cleanPartnerId, 64) &&
    cleanPartnerId !== cleanStreamId
  ) {
    const partnerPath = `tikbookLiveStreams/${cleanPartnerId}`;
    const partnerRef = doc(db, 'tikbookLiveStreams', cleanPartnerId);
    const partnerSnap = await getDoc(partnerRef).catch(() => null);
    if (partnerSnap?.exists()) {
      try {
        await setDoc(partnerRef, multPayload, { merge: true });
      } catch (error) {
        logAndThrowPkFirestoreError(
          'fsSetTikbookPkMultiplier',
          partnerPath,
          multPayload,
          error,
          'تعذر مزامنة مضاعف النقاط مع بث الطرف الآخر.'
        );
      }
    }
  }
}

export async function fsEndTikbookPkBattle(params: {
  streamId: string;
  partnerStreamId?: string;
  winner: 'host' | 'opponent' | 'draw';
  systemMsg?: TikbookLiveMessage;
  partnerSystemMsg?: TikbookLiveMessage;
}): Promise<void> {
  const cleanStreamId = (params.streamId ?? '').trim();
  if (!isValidFirestoreDocId(cleanStreamId, 64)) {
    console.error('[fsEndTikbookPkBattle] Invalid streamId', {
      functionName: 'fsEndTikbookPkBattle',
      path: `tikbookLiveStreams/${params.streamId ?? ''}`,
      payload: stripUndefined(params as unknown as Record<string, unknown>),
    });
    throw new Error('معرّف البث غير صالح لإنهاء الجولة.');
  }

  const streamPath = `tikbookLiveStreams/${cleanStreamId}`;
  const streamRef = doc(db, 'tikbookLiveStreams', cleanStreamId);
  const streamSnap = await getDoc(streamRef).catch((error) =>
    logAndThrowPkFirestoreError(
      'fsEndTikbookPkBattle',
      streamPath,
      stripUndefined(params as unknown as Record<string, unknown>),
      error,
      'تعذر التحقق من مستند البث عند إنهاء الجولة.'
    )
  );
  if (!streamSnap.exists()) {
    throw new Error('مستند البث المستهدف غير موجود في قاعدة البيانات.');
  }

  const endPayload = {
    pkActive: false,
    pkWinner: params.winner,
    pkInviteStatus: 'none',
  };

  const ops: BatchOp[] = [
    {
      type: 'set',
      merge: true,
      col: 'tikbookLiveStreams',
      id: cleanStreamId,
      data: endPayload,
    },
  ];

  const cleanPartnerId = (params.partnerStreamId ?? '').trim();
  if (
    cleanPartnerId &&
    !cleanPartnerId.startsWith('pk-chat-') &&
    isValidFirestoreDocId(cleanPartnerId, 64) &&
    cleanPartnerId !== cleanStreamId
  ) {
    const partnerSnap = await getDoc(doc(db, 'tikbookLiveStreams', cleanPartnerId)).catch(() => null);
    if (partnerSnap?.exists()) {
      ops.push({
        type: 'set',
        merge: true,
        col: 'tikbookLiveStreams',
        id: cleanPartnerId,
        data: endPayload,
      });
    }
  }

  if (params.systemMsg && isValidFirestoreDocId(params.systemMsg.id, 64)) {
    ops.push({
      type: 'set',
      merge: true,
      col: 'tikbookLiveMessages',
      id: params.systemMsg.id,
      data: sanitizeTikbookLiveMessage(params.systemMsg),
    });
  }
  if (params.partnerSystemMsg && isValidFirestoreDocId(params.partnerSystemMsg.id, 64)) {
    ops.push({
      type: 'set',
      merge: true,
      col: 'tikbookLiveMessages',
      id: params.partnerSystemMsg.id,
      data: sanitizeTikbookLiveMessage(params.partnerSystemMsg),
    });
  }
  await commitBatchOps(ops, 'fsEndTikbookPkBattle');
}

export async function fsClearTikbookPkBattle(
  streamId: string,
  partnerStreamId?: string
): Promise<void> {
  const cleanStreamId = (streamId ?? '').trim();
  if (!isValidFirestoreDocId(cleanStreamId, 64)) return;
  const streamRef = doc(db, 'tikbookLiveStreams', cleanStreamId);
  const streamSnap = await getDoc(streamRef).catch(() => null);
  if (!streamSnap?.exists()) return;
  const streamData = streamSnap.data() as Partial<TikbookLiveStream>;
  if (streamData.pkActive) return;

  const clearPayload = {
    pkActive: false,
    pkMatchId: '',
    pkHostStreamId: '',
    pkHostOwnerId: '',
    pkHostName: '',
    pkOpponentStreamId: '',
    pkOpponentOwnerId: '',
    pkOpponentName: '',
    pkOpponentBackdropId: '',
    pkOpponentSpeech: '',
    pkOpponentSpeechAt: '',
    pkHostScore: 0,
    pkOpponentScore: 0,
    pkMultiplier: 1,
    pkWinner: '',
    pkInviteStatus: 'none',
  };

  const ops: BatchOp[] = [
    {
      type: 'set',
      merge: true,
      col: 'tikbookLiveStreams',
      id: cleanStreamId,
      data: clearPayload,
    },
  ];
  const cleanPartnerId = (partnerStreamId ?? '').trim();
  if (
    cleanPartnerId &&
    !cleanPartnerId.startsWith('pk-chat-') &&
    isValidFirestoreDocId(cleanPartnerId, 64) &&
    cleanPartnerId !== cleanStreamId
  ) {
    const partnerSnap = await getDoc(doc(db, 'tikbookLiveStreams', cleanPartnerId)).catch(() => null);
    if (partnerSnap?.exists()) {
      ops.push({
        type: 'set',
        merge: true,
        col: 'tikbookLiveStreams',
        id: cleanPartnerId,
        data: clearPayload,
      });
    }
  }
  await commitBatchOps(ops, 'fsClearTikbookPkBattle');
}

export async function fsIncrementTikbookLiveLikes(
  streamId: string,
  delta: number,
  pkTargetSide?: 'host' | 'opponent',
  pkMultiplier?: 1 | 2 | 3 | 5,
  pkPartnerStreamId?: string
): Promise<void> {
  const cleanStreamId = (streamId ?? '').trim();
  if (!isValidFirestoreDocId(cleanStreamId, 64)) {
    console.error('[fsIncrementTikbookLiveLikes] Invalid streamId', {
      functionName: 'fsIncrementTikbookLiveLikes',
      path: `tikbookLiveStreams/${streamId ?? ''}`,
      payload: { streamId, delta, pkTargetSide, pkMultiplier, pkPartnerStreamId },
    });
    return;
  }
  const safeDelta = Math.max(1, Math.min(200, Math.round(delta)));
  const mult = pkMultiplier === 2 || pkMultiplier === 3 || pkMultiplier === 5 ? pkMultiplier : 1;
  const updateData: Record<string, unknown> = {
    likesCount: increment(safeDelta),
  };
  const partnerScoreUpdate: Record<string, unknown> = {};
  if (pkTargetSide === 'host') {
    updateData.pkHostScore = increment(safeDelta * mult);
    partnerScoreUpdate.pkHostScore = increment(safeDelta * mult);
  } else if (pkTargetSide === 'opponent') {
    updateData.pkOpponentScore = increment(safeDelta * mult);
    partnerScoreUpdate.pkOpponentScore = increment(safeDelta * mult);
  }
  const ops: BatchOp[] = [
    {
      type: 'set',
      merge: true,
      col: 'tikbookLiveStreams',
      id: cleanStreamId,
      data: updateData,
    },
  ];
  const cleanPartnerId = (pkPartnerStreamId ?? '').trim();
  if (
    cleanPartnerId &&
    !cleanPartnerId.startsWith('pk-chat-') &&
    isValidFirestoreDocId(cleanPartnerId, 64) &&
    cleanPartnerId !== cleanStreamId &&
    Object.keys(partnerScoreUpdate).length > 0
  ) {
    ops.push({
      type: 'set',
      merge: true,
      col: 'tikbookLiveStreams',
      id: cleanPartnerId,
      data: partnerScoreUpdate,
    });
  }
  await commitBatchOps(ops, 'fsIncrementTikbookLiveLikes');
}

export async function fsSendTikbookLiveGift(params: {
  streamId: string;
  pkPartnerStreamId?: string;
  supporterCitizenId: string;
  broadcasterCitizenId: string | null;
  giftAmount: number;
  liveMessage: TikbookLiveMessage;
  giftRecord: TikbookLiveGiftRecord;
  bankTx: BankTransaction | null;
  pkTargetSide?: 'host' | 'opponent';
  pkPointsDelta?: number;
}): Promise<void> {
  const cleanStreamId = (params.streamId ?? '').trim();
  const cleanSupporterId = (params.supporterCitizenId ?? '').trim();
  if (!isValidFirestoreDocId(cleanStreamId, 64) || !isValidFirestoreDocId(cleanSupporterId, 64)) {
    console.error('[fsSendTikbookLiveGift] Invalid streamId or supporterCitizenId', {
      functionName: 'fsSendTikbookLiveGift',
      path: `tikbookLiveStreams/${cleanStreamId}`,
      payload: stripUndefined(params as unknown as Record<string, unknown>),
    });
    throw new Error('بيانات البث أو الداعم غير صالحة لإرسال الهدية.');
  }

  const streamUpdateData: Record<string, unknown> = {
    giftsCount: increment(1),
    totalGiftsValue: increment(Math.abs(params.giftAmount)),
  };
  const partnerScoreUpdate: Record<string, unknown> = {};
  if (params.pkTargetSide === 'host' && params.pkPointsDelta && params.pkPointsDelta > 0) {
    const pts = Math.round(params.pkPointsDelta);
    streamUpdateData.pkHostScore = increment(pts);
    partnerScoreUpdate.pkHostScore = increment(pts);
  } else if (
    params.pkTargetSide === 'opponent' &&
    params.pkPointsDelta &&
    params.pkPointsDelta > 0
  ) {
    const pts = Math.round(params.pkPointsDelta);
    streamUpdateData.pkOpponentScore = increment(pts);
    partnerScoreUpdate.pkOpponentScore = increment(pts);
  }

  const ops: BatchOp[] = [
    {
      type: 'update',
      col: 'citizens',
      id: cleanSupporterId,
      data: { balance: increment(-Math.abs(params.giftAmount)) },
    },
    {
      type: 'set',
      merge: true,
      col: 'tikbookLiveStreams',
      id: cleanStreamId,
      data: streamUpdateData,
    },
    {
      type: 'set',
      merge: true,
      col: 'tikbookLiveMessages',
      id: params.liveMessage.id,
      data: sanitizeTikbookLiveMessage(params.liveMessage),
    },
    {
      type: 'set',
      merge: true,
      col: 'tikbookLiveGiftRecords',
      id: params.giftRecord.id,
      data: sanitizeTikbookLiveGiftRecord(params.giftRecord),
    },
  ];
  const cleanPartnerId = (params.pkPartnerStreamId ?? '').trim();
  if (
    cleanPartnerId &&
    !cleanPartnerId.startsWith('pk-chat-') &&
    isValidFirestoreDocId(cleanPartnerId, 64) &&
    cleanPartnerId !== cleanStreamId &&
    Object.keys(partnerScoreUpdate).length > 0
  ) {
    ops.push({
      type: 'set',
      merge: true,
      col: 'tikbookLiveStreams',
      id: cleanPartnerId,
      data: partnerScoreUpdate,
    });
  }
  if (
    params.broadcasterCitizenId &&
    isValidFirestoreDocId(params.broadcasterCitizenId, 64) &&
    params.broadcasterCitizenId !== cleanSupporterId
  ) {
    ops.push({
      type: 'update',
      col: 'citizens',
      id: params.broadcasterCitizenId,
      data: { balance: increment(Math.abs(params.giftAmount)) },
    });
  }
  if (params.bankTx && isValidFirestoreDocId(params.bankTx.id, 64)) {
    ops.push({
      type: 'set',
      merge: true,
      col: 'bankTransactions',
      id: params.bankTx.id,
      data: sanitizeBankTx(params.bankTx),
    });
  }
  await commitBatchOps(ops, 'fsSendTikbookLiveGift');
}

export async function fsSetTikbookLiveBan(
  ban: TikbookLiveBan,
  isBanned: boolean,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    isBanned
      ? { type: 'set', col: 'tikbookLiveBans', id: ban.id, data: sanitizeTikbookLiveBan(ban) }
      : { type: 'delete', col: 'tikbookLiveBans', id: ban.id },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

// ==================== CHAT READ RECEIPTS, LIVE VIEWERS, CITY MAP PINS & MINISTRY ANNOUNCEMENTS ====================

export async function fsMarkDirectMessagesRead(
  messageIds: string[],
  readBy: string,
  readAt: string
): Promise<void> {
  if (!messageIds.length) return;
  const ops: BatchOp[] = messageIds.map((id) => ({
    type: 'update',
    col: 'messages',
    id,
    data: {
      readAt: clampStr(readAt, 64),
      readBy: clampStr(readBy, 64),
    },
  }));
  await commitBatchOps(ops);
}

export async function fsUpsertLiveViewer(viewer: TikbookLiveViewer): Promise<void> {
  const cleanId = (viewer.id ?? '').trim();
  const cleanStreamId = (viewer.streamId ?? '').trim();
  const cleanViewerOwnerId = (viewer.viewerOwnerId ?? '').trim();
  if (
    !isValidFirestoreDocId(cleanId, 140) ||
    !isValidFirestoreDocId(cleanStreamId, 64) ||
    !cleanViewerOwnerId
  ) {
    console.error('[fsUpsertLiveViewer] Invalid viewer identifier', {
      functionName: 'fsUpsertLiveViewer',
      path: `tikbookLiveViewers/${cleanId}`,
      payload: viewer,
    });
    return;
  }
  const path = `tikbookLiveViewers/${cleanId}`;
  const payload = stripUndefined(sanitizeTikbookLiveViewer(viewer));
  try {
    await setDoc(doc(db, 'tikbookLiveViewers', cleanId), payload, { merge: true });
  } catch (error) {
    logAndThrowPkFirestoreError(
      'fsUpsertLiveViewer',
      path,
      payload,
      error,
      'تعذر تسجيل وجود المشاهد في البث.'
    );
  }
}

export async function fsRemoveLiveViewer(viewerId: string): Promise<void> {
  if (!viewerId) return;
  try {
    await deleteDoc(doc(db, 'tikbookLiveViewers', viewerId));
  } catch {
    // Ignore stale viewer cleanup errors
  }
}

export async function fsRemoveLiveViewerStrict(viewerId: string): Promise<void> {
  if (!viewerId) return;
  await deleteDoc(doc(db, 'tikbookLiveViewers', viewerId));
}

export async function fsMigrateTikbookLiveViewers(
  fromStreamId: string,
  toStreamId: string,
  viewers: TikbookLiveViewer[]
): Promise<void> {
  const cleanFromId = (fromStreamId ?? '').trim();
  const cleanToId = (toStreamId ?? '').trim();
  if (
    !isValidFirestoreDocId(cleanFromId, 64) ||
    !isValidFirestoreDocId(cleanToId, 64) ||
    cleanFromId === cleanToId ||
    viewers.length === 0
  ) {
    return;
  }

  const targetStreamSnap = await getDoc(doc(db, 'tikbookLiveStreams', cleanToId)).catch((error) => {
    console.error('[fsMigrateTikbookLiveViewers] Failed verifying target stream', {
      functionName: 'fsMigrateTikbookLiveViewers',
      path: `tikbookLiveStreams/${cleanToId}`,
      payload: { cleanFromId, cleanToId },
      error,
    });
    return null;
  });
  if (!targetStreamSnap?.exists()) {
    console.error('[fsMigrateTikbookLiveViewers] Target stream missing for viewer migration', {
      functionName: 'fsMigrateTikbookLiveViewers',
      path: `tikbookLiveStreams/${cleanToId}`,
      payload: { cleanFromId, cleanToId },
    });
    return;
  }

  const nowIso = new Date().toISOString();
  const ops: BatchOp[] = [];
  for (const v of viewers) {
    const cleanViewerOwnerId = (v.viewerOwnerId ?? '').trim();
    if (!cleanViewerOwnerId) continue;
    const sanitizedOwnerPart = cleanViewerOwnerId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const nextViewerId = `${cleanToId}__${sanitizedOwnerPart}`.slice(0, 140);
    if (!isValidFirestoreDocId(nextViewerId, 140)) continue;
    const nextViewer: TikbookLiveViewer = {
      id: nextViewerId,
      streamId: cleanToId,
      viewerOwnerId: cleanViewerOwnerId,
      viewerName: v.viewerName || 'مشاهد',
      lastSeenAt: nowIso,
    };
    ops.push({
      type: 'set',
      merge: true,
      col: 'tikbookLiveViewers',
      id: nextViewer.id,
      data: sanitizeTikbookLiveViewer(nextViewer),
    });
    if (v.id && isValidFirestoreDocId(v.id, 140) && v.id !== nextViewer.id) {
      ops.push({
        type: 'delete',
        col: 'tikbookLiveViewers',
        id: v.id,
      });
    }
  }
  if (ops.length > 0) {
    await commitBatchOps(ops, 'fsMigrateTikbookLiveViewers');
  }
}

export async function fsSaveMapPin(
  pin: MapPin,
  isNew: boolean,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    isNew
      ? { type: 'set', col: 'mapPins', id: pin.id, data: sanitizeMapPin(pin) }
      : {
          type: 'update',
          col: 'mapPins',
          id: pin.id,
          data: {
            name: clampStr((pin.name ?? '').trim() || 'موقع', 120),
            description: clampStr(pin.description ?? '', 500),
            category: pin.category,
            x: normalizeMapCoordinate(pin.x, 50),
            y: normalizeMapCoordinate(pin.y, 50),
            updatedAt: clampStr(pin.updatedAt, 64),
          },
        },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsDeleteMapPin(pinId: string, log?: OperationLog): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'mapPins', id: pinId }];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsCreateMinistryAnnouncement(
  ann: MinistryAnnouncement,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    {
      type: 'set',
      col: 'ministryAnnouncements',
      id: ann.id,
      data: sanitizeMinistryAnnouncement(ann),
    },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsDeleteMinistryAnnouncement(
  annId: string,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'ministryAnnouncements', id: annId }];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

// ==================== CRYPTO / INVESTMENTS SYSTEM ====================

export async function fsExecuteCryptoBuyTrade(params: {
  citizenId: string;
  nextBalance: number;
  holding: CryptoHolding;
  isNewHolding: boolean;
  cryptoTx: CryptoTransaction;
  bankTx: BankTransaction;
  log?: OperationLog;
}): Promise<void> {
  const sanitizedHolding = sanitizeCryptoHolding(params.holding);
  const ops: BatchOp[] = [
    {
      type: 'update',
      col: 'citizens',
      id: params.citizenId,
      data: {
        balance: Math.max(0, Math.min(10000000000, Math.round(Number(params.nextBalance) * 100) / 100)),
      },
    },
    params.isNewHolding
      ? { type: 'set', col: 'cryptoHoldings', id: params.holding.id, data: sanitizedHolding }
      : {
          type: 'update',
          col: 'cryptoHoldings',
          id: params.holding.id,
          data: {
            quantity: sanitizedHolding.quantity,
            avgBuyPrice: sanitizedHolding.avgBuyPrice,
            totalInvestedAmount: sanitizedHolding.totalInvestedAmount,
            totalCostWithFees: sanitizedHolding.totalCostWithFees,
            lastBuyAt: sanitizedHolding.lastBuyAt,
            cooldownUntil: sanitizedHolding.cooldownUntil,
            updatedAt: sanitizedHolding.updatedAt,
          },
        },
    {
      type: 'set',
      col: 'cryptoTransactions',
      id: params.cryptoTx.id,
      data: sanitizeCryptoTransaction(params.cryptoTx),
    },
    {
      type: 'set',
      col: 'bankTransactions',
      id: params.bankTx.id,
      data: sanitizeBankTx(params.bankTx),
    },
  ];
  if (params.log) {
    ops.push({ type: 'set', col: 'logs', id: params.log.id, data: sanitizeLog(params.log) });
  }
  await commitBatchOps(ops);
}

export async function fsExecuteCryptoSellTrade(params: {
  citizenId: string;
  nextBalance: number;
  holding: CryptoHolding;
  deleteHolding: boolean;
  cryptoTx: CryptoTransaction;
  bankTx: BankTransaction;
  log?: OperationLog;
}): Promise<void> {
  const sanitizedHolding = sanitizeCryptoHolding(params.holding);
  const ops: BatchOp[] = [
    {
      type: 'update',
      col: 'citizens',
      id: params.citizenId,
      data: {
        balance: Math.max(0, Math.min(10000000000, Math.round(Number(params.nextBalance) * 100) / 100)),
      },
    },
    params.deleteHolding
      ? { type: 'delete', col: 'cryptoHoldings', id: params.holding.id }
      : {
          type: 'update',
          col: 'cryptoHoldings',
          id: params.holding.id,
          data: {
            quantity: sanitizedHolding.quantity,
            avgBuyPrice: sanitizedHolding.avgBuyPrice,
            totalInvestedAmount: sanitizedHolding.totalInvestedAmount,
            totalCostWithFees: sanitizedHolding.totalCostWithFees,
            lastBuyAt: sanitizedHolding.lastBuyAt,
            cooldownUntil: sanitizedHolding.cooldownUntil,
            updatedAt: sanitizedHolding.updatedAt,
          },
        },
    {
      type: 'set',
      col: 'cryptoTransactions',
      id: params.cryptoTx.id,
      data: sanitizeCryptoTransaction(params.cryptoTx),
    },
    {
      type: 'set',
      col: 'bankTransactions',
      id: params.bankTx.id,
      data: sanitizeBankTx(params.bankTx),
    },
  ];
  if (params.log) {
    ops.push({ type: 'set', col: 'logs', id: params.log.id, data: sanitizeLog(params.log) });
  }
  await commitBatchOps(ops);
}

export async function fsSaveCryptoAssets(
  assets: CryptoAsset[],
  newsItem?: CryptoNewsItem,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = assets.map((asset) => {
    const clean = sanitizeCryptoAsset(asset);
    return {
      type: 'update',
      col: 'cryptoAssets',
      id: asset.id,
      data: {
        currentPrice: clean.currentPrice,
        previousPrice: clean.previousPrice,
        changePercent: clean.changePercent,
        marketStatus: clean.marketStatus,
        rallyStreak: clean.rallyStreak,
        priceHistory: clean.priceHistory,
        updatedAt: clean.updatedAt,
      },
    };
  });
  if (newsItem) {
    ops.push({
      type: 'set',
      col: 'cryptoNews',
      id: newsItem.id,
      data: sanitizeCryptoNewsItem(newsItem),
    });
  }
  if (log) {
    ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  }
  if (ops.length > 0) {
    await commitBatchOps(ops);
  }
}

export async function fsUpdateCryptoMarketSettings(
  settings: CryptoMarketSettings,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    {
      type: 'set',
      col: 'cryptoSettings',
      id: 'main',
      data: sanitizeCryptoSettings(settings),
    },
  ];
  if (log) {
    ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  }
  await commitBatchOps(ops);
}

export async function fsCreateCryptoNews(
  newsItem: CryptoNewsItem,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    {
      type: 'set',
      col: 'cryptoNews',
      id: newsItem.id,
      data: sanitizeCryptoNewsItem(newsItem),
    },
  ];
  if (log) {
    ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  }
  await commitBatchOps(ops);
}

export async function fsDeleteCryptoNews(
  newsId: string,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'cryptoNews', id: newsId }];
  if (log) {
    ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  }
  await commitBatchOps(ops);
}

// ==================== MARKET & AUCTIONS ====================

export async function fsCreateMarketListing(
  listing: MarketListing,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    { type: 'set', col: 'marketListings', id: listing.id, data: sanitizeMarketListing(listing) },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsExecuteFixedMarketBuy(params: {
  listingId: string;
  buyerId: string;
  buyerName: string;
  buyerNationalId: string;
  buyerNextBalance: number;
  sellerId: string;
  sellerNextBalance: number;
  updatedAt: string;
  bankTx: BankTransaction;
  log?: OperationLog;
}): Promise<void> {
  const ops: BatchOp[] = [
    {
      type: 'update',
      col: 'marketListings',
      id: params.listingId,
      data: {
        status: 'sold',
        buyerId: clampStr(params.buyerId, 64),
        buyerName: clampStr(params.buyerName, 120),
        buyerNationalId: clampStr(params.buyerNationalId, 24),
        updatedAt: clampStr(params.updatedAt, 64),
      },
    },
    {
      type: 'update',
      col: 'citizens',
      id: params.buyerId,
      data: { balance: Math.max(0, Math.min(10000000000, Number(params.buyerNextBalance) || 0)) },
    },
    {
      type: 'update',
      col: 'citizens',
      id: params.sellerId,
      data: { balance: Math.max(0, Math.min(10000000000, Number(params.sellerNextBalance) || 0)) },
    },
    {
      type: 'set',
      col: 'bankTransactions',
      id: params.bankTx.id,
      data: sanitizeBankTx(params.bankTx),
    },
  ];
  if (params.log) {
    ops.push({ type: 'set', col: 'logs', id: params.log.id, data: sanitizeLog(params.log) });
  }
  await commitBatchOps(ops);
}

export async function fsPlaceMarketBid(params: {
  listingId: string;
  bidderId: string;
  bidderName: string;
  bidderNationalId: string;
  bidAmount: number;
  bidderNextBalance: number;
  refundCitizenId: string | null;
  refundNextBalance?: number;
  nextBids: MarketBidEntry[];
  updatedAt: string;
}): Promise<void> {
  const ops: BatchOp[] = [
    {
      type: 'update',
      col: 'marketListings',
      id: params.listingId,
      data: {
        currentBid: Math.max(1, Math.min(100000000, Number(params.bidAmount) || 1)),
        highestBidderId: clampStr(params.bidderId, 64),
        highestBidderName: clampStr(params.bidderName, 120),
        highestBidderNationalId: clampStr(params.bidderNationalId, 24),
        bids: params.nextBids.slice(0, 100).map(sanitizeMarketBidEntry),
        updatedAt: clampStr(params.updatedAt, 64),
      },
    },
    {
      type: 'update',
      col: 'citizens',
      id: params.bidderId,
      data: { balance: Math.max(0, Math.min(10000000000, Number(params.bidderNextBalance) || 0)) },
    },
  ];
  if (params.refundCitizenId && typeof params.refundNextBalance === 'number') {
    ops.push({
      type: 'update',
      col: 'citizens',
      id: params.refundCitizenId,
      data: { balance: Math.max(0, Math.min(10000000000, Number(params.refundNextBalance) || 0)) },
    });
  }
  await commitBatchOps(ops);
}

export async function fsSettleAuctionListing(params: {
  listingId: string;
  status: MarketListingStatus;
  updatedAt: string;
  winnerId?: string;
  winnerName?: string;
  winnerNationalId?: string;
  sellerId?: string;
  sellerNextBalance?: number;
  refundCitizenId?: string;
  refundNextBalance?: number;
  bankTx?: BankTransaction;
  log?: OperationLog;
}): Promise<void> {
  const listingPatch: Record<string, unknown> = {
    status: params.status,
    updatedAt: clampStr(params.updatedAt, 64),
  };
  if (params.status === 'sold' && params.winnerId) {
    listingPatch.buyerId = clampStr(params.winnerId, 64);
    listingPatch.buyerName = clampStr(params.winnerName ?? '', 120);
    listingPatch.buyerNationalId = clampStr(params.winnerNationalId ?? '', 24);
  }
  const ops: BatchOp[] = [
    {
      type: 'update',
      col: 'marketListings',
      id: params.listingId,
      data: listingPatch,
    },
  ];
  if (params.sellerId && typeof params.sellerNextBalance === 'number') {
    ops.push({
      type: 'update',
      col: 'citizens',
      id: params.sellerId,
      data: { balance: Math.max(0, Math.min(10000000000, Number(params.sellerNextBalance) || 0)) },
    });
  }
  if (params.refundCitizenId && typeof params.refundNextBalance === 'number') {
    ops.push({
      type: 'update',
      col: 'citizens',
      id: params.refundCitizenId,
      data: { balance: Math.max(0, Math.min(10000000000, Number(params.refundNextBalance) || 0)) },
    });
  }
  if (params.bankTx) {
    ops.push({
      type: 'set',
      col: 'bankTransactions',
      id: params.bankTx.id,
      data: sanitizeBankTx(params.bankTx),
    });
  }
  if (params.log) {
    ops.push({ type: 'set', col: 'logs', id: params.log.id, data: sanitizeLog(params.log) });
  }
  await commitBatchOps(ops);
}

export async function fsDeleteMarketListing(params: {
  listingId: string;
  refundCitizenId?: string;
  refundNextBalance?: number;
  log?: OperationLog;
}): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'marketListings', id: params.listingId }];
  if (params.refundCitizenId && typeof params.refundNextBalance === 'number') {
    ops.push({
      type: 'update',
      col: 'citizens',
      id: params.refundCitizenId,
      data: { balance: Math.max(0, Math.min(10000000000, Number(params.refundNextBalance) || 0)) },
    });
  }
  if (params.log) {
    ops.push({ type: 'set', col: 'logs', id: params.log.id, data: sanitizeLog(params.log) });
  }
  await commitBatchOps(ops);
}

// ==================== CITY BILLS & FINES ====================

export async function fsCreateCityBill(bill: CityBill, log?: OperationLog): Promise<void> {
  const ops: BatchOp[] = [
    { type: 'set', col: 'cityBills', id: bill.id, data: sanitizeCityBill(bill) },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsPayCityBill(params: {
  billId: string;
  citizenId: string;
  citizenNextBalance: number;
  paidAt: string;
  bankTx: BankTransaction;
  log?: OperationLog;
}): Promise<void> {
  const ops: BatchOp[] = [
    {
      type: 'update',
      col: 'cityBills',
      id: params.billId,
      data: {
        status: 'paid',
        paidAt: clampStr(params.paidAt, 64),
      },
    },
    {
      type: 'update',
      col: 'citizens',
      id: params.citizenId,
      data: { balance: Math.max(0, Math.min(10000000000, Number(params.citizenNextBalance) || 0)) },
    },
    {
      type: 'set',
      col: 'bankTransactions',
      id: params.bankTx.id,
      data: sanitizeBankTx(params.bankTx),
    },
  ];
  if (params.log) {
    ops.push({ type: 'set', col: 'logs', id: params.log.id, data: sanitizeLog(params.log) });
  }
  await commitBatchOps(ops);
}

export async function fsPayCitationRecord(params: {
  recordId: string;
  citizenId: string;
  citizenNextBalance: number;
  generalStatus: CitizenStatus | null;
  bankTx: BankTransaction;
  log?: OperationLog;
}): Promise<void> {
  const citizenUpdate: Record<string, unknown> = {
    balance: Math.max(0, Math.min(10000000000, Number(params.citizenNextBalance) || 0)),
  };
  if (params.generalStatus) {
    citizenUpdate.generalStatus = params.generalStatus;
  }
  const ops: BatchOp[] = [
    {
      type: 'update',
      col: 'records',
      id: params.recordId,
      data: { status: 'مدفوعة' },
    },
    {
      type: 'update',
      col: 'citizens',
      id: params.citizenId,
      data: citizenUpdate,
    },
    {
      type: 'set',
      col: 'bankTransactions',
      id: params.bankTx.id,
      data: sanitizeBankTx(params.bankTx),
    },
  ];
  if (params.log) {
    ops.push({ type: 'set', col: 'logs', id: params.log.id, data: sanitizeLog(params.log) });
  }
  await commitBatchOps(ops);
}

export async function fsDeleteCityBill(billId: string, log?: OperationLog): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'cityBills', id: billId }];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

// ==================== JOB CENTER & APPLICATIONS ====================

export async function fsCreateJobApplication(
  app: JobApplication,
  log?: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [
    { type: 'set', col: 'jobApplications', id: app.id, data: sanitizeJobApplication(app) },
  ];
  if (log) ops.push({ type: 'set', col: 'logs', id: log.id, data: sanitizeLog(log) });
  await commitBatchOps(ops);
}

export async function fsUpdateJobApplicationStatus(params: {
  appId: string;
  status: JobApplicationStatus;
  adminNote?: string;
  reviewedAt: string;
  assignJobToCitizen?: { citizenId: string; jobId: string; jobName: string };
  log?: OperationLog;
}): Promise<void> {
  const ops: BatchOp[] = [
    {
      type: 'update',
      col: 'jobApplications',
      id: params.appId,
      data: {
        status: params.status,
        adminNote: clampStr(params.adminNote ?? '', 300),
        reviewedAt: clampStr(params.reviewedAt, 64),
      },
    },
  ];
  if (params.assignJobToCitizen) {
    ops.push({
      type: 'update',
      col: 'citizens',
      id: params.assignJobToCitizen.citizenId,
      data: {
        jobId: clampStr(params.assignJobToCitizen.jobId, 64),
        jobTitle: clampStr(params.assignJobToCitizen.jobName, 120),
      },
    });
  }
  if (params.log) ops.push({ type: 'set', col: 'logs', id: params.log.id, data: sanitizeLog(params.log) });
  await commitBatchOps(ops);
}

export async function fsDeleteJobApplication(appId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'jobApplications', appId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `jobApplications/${appId}`);
  }
}

// ==================== TAXI / RIDES APP ====================

export async function fsCreateRideRequest(ride: RideRequest): Promise<void> {
  try {
    await setDoc(doc(db, 'rideRequests', ride.id), sanitizeRideRequest(ride));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `rideRequests/${ride.id}`);
  }
}

export async function fsUpdateRideStatus(params: {
  rideId: string;
  status: RideStatus;
  driverId?: string;
  driverName?: string;
  driverNationalId?: string;
  updatedAt: string;
}): Promise<void> {
  const patch: Record<string, unknown> = {
    status: params.status,
    updatedAt: clampStr(params.updatedAt, 64),
  };
  if (params.driverId !== undefined) patch.driverId = clampStr(params.driverId, 64);
  if (params.driverName !== undefined) patch.driverName = clampStr(params.driverName, 120);
  if (params.driverNationalId !== undefined) {
    patch.driverNationalId = clampStr(params.driverNationalId, 24);
  }
  try {
    await updateDoc(doc(db, 'rideRequests', params.rideId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rideRequests/${params.rideId}`);
  }
}

export async function fsNegotiateRideOffer(params: {
  rideId: string;
  action: 'driver_counter' | 'passenger_counter' | 'passenger_accept' | 'driver_accept' | 'reject';
  actorId: string;
  actorName: string;
  actorNationalId: string;
  price?: number;
  chatMessage?: RideChatMessage;
  updatedAt: string;
}): Promise<void> {
  const rideRef = doc(db, 'rideRequests', params.rideId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(rideRef);
      if (!snap.exists()) {
        throw new Error('طلب التاكسي غير موجود.');
      }
      const current = snap.data() as RideRequest;
      if (current.status !== 'pending') {
        throw new Error('لم يعد هذا الطلب مفتوحاً للتفاوض.');
      }
      if (current.expiresAt) {
        const expMs = Date.parse(current.expiresAt);
        if (!Number.isNaN(expMs) && Date.now() > expMs) {
          throw new Error('انتهت مهلة الـ 15 دقيقة لهذا الطلب.');
        }
      }

      const prevMsgs = Array.isArray(current.chatMessages) ? current.chatMessages : [];
      const nextMsgs = params.chatMessage
        ? [...prevMsgs, params.chatMessage].slice(-60).map(sanitizeRideChatMessage)
        : prevMsgs.slice(-60).map(sanitizeRideChatMessage);

      const safePrice =
        typeof params.price === 'number' && Number.isFinite(params.price)
          ? Math.max(0, Math.min(10000000, Math.round(params.price * 100) / 100))
          : current.counterPrice ?? current.suggestedPrice;

      const patch: Record<string, unknown> = {
        updatedAt: clampStr(params.updatedAt, 64),
        chatMessages: nextMsgs,
      };

      if (params.action === 'driver_counter') {
        patch.negotiationStatus = 'driver_counter' satisfies RideNegotiationStatus;
        patch.counterPrice = safePrice;
        patch.negotiatingDriverId = clampStr(params.actorId, 64);
        patch.negotiatingDriverName = clampStr(params.actorName, 120);
        patch.negotiatingDriverNationalId = clampStr(params.actorNationalId, 24);
      } else if (params.action === 'passenger_counter') {
        patch.negotiationStatus = 'passenger_counter' satisfies RideNegotiationStatus;
        patch.suggestedPrice = safePrice;
        patch.counterPrice = safePrice;
      } else if (params.action === 'passenger_accept') {
        const assignedDriverId = current.negotiatingDriverId || params.actorId;
        const assignedDriverName = current.negotiatingDriverName || params.actorName;
        const assignedDriverNationalId = current.negotiatingDriverNationalId || params.actorNationalId;
        patch.status = 'accepted';
        patch.negotiationStatus = 'agreed' satisfies RideNegotiationStatus;
        patch.suggestedPrice = safePrice;
        patch.counterPrice = safePrice;
        patch.driverId = clampStr(assignedDriverId, 64);
        patch.driverName = clampStr(assignedDriverName, 120);
        patch.driverNationalId = clampStr(assignedDriverNationalId, 24);
      } else if (params.action === 'driver_accept') {
        patch.status = 'accepted';
        patch.negotiationStatus = 'agreed' satisfies RideNegotiationStatus;
        patch.suggestedPrice = safePrice;
        patch.counterPrice = safePrice;
        patch.driverId = clampStr(params.actorId, 64);
        patch.driverName = clampStr(params.actorName, 120);
        patch.driverNationalId = clampStr(params.actorNationalId, 24);
        patch.negotiatingDriverId = clampStr(params.actorId, 64);
        patch.negotiatingDriverName = clampStr(params.actorName, 120);
        patch.negotiatingDriverNationalId = clampStr(params.actorNationalId, 24);
      } else if (params.action === 'reject') {
        patch.negotiationStatus = 'rejected' satisfies RideNegotiationStatus;
        patch.negotiatingDriverId = '';
        patch.negotiatingDriverName = '';
        patch.negotiatingDriverNationalId = '';
      }

      tx.update(rideRef, patch);
    });
  } catch (error) {
    if (error instanceof Error && !error.message.includes('permission')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `rideRequests/${params.rideId}`);
  }
}

export async function fsSendRideChatMessage(params: {
  rideId: string;
  message: RideChatMessage;
  negotiatingDriver?: { id: string; name: string; nationalId: string };
  updatedAt: string;
}): Promise<void> {
  const rideRef = doc(db, 'rideRequests', params.rideId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(rideRef);
      if (!snap.exists()) {
        throw new Error('الرحلة غير موجودة.');
      }
      const current = snap.data() as RideRequest;
      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new Error('تم إغلاق هذه الرحلة ولا يمكن إرسال رسائل.');
      }
      if (current.expiresAt) {
        const expMs = Date.parse(current.expiresAt);
        if (!Number.isNaN(expMs) && Date.now() > expMs) {
          throw new Error('انتهت مهلة الـ 15 دقيقة وتم إغلاق المحادثة.');
        }
      }
      const prevMsgs = Array.isArray(current.chatMessages) ? current.chatMessages : [];
      const nextMsgs = [...prevMsgs, params.message].slice(-60).map(sanitizeRideChatMessage);
      const patch: Record<string, unknown> = {
        chatMessages: nextMsgs,
        updatedAt: clampStr(params.updatedAt, 64),
      };
      if (
        params.negotiatingDriver &&
        current.status === 'pending' &&
        !current.negotiatingDriverId
      ) {
        patch.negotiatingDriverId = clampStr(params.negotiatingDriver.id, 64);
        patch.negotiatingDriverName = clampStr(params.negotiatingDriver.name, 120);
        patch.negotiatingDriverNationalId = clampStr(params.negotiatingDriver.nationalId, 24);
      }
      tx.update(rideRef, patch);
    });
  } catch (error) {
    if (error instanceof Error && !error.message.includes('permission')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `rideRequests/${params.rideId}`);
  }
}

export async function fsExpireRideRequest(params: {
  rideId: string;
  systemMessage?: RideChatMessage;
  updatedAt: string;
}): Promise<void> {
  const rideRef = doc(db, 'rideRequests', params.rideId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(rideRef);
      if (!snap.exists()) return;
      const current = snap.data() as RideRequest;
      if (current.status !== 'pending') return;
      const prevMsgs = Array.isArray(current.chatMessages) ? current.chatMessages : [];
      const nextMsgs = params.systemMessage
        ? [...prevMsgs, params.systemMessage].slice(-60).map(sanitizeRideChatMessage)
        : prevMsgs.slice(-60).map(sanitizeRideChatMessage);
      tx.update(rideRef, {
        status: 'cancelled',
        cancelReason: 'expired',
        chatMessages: nextMsgs,
        updatedAt: clampStr(params.updatedAt, 64),
      });
    });
  } catch {
    // Best-effort auto-expiry
  }
}

export async function fsCompleteRideWithPayment(params: {
  rideId: string;
  passengerId: string;
  passengerNextBalance: number;
  driverId: string;
  driverNextBalance: number;
  paidAmount: number;
  updatedAt: string;
  bankTx?: BankTransaction;
  log?: OperationLog;
}): Promise<void> {
  const ops: BatchOp[] = [
    {
      type: 'update',
      col: 'rideRequests',
      id: params.rideId,
      data: {
        status: 'completed',
        paidAmount: Math.max(0, Math.min(10000000, Number(params.paidAmount) || 0)),
        updatedAt: clampStr(params.updatedAt, 64),
      },
    },
  ];
  if (params.paidAmount > 0 && params.passengerId !== params.driverId) {
    ops.push(
      {
        type: 'update',
        col: 'citizens',
        id: params.passengerId,
        data: { balance: Math.max(0, Math.min(10000000000, Number(params.passengerNextBalance) || 0)) },
      },
      {
        type: 'update',
        col: 'citizens',
        id: params.driverId,
        data: { balance: Math.max(0, Math.min(10000000000, Number(params.driverNextBalance) || 0)) },
      }
    );
    if (params.bankTx) {
      ops.push({
        type: 'set',
        col: 'bankTransactions',
        id: params.bankTx.id,
        data: sanitizeBankTx(params.bankTx),
      });
    }
  }
  if (params.log) ops.push({ type: 'set', col: 'logs', id: params.log.id, data: sanitizeLog(params.log) });
  await commitBatchOps(ops);
}

// ==================== TAXI DRIVER APPLICATIONS ====================

export async function fsSubmitTaxiDriverApplication(
  app: TaxiDriverApplication,
  existsAlready: boolean
): Promise<void> {
  try {
    if (existsAlready) {
      await updateDoc(doc(db, 'taxiDriverApplications', app.id), {
        citizenName: clampStr(app.citizenName, 120),
        citizenNationalId: clampStr(app.citizenNationalId, 24),
        status: 'pending',
        adminNote: '',
        reviewedBy: '',
        reviewedAt: '',
        updatedAt: clampStr(app.updatedAt, 64),
      });
    } else {
      await setDoc(doc(db, 'taxiDriverApplications', app.id), sanitizeTaxiDriverApplication(app));
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existsAlready ? OperationType.UPDATE : OperationType.CREATE,
      `taxiDriverApplications/${app.id}`
    );
  }
}

export async function fsUpdateTaxiDriverApplicationStatus(params: {
  appId: string;
  status: TaxiDriverStatus;
  adminNote?: string;
  reviewedBy: string;
  reviewedAt: string;
  log?: OperationLog;
}): Promise<void> {
  const ops: BatchOp[] = [
    {
      type: 'update',
      col: 'taxiDriverApplications',
      id: params.appId,
      data: {
        status: params.status,
        adminNote: clampStr(params.adminNote ?? '', 300),
        reviewedBy: clampStr(params.reviewedBy, 120),
        reviewedAt: clampStr(params.reviewedAt, 64),
        updatedAt: clampStr(params.reviewedAt, 64),
      },
    },
  ];
  if (params.log) ops.push({ type: 'set', col: 'logs', id: params.log.id, data: sanitizeLog(params.log) });
  await commitBatchOps(ops);
}

export async function fsDeleteTaxiDriverApplication(appId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'taxiDriverApplications', appId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `taxiDriverApplications/${appId}`);
  }
}

// ==================== CITIZEN NOTES & CHECKLISTS ====================

export async function fsSaveCitizenNote(note: CitizenNote, isNew: boolean): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, 'citizenNotes', note.id), sanitizeCitizenNote(note));
    } else {
      await updateDoc(doc(db, 'citizenNotes', note.id), {
        title: clampStr(note.title ?? '', 160),
        content: clampStr(note.content ?? '', 5000),
        checklist: sanitizeNoteChecklist(note.checklist),
        isPinned: Boolean(note.isPinned),
        colorTag: VALID_NOTE_COLORS.has(note.colorTag) ? note.colorTag : 'amber',
        updatedAt: clampStr(note.updatedAt, 64),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `citizenNotes/${note.id}`
    );
  }
}

export async function fsDeleteCitizenNote(noteId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'citizenNotes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `citizenNotes/${noteId}`);
  }
}

export type SyncDomainId =
  | 'auth_core'
  | 'settings_meta'
  | 'market'
  | 'taghreeda'
  | 'tikbook_feed'
  | 'tikbook_live_list'
  | 'bank'
  | 'investments'
  | 'bills'
  | 'reports'
  | 'notes'
  | 'maps'
  | 'gangs'
  | 'taxi_apps'
  | 'admin_logs'
  | 'mdt_core';

export interface DomainFetchResult {
  patch: Partial<MDTDatabase>;
  provinceDocs?: ProvinceDoc[];
  quotaError?: boolean;
  offlineError?: boolean;
}

export function subscribeToGlobalSettings(
  onSettings: (settings: SystemSettings) => void,
  onQuotaError?: (err: unknown) => void,
  onFatalError?: (err: unknown) => void
): () => void {
  let stopped = false;
  let activeUnsub: (() => void) | null = null;
  let retryTimer: number | null = null;
  let retries = 0;

  const attach = () => {
    if (stopped) return;
    activeUnsub = firebaseOnSnapshot(
      doc(db, 'settings', 'main'),
      (snap) => {
        if (snap.exists()) {
          onSettings({
            ...INITIAL_SEED_DATA.settings,
            ...(snap.data() as Partial<SystemSettings>),
          });
        }
      },
      (err) => {
        if (isFirestoreQuotaError(err)) {
          onQuotaError?.(err);
          return;
        }
        if (isFirestoreOfflineError(err)) {
          if (!stopped && retries < 3 && typeof window !== 'undefined') {
            retries += 1;
            retryTimer = window.setTimeout(() => {
              try {
                activeUnsub?.();
              } catch {
                // ignore
              }
              attach();
            }, 1500 * retries);
          }
          return;
        }
        try {
          handleFirestoreError(err, OperationType.GET, 'settings/main');
        } catch (wrapped) {
          onFatalError?.(wrapped);
        }
      }
    );
  };

  attach();
  return () => {
    stopped = true;
    if (retryTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(retryTimer);
    }
    try {
      activeUnsub?.();
    } catch {
      // ignore
    }
  };
}

export function subscribeToWhatsAppLive(params: {
  onMessages: (messages: ChatMessage[]) => void;
  onChatGroups: (groups: ChatGroup[]) => void;
  onChatGroupMessages: (messages: ChatGroupMessage[]) => void;
  onChatPresence: (presence: CitizenPresence[]) => void;
  onQuotaError?: (err: unknown) => void;
}): () => void {
  let notifiedQuota = false;
  const handleErr = (path: string) => (err: unknown) => {
    if (isFirestoreQuotaError(err)) {
      if (!notifiedQuota) {
        notifiedQuota = true;
        params.onQuotaError?.(err);
      }
      return;
    }
    if (!isFirestoreOfflineError(err)) {
      console.warn(`[subscribeToWhatsAppLive] Error on ${path}:`, err);
    }
  };

  const unsubMsgs = firebaseOnSnapshot(
    query(collection(db, 'messages'), orderBy('createdAt', 'desc'), limit(20)),
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as ChatMessage)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      params.onMessages(items);
    },
    handleErr('messages')
  );

  const unsubGroups = firebaseOnSnapshot(
    query(collection(db, 'chatGroups'), orderBy('updatedAt', 'desc'), limit(20)),
    (snap) => {
      params.onChatGroups(snap.docs.map((d) => d.data() as ChatGroup));
    },
    handleErr('chatGroups')
  );

  const unsubGroupMsgs = firebaseOnSnapshot(
    query(collection(db, 'chatGroupMessages'), orderBy('createdAt', 'desc'), limit(20)),
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as ChatGroupMessage)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      params.onChatGroupMessages(items);
    },
    handleErr('chatGroupMessages')
  );

  const unsubPresence = firebaseOnSnapshot(
    query(collection(db, 'chatPresence'), limit(20)),
    (snap) => {
      params.onChatPresence(snap.docs.map((d) => d.data() as CitizenPresence));
    },
    handleErr('chatPresence')
  );

  return () => {
    try {
      unsubMsgs();
      unsubGroups();
      unsubGroupMsgs();
      unsubPresence();
    } catch {
      // ignore
    }
  };
}

export async function fetchWhatsAppConversationMessages(
  conversationId: string
): Promise<ChatMessage[]> {
  const cleanId = (conversationId ?? '').trim();
  if (!cleanId) return [];
  const cacheDomain = `wa_conv_${cleanId}`;
  if (isDomainCacheFresh(cacheDomain, COLLECTION_CACHE_TTL_MS)) return [];
  try {
    const snap = await getDocs(
      query(collection(db, 'messages'), where('conversationId', '==', cleanId), limit(20))
    );
    markDomainFetched(cacheDomain);
    return snap.docs
      .map((d) => d.data() as ChatMessage)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } catch {
    return [];
  }
}

export async function fetchWhatsAppGroupMessagesOnce(
  groupId: string
): Promise<ChatGroupMessage[]> {
  const cleanId = (groupId ?? '').trim();
  if (!cleanId) return [];
  const cacheDomain = `wa_grp_${cleanId}`;
  if (isDomainCacheFresh(cacheDomain, COLLECTION_CACHE_TTL_MS)) return [];
  try {
    const snap = await getDocs(
      query(collection(db, 'chatGroupMessages'), where('groupId', '==', cleanId), limit(20))
    );
    markDomainFetched(cacheDomain);
    return snap.docs
      .map((d) => d.data() as ChatGroupMessage)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } catch {
    return [];
  }
}

export function subscribeToTaxiRidesLive(params: {
  onRides: (rides: RideRequest[]) => void;
  onQuotaError?: (err: unknown) => void;
}): () => void {
  const unsub = firebaseOnSnapshot(
    query(collection(db, 'rideRequests'), orderBy('updatedAt', 'desc'), limit(20)),
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as RideRequest)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      params.onRides(items);
    },
    (err) => {
      if (isFirestoreQuotaError(err)) {
        params.onQuotaError?.(err);
        return;
      }
      if (!isFirestoreOfflineError(err)) {
        console.warn('[subscribeToTaxiRidesLive] Error:', err);
      }
    }
  );
  return () => {
    try {
      unsub();
    } catch {
      // ignore
    }
  };
}

export function subscribeToActiveTikbookLiveStream(
  streamId: string,
  params: {
    onStream: (stream: TikbookLiveStream | null) => void;
    onMessages: (messages: TikbookLiveMessage[]) => void;
    onQuotaError?: (err: unknown) => void;
  }
): () => void {
  const cleanStreamId = (streamId ?? '').trim();
  if (!isValidFirestoreDocId(cleanStreamId, 64)) {
    return () => {};
  }

  let notifiedQuota = false;
  const handleErr = (path: string) => (err: unknown) => {
    if (isFirestoreQuotaError(err)) {
      if (!notifiedQuota) {
        notifiedQuota = true;
        params.onQuotaError?.(err);
      }
      return;
    }
    if (!isFirestoreOfflineError(err)) {
      console.warn(`[subscribeToActiveTikbookLiveStream] Error on ${path}:`, err);
    }
  };

  const unsubStream = firebaseOnSnapshot(
    doc(db, 'tikbookLiveStreams', cleanStreamId),
    (snap) => {
      if (!snap.exists()) {
        params.onStream(null);
        return;
      }
      const raw = snap.data() as TikbookLiveStream;
      params.onStream(normalizeTikbookStreamWithTtl(raw));
    },
    handleErr(`tikbookLiveStreams/${cleanStreamId}`)
  );

  const unsubMsgs = firebaseOnSnapshot(
    query(collection(db, 'tikbookLiveMessages'), orderBy('createdAt', 'desc'), limit(15)),
    (snap) => {
      const filtered = snap.docs
        .map((d) => d.data() as TikbookLiveMessage)
        .filter((m) => m.streamId === cleanStreamId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      params.onMessages(filtered);
    },
    handleErr(`tikbookLiveMessages/${cleanStreamId}`)
  );

  return () => {
    try {
      unsubStream();
      unsubMsgs();
    } catch {
      // ignore
    }
  };
}

export async function fetchLiveViewersOnce(streamId: string): Promise<TikbookLiveViewer[]> {
  const cleanId = (streamId ?? '').trim();
  if (!isValidFirestoreDocId(cleanId, 64)) return [];
  try {
    const snap = await getDocs(
      query(collection(db, 'tikbookLiveViewers'), where('streamId', '==', cleanId), limit(50))
    );
    return snap.docs.map((d) => d.data() as TikbookLiveViewer);
  } catch {
    return [];
  }
}

export async function fetchCitizenByIdFresh(
  citizenId: string
): Promise<{ citizen: Citizen | null; fromCacheOnly?: boolean }> {
  const cleanId = (citizenId ?? '').trim();
  if (!isValidFirestoreDocId(cleanId, 64)) return { citizen: null };
  try {
    const snap = await getDoc(doc(db, 'citizens', cleanId));
    if (!snap.exists()) return { citizen: null };
    return { citizen: normalizeCitizenDoc(snap.data() as Partial<Citizen>) };
  } catch (err) {
    if (isFirestoreQuotaError(err) || isFirestoreOfflineError(err)) {
      return { citizen: null, fromCacheOnly: true };
    }
    return { citizen: null };
  }
}

export async function fetchDomainBundle(
  domain: SyncDomainId,
  options?: { force?: boolean; ttlMs?: number }
): Promise<DomainFetchResult | null> {
  const ttlMs = Math.max(COLLECTION_CACHE_TTL_MS, options?.ttlMs ?? COLLECTION_CACHE_TTL_MS);
  if (!options?.force && isDomainCacheFresh(domain, ttlMs)) {
    return null;
  }

  const patch: Partial<MDTDatabase> = {};
  let provinceDocs: ProvinceDoc[] | undefined;

  const fetchCollection = async <T>(
    q: Query<DocumentData>,
    mapFn: (d: DocumentData) => T
  ): Promise<T[]> => {
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => mapFn(docSnap.data()));
  };

  try {
    switch (domain) {
      case 'auth_core': {
        const [accounts, citizens] = await Promise.all([
          fetchCollection(query(collection(db, 'accounts'), limit(200)), (d) => d as UserAccount),
          fetchCollection(
            query(collection(db, 'citizens'), orderBy('createdAt', 'desc'), limit(250)),
            (d) => normalizeCitizenDoc(d as Partial<Citizen>)
          ),
        ]);
        patch.accounts = accounts.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        patch.citizens = citizens;
        break;
      }
      case 'settings_meta': {
        const [
          provDocs,
          jobs,
          policeRanks,
          healthRanks,
          judgeRanks,
          departments,
          healthDepartments,
        ] = await Promise.all([
          fetchCollection(query(collection(db, 'provinces'), limit(150)), (d) => d as ProvinceDoc),
          fetchCollection(query(collection(db, 'jobs'), limit(200)), (d) => d as JobDefinition),
          fetchCollection(query(collection(db, 'policeRanks'), limit(150)), (d) => d as PoliceRank),
          fetchCollection(query(collection(db, 'healthRanks'), limit(150)), (d) => d as HealthRank),
          fetchCollection(query(collection(db, 'judgeRanks'), limit(150)), (d) => d as JudgeRank),
          fetchCollection(query(collection(db, 'departments'), limit(150)), (d) => d as Department),
          fetchCollection(
            query(collection(db, 'healthDepartments'), limit(150)),
            (d) => d as Department
          ),
        ]);
        provinceDocs = provDocs.sort((a, b) => a.order - b.order);
        patch.provinces =
          provinceDocs.length > 0
            ? provinceDocs.slice(0, MAX_PROVINCES).map((p) => p.name)
            : [...DEFAULT_PROVINCES];
        patch.jobs = jobs.sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
        patch.policeRanks = policeRanks.sort((a, b) => a.order - b.order);
        patch.healthRanks = healthRanks.sort((a, b) => a.order - b.order);
        patch.judgeRanks = judgeRanks.sort((a, b) => a.order - b.order);
        patch.departments = departments;
        patch.healthDepartments = healthDepartments;
        break;
      }
      case 'market': {
        patch.marketListings = await fetchCollection(
          query(collection(db, 'marketListings'), orderBy('createdAt', 'desc'), limit(100)),
          (d) => d as MarketListing
        );
        break;
      }
      case 'taghreeda': {
        const [taghreedaProfiles, tweets, tweetLikes, tweetComments, taghreedaFollows] =
          await Promise.all([
            fetchCollection(
              query(collection(db, 'taghreedaProfiles'), limit(250)),
              (d) => d as SocialProfile
            ),
            fetchCollection(
              query(collection(db, 'tweets'), orderBy('createdAt', 'desc'), limit(100)),
              (d) => d as Tweet
            ),
            fetchCollection(query(collection(db, 'tweetLikes'), limit(250)), (d) => d as SocialLike),
            fetchCollection(
              query(collection(db, 'tweetComments'), orderBy('createdAt', 'desc'), limit(120)),
              (d) => d as SocialComment
            ),
            fetchCollection(
              query(collection(db, 'taghreedaFollows'), limit(250)),
              (d) => d as SocialFollow
            ),
          ]);
        patch.taghreedaProfiles = taghreedaProfiles.sort((a, b) =>
          a.createdAt.localeCompare(b.createdAt)
        );
        patch.tweets = tweets;
        patch.tweetLikes = tweetLikes;
        patch.tweetComments = tweetComments.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        patch.taghreedaFollows = taghreedaFollows;
        break;
      }
      case 'tikbook_feed': {
        const [
          tikbookProfiles,
          tikbookVideos,
          tikbookLikes,
          tikbookComments,
          tikbookCommentLikes,
          tikbookFollows,
          tikbookLiveBans,
        ] = await Promise.all([
          fetchCollection(
            query(collection(db, 'tikbookProfiles'), limit(250)),
            (d) => d as SocialProfile
          ),
          fetchCollection(
            query(collection(db, 'tikbookVideos'), orderBy('createdAt', 'desc'), limit(80)),
            (d) => d as TikbookVideo
          ),
          fetchCollection(query(collection(db, 'tikbookLikes'), limit(250)), (d) => d as SocialLike),
          fetchCollection(
            query(collection(db, 'tikbookComments'), orderBy('createdAt', 'desc'), limit(120)),
            (d) => d as SocialComment
          ),
          fetchCollection(
            query(collection(db, 'tikbookCommentLikes'), limit(250)),
            (d) => d as SocialLike
          ),
          fetchCollection(
            query(collection(db, 'tikbookFollows'), limit(250)),
            (d) => d as SocialFollow
          ),
          fetchCollection(
            query(collection(db, 'tikbookLiveBans'), limit(200)),
            (d) => d as TikbookLiveBan
          ),
        ]);
        patch.tikbookProfiles = tikbookProfiles.sort((a, b) =>
          a.createdAt.localeCompare(b.createdAt)
        );
        patch.tikbookVideos = tikbookVideos;
        patch.tikbookLikes = tikbookLikes;
        patch.tikbookComments = tikbookComments.sort((a, b) =>
          a.createdAt.localeCompare(b.createdAt)
        );
        patch.tikbookCommentLikes = tikbookCommentLikes;
        patch.tikbookFollows = tikbookFollows;
        patch.tikbookLiveBans = tikbookLiveBans.sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        );
        break;
      }
      case 'tikbook_live_list': {
        const nowMs = Date.now();
        const streams = await fetchCollection(
          query(collection(db, 'tikbookLiveStreams'), limit(80)),
          (d) => normalizeTikbookStreamWithTtl(d as TikbookLiveStream, nowMs)
        );
        patch.tikbookLiveStreams = streams.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
        break;
      }
      case 'bank': {
        const [bankTransactions, entityAccounts, entityTransactions, citizens] = await Promise.all([
          fetchCollection(
            query(collection(db, 'bankTransactions'), orderBy('createdAt', 'desc'), limit(120)),
            (d) => d as BankTransaction
          ),
          fetchCollection(
            query(collection(db, 'entityAccounts'), limit(150)),
            (d) => d as EntityAccount
          ),
          fetchCollection(
            query(collection(db, 'entityTransactions'), orderBy('createdAt', 'desc'), limit(120)),
            (d) => d as EntityTransaction
          ),
          fetchCollection(
            query(collection(db, 'citizens'), orderBy('createdAt', 'desc'), limit(250)),
            (d) => normalizeCitizenDoc(d as Partial<Citizen>)
          ),
        ]);
        patch.bankTransactions = bankTransactions;
        patch.entityAccounts = entityAccounts.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        patch.entityTransactions = entityTransactions;
        patch.citizens = citizens;
        break;
      }
      case 'investments': {
        const [cryptoSettingsSnap, cryptoAssets, cryptoHoldings, cryptoNews, cryptoTransactions] =
          await Promise.all([
            getDoc(doc(db, 'cryptoSettings', 'main')),
            fetchCollection(query(collection(db, 'cryptoAssets'), limit(100)), (d) => d as CryptoAsset),
            fetchCollection(
              query(collection(db, 'cryptoHoldings'), limit(200)),
              (d) => d as CryptoHolding
            ),
            fetchCollection(
              query(collection(db, 'cryptoNews'), orderBy('createdAt', 'desc'), limit(60)),
              (d) => d as CryptoNewsItem
            ),
            fetchCollection(
              query(collection(db, 'cryptoTransactions'), orderBy('createdAt', 'desc'), limit(100)),
              (d) => d as CryptoTransaction
            ),
          ]);
        if (cryptoSettingsSnap.exists()) {
          patch.cryptoSettings = {
            ...INITIAL_SEED_DATA.cryptoSettings,
            ...(cryptoSettingsSnap.data() as Partial<CryptoMarketSettings>),
          };
        }
        patch.cryptoAssets =
          cryptoAssets.length > 0
            ? cryptoAssets.sort((a, b) => a.id.localeCompare(b.id))
            : [...INITIAL_SEED_DATA.cryptoAssets];
        patch.cryptoHoldings = cryptoHoldings;
        patch.cryptoNews = cryptoNews;
        patch.cryptoTransactions = cryptoTransactions;
        break;
      }
      case 'bills': {
        const [cityBills, records] = await Promise.all([
          fetchCollection(
            query(collection(db, 'cityBills'), orderBy('createdAt', 'desc'), limit(120)),
            (d) => d as CityBill
          ),
          fetchCollection(
            query(collection(db, 'records'), orderBy('createdAt', 'desc'), limit(150)),
            (d) => d as CriminalRecord
          ),
        ]);
        patch.cityBills = cityBills;
        patch.records = records;
        break;
      }
      case 'reports': {
        const [emergencyReports, healthReports, assets, warrants] = await Promise.all([
          fetchCollection(
            query(collection(db, 'emergencyReports'), orderBy('createdAt', 'desc'), limit(120)),
            (d) => d as EmergencyReport
          ),
          fetchCollection(
            query(collection(db, 'healthReports'), orderBy('createdAt', 'desc'), limit(120)),
            (d) => d as HealthReport
          ),
          fetchCollection(
            query(collection(db, 'assets'), orderBy('addedAt', 'desc'), limit(200)),
            (d) => d as CitizenAsset
          ),
          fetchCollection(
            query(collection(db, 'warrants'), orderBy('createdAt', 'desc'), limit(150)),
            (d) => d as Warrant
          ),
        ]);
        patch.emergencyReports = emergencyReports;
        patch.healthReports = healthReports;
        patch.assets = assets;
        patch.warrants = warrants;
        break;
      }
      case 'notes': {
        const notes = await fetchCollection(
          query(collection(db, 'citizenNotes'), limit(200)),
          (d) => d as CitizenNote
        );
        patch.citizenNotes = notes
          .filter((n) => !String(n.id).startsWith('sys_cyber_'))
          .sort((a, b) => {
            if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
            return b.updatedAt.localeCompare(a.updatedAt);
          });
        break;
      }
      case 'maps': {
        const [mapPins, turfZones] = await Promise.all([
          fetchCollection(query(collection(db, 'mapPins'), limit(200)), (d) => d as MapPin),
          fetchCollection(query(collection(db, 'turfZones'), limit(200)), (d) => d as TurfZone),
        ]);
        patch.mapPins = mapPins.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        patch.turfZones = turfZones.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
      }
      case 'gangs': {
        const [
          gangs,
          gangRanks,
          gangMembers,
          gangMessages,
          gangAnnouncements,
          gangSupervisors,
          gangBroadcastLogs,
          turfZones,
          darkWebPosts,
          darkWebComments,
          darkWebReactions,
          entityAccounts,
          entityTransactions,
        ] = await Promise.all([
          fetchCollection(query(collection(db, 'gangs'), limit(120)), (d) => d as Gang),
          fetchCollection(query(collection(db, 'gangRanks'), limit(200)), (d) => d as GangRank),
          fetchCollection(query(collection(db, 'gangMembers'), limit(250)), (d) => d as GangMember),
          fetchCollection(
            query(collection(db, 'gangMessages'), orderBy('createdAt', 'desc'), limit(80)),
            (d) => d as GangMessage
          ),
          fetchCollection(
            query(collection(db, 'gangAnnouncements'), orderBy('createdAt', 'desc'), limit(80)),
            (d) => d as GangAnnouncement
          ),
          fetchCollection(
            query(collection(db, 'gangSupervisors'), limit(120)),
            (d) => d as GangSupervisor
          ),
          fetchCollection(
            query(collection(db, 'gangBroadcastLogs'), orderBy('createdAt', 'desc'), limit(80)),
            (d) => d as GangBroadcastLog
          ),
          fetchCollection(query(collection(db, 'turfZones'), limit(200)), (d) => d as TurfZone),
          fetchCollection(
            query(collection(db, 'darkWebPosts'), orderBy('createdAt', 'desc'), limit(80)),
            (d) => d as DarkWebPost
          ),
          fetchCollection(
            query(collection(db, 'darkWebComments'), orderBy('createdAt', 'desc'), limit(120)),
            (d) => d as DarkWebComment
          ),
          fetchCollection(
            query(collection(db, 'darkWebReactions'), limit(250)),
            (d) => d as DarkWebReaction
          ),
          fetchCollection(
            query(collection(db, 'entityAccounts'), limit(150)),
            (d) => d as EntityAccount
          ),
          fetchCollection(
            query(collection(db, 'entityTransactions'), orderBy('createdAt', 'desc'), limit(100)),
            (d) => d as EntityTransaction
          ),
        ]);
        patch.gangs = gangs.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        patch.gangRanks = gangRanks.sort(
          (a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt)
        );
        patch.gangMembers = gangMembers.sort((a, b) => a.joinedAt.localeCompare(b.joinedAt));
        patch.gangMessages = gangMessages.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        patch.gangAnnouncements = gangAnnouncements;
        patch.gangSupervisors = gangSupervisors.sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        );
        patch.gangBroadcastLogs = gangBroadcastLogs;
        patch.turfZones = turfZones.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        patch.darkWebPosts = darkWebPosts;
        patch.darkWebComments = darkWebComments.sort((a, b) =>
          a.createdAt.localeCompare(b.createdAt)
        );
        patch.darkWebReactions = darkWebReactions;
        patch.entityAccounts = entityAccounts.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        patch.entityTransactions = entityTransactions;
        break;
      }
      case 'taxi_apps': {
        patch.taxiDriverApplications = await fetchCollection(
          query(collection(db, 'taxiDriverApplications'), orderBy('updatedAt', 'desc'), limit(120)),
          (d) => d as TaxiDriverApplication
        );
        break;
      }
      case 'admin_logs': {
        const [
          logs,
          jobApplications,
          taxiDriverApplications,
          tikbookLiveSpeechLogs,
          tikbookLiveGiftRecords,
          ministryAnnouncements,
          policeRoster,
          healthRoster,
        ] = await Promise.all([
          fetchCollection(
            query(collection(db, 'logs'), orderBy('timestamp', 'desc'), limit(120)),
            (d) => d as OperationLog
          ),
          fetchCollection(
            query(collection(db, 'jobApplications'), orderBy('createdAt', 'desc'), limit(120)),
            (d) => d as JobApplication
          ),
          fetchCollection(
            query(collection(db, 'taxiDriverApplications'), orderBy('updatedAt', 'desc'), limit(120)),
            (d) => d as TaxiDriverApplication
          ),
          fetchCollection(
            query(collection(db, 'tikbookLiveSpeechLogs'), orderBy('createdAt', 'desc'), limit(80)),
            (d) => d as TikbookLiveSpeechLog
          ),
          fetchCollection(
            query(collection(db, 'tikbookLiveGiftRecords'), orderBy('createdAt', 'desc'), limit(100)),
            (d) => d as TikbookLiveGiftRecord
          ),
          fetchCollection(
            query(collection(db, 'ministryAnnouncements'), orderBy('createdAt', 'desc'), limit(80)),
            (d) => d as MinistryAnnouncement
          ),
          fetchCollection(query(collection(db, 'policeRoster'), limit(200)), (d) => d as PoliceOfficer),
          fetchCollection(query(collection(db, 'healthRoster'), limit(200)), (d) => d as HealthOfficer),
        ]);
        patch.logs = logs;
        patch.jobApplications = jobApplications;
        patch.taxiDriverApplications = taxiDriverApplications;
        patch.tikbookLiveSpeechLogs = tikbookLiveSpeechLogs;
        patch.tikbookLiveGiftRecords = tikbookLiveGiftRecords;
        patch.ministryAnnouncements = ministryAnnouncements;
        patch.policeRoster = policeRoster.sort((a, b) => a.hiredAt.localeCompare(b.hiredAt));
        patch.healthRoster = healthRoster.sort((a, b) => a.hiredAt.localeCompare(b.hiredAt));
        break;
      }
      case 'mdt_core': {
        const [
          accounts,
          citizens,
          assets,
          policeRoster,
          healthRoster,
          records,
          warrants,
          logs,
          emergencyReports,
          healthReports,
          mapPins,
          ministryAnnouncements,
          cityBills,
        ] = await Promise.all([
          fetchCollection(query(collection(db, 'accounts'), limit(200)), (d) => d as UserAccount),
          fetchCollection(
            query(collection(db, 'citizens'), orderBy('createdAt', 'desc'), limit(250)),
            (d) => normalizeCitizenDoc(d as Partial<Citizen>)
          ),
          fetchCollection(
            query(collection(db, 'assets'), orderBy('addedAt', 'desc'), limit(200)),
            (d) => d as CitizenAsset
          ),
          fetchCollection(query(collection(db, 'policeRoster'), limit(200)), (d) => d as PoliceOfficer),
          fetchCollection(query(collection(db, 'healthRoster'), limit(200)), (d) => d as HealthOfficer),
          fetchCollection(
            query(collection(db, 'records'), orderBy('createdAt', 'desc'), limit(150)),
            (d) => d as CriminalRecord
          ),
          fetchCollection(
            query(collection(db, 'warrants'), orderBy('createdAt', 'desc'), limit(150)),
            (d) => d as Warrant
          ),
          fetchCollection(
            query(collection(db, 'logs'), orderBy('timestamp', 'desc'), limit(120)),
            (d) => d as OperationLog
          ),
          fetchCollection(
            query(collection(db, 'emergencyReports'), orderBy('createdAt', 'desc'), limit(120)),
            (d) => d as EmergencyReport
          ),
          fetchCollection(
            query(collection(db, 'healthReports'), orderBy('createdAt', 'desc'), limit(120)),
            (d) => d as HealthReport
          ),
          fetchCollection(query(collection(db, 'mapPins'), limit(200)), (d) => d as MapPin),
          fetchCollection(
            query(collection(db, 'ministryAnnouncements'), orderBy('createdAt', 'desc'), limit(80)),
            (d) => d as MinistryAnnouncement
          ),
          fetchCollection(
            query(collection(db, 'cityBills'), orderBy('createdAt', 'desc'), limit(120)),
            (d) => d as CityBill
          ),
        ]);
        patch.accounts = accounts.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        patch.citizens = citizens;
        patch.assets = assets;
        patch.policeRoster = policeRoster.sort((a, b) => a.hiredAt.localeCompare(b.hiredAt));
        patch.healthRoster = healthRoster.sort((a, b) => a.hiredAt.localeCompare(b.hiredAt));
        patch.records = records;
        patch.warrants = warrants;
        patch.logs = logs;
        patch.emergencyReports = emergencyReports;
        patch.healthReports = healthReports;
        patch.mapPins = mapPins.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        patch.ministryAnnouncements = ministryAnnouncements;
        patch.cityBills = cityBills;
        break;
      }
    }

    markDomainFetched(domain);
    return { patch, provinceDocs };
  } catch (err) {
    if (isFirestoreQuotaError(err)) {
      return { patch: {}, quotaError: true };
    }
    if (isFirestoreOfflineError(err)) {
      return { patch: {}, offlineError: true };
    }
    console.warn(`[fetchDomainBundle] Failed fetching ${domain}:`, err);
    return { patch: {} };
  }
}

export type { PhoneLanguage, PhoneThemeMode };


