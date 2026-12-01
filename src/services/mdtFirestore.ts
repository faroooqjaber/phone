import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_HEALTH_COMMAND_PIN,
  EXCLUSIVE_ADMIN_PASSWORD,
  EXCLUSIVE_ADMIN_USERNAME,
  INITIAL_SEED_DATA,
} from '../data/seedData';
import { generateCitizenPassword } from '../utils/mdtHelpers';
import { decodeBase64ChunksToBlobUrl } from '../utils/phoneThemes';
import {
  BankTransaction,
  ChatMessage,
  Citizen,
  CitizenAsset,
  CitizenStatus,
  CriminalRecord,
  DEFAULT_JOB_TITLE,
  DEFAULT_PROVINCES,
  Department,
  EmergencyReport,
  HealthOfficer,
  HealthRank,
  HealthReport,
  InstallableAppId,
  JobDefinition,
  JudgeRank,
  MAX_PROVINCES,
  MDTDatabase,
  OperationLog,
  PhoneWallpaperId,
  PoliceOfficer,
  PoliceRank,
  RecordStatus,
  SocialFollow,
  SocialLike,
  SocialProfile,
  SystemSettings,
  TikbookVideo,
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
  | { type: 'set'; col: string; id: string; data: Record<string, unknown> }
  | { type: 'update'; col: string; id: string; data: Record<string, unknown> }
  | { type: 'delete'; col: string; id: string };

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      result[k] = v;
    }
  }
  return result;
}

function clampStr(val: string | undefined, maxLen: number): string {
  const s = (val ?? '').toString();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

const VALID_CITIZEN_AGENCIES = new Set(['police', 'justice', 'health']);
const VALID_INSTALLABLE_APPS = new Set<InstallableAppId>(['taghreeda', 'tikbook', 'mdt']);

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
  return base;
}

function sanitizeJobDefinition(j: JobDefinition): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: clampStr(j.id, 64),
    name: clampStr(j.name, 120),
    order: Math.max(0, Math.min(1000, Number(j.order) || 0)),
    createdAt: clampStr(j.createdAt, 64),
  };
  if (j.sector !== undefined && j.sector.trim()) {
    base.sector = clampStr(j.sector.trim(), 80);
  }
  if (j.description !== undefined && j.description.trim()) {
    base.description = clampStr(j.description.trim(), 300);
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
    balance: Math.max(0, Math.min(10000000000, Number(c.balance ?? 15000) || 0)),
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
    balance: typeof raw.balance === 'number' ? raw.balance : 15000,
    mdtInstalled: Boolean(raw.mdtInstalled) || installedApps.includes('mdt'),
    avatarUrl: raw.avatarUrl,
    wallpaperId: raw.wallpaperId,
    installedApps,
    jobId: raw.jobId ?? '',
    jobTitle: raw.jobTitle?.trim() || DEFAULT_JOB_TITLE,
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
  if (m.isDeleted !== undefined) base.isDeleted = Boolean(m.isDeleted);
  if (m.deletedAt !== undefined) base.deletedAt = clampStr(m.deletedAt, 64);
  if (m.deletedBy !== undefined) base.deletedBy = clampStr(m.deletedBy, 120);
  return base;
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

async function commitBatchOps(ops: BatchOp[]): Promise<void> {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const op of chunk) {
      const ref = doc(db, op.col, op.id);
      if (op.type === 'set') {
        batch.set(ref, stripUndefined(op.data));
      } else if (op.type === 'update') {
        batch.update(ref, stripUndefined(op.data));
      } else {
        batch.delete(ref);
      }
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, chunk[0]?.col ?? 'batch');
    }
  }
}

export async function ensureDatabaseSeeded(): Promise<void> {
  const settingsRef = doc(db, 'settings', 'main');
  let settingsSnap;
  try {
    settingsSnap = await getDoc(settingsRef);
  } catch (error) {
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

      if (upgradeOps.length > 0) {
        await commitBatchOps(upgradeOps);
      }
    } catch (error) {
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

  await commitBatchOps(ops);
}

export function subscribeToMdtDatabase(
  onUpdate: (snapshot: FirestoreSyncSnapshot) => void,
  onReady: () => void,
  onFatalError: (err: unknown) => void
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
    emergencyReports: [],
    healthReports: [],
    taghreedaProfiles: [],
    tweets: [],
    tweetLikes: [],
    taghreedaFollows: [],
    tikbookProfiles: [],
    tikbookVideos: [],
    tikbookLikes: [],
    tikbookFollows: [],
  };

  const readyKeys = new Set<string>();
  const TOTAL_STREAMS = 28;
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
        emergencyReports: state.emergencyReports,
        healthReports: state.healthReports,
        taghreedaProfiles: state.taghreedaProfiles,
        tweets: state.tweets,
        tweetLikes: state.tweetLikes,
        taghreedaFollows: state.taghreedaFollows,
        tikbookProfiles: state.tikbookProfiles,
        tikbookVideos: state.tikbookVideos,
        tikbookLikes: state.tikbookLikes,
        tikbookFollows: state.tikbookFollows,
      },
      provinceDocs: state.provinceDocs,
    });
    if (!notifiedReady && readyKeys.size >= TOTAL_STREAMS) {
      notifiedReady = true;
      onReady();
    }
  };

  const onSnapError = (path: string) => (err: unknown) => {
    try {
      handleFirestoreError(err, OperationType.GET, path);
    } catch (wrapped) {
      onFatalError(wrapped);
    }
  };

  const unsubs: (() => void)[] = [];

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
      onSnapError('settings/main')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'provinces'),
      (snap) => {
        state.provinceDocs = snap.docs
          .map((d) => d.data() as ProvinceDoc)
          .sort((a, b) => a.order - b.order);
        emit('provinces');
      },
      onSnapError('provinces')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'jobs'),
      (snap) => {
        state.jobs = snap.docs
          .map((d) => d.data() as JobDefinition)
          .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
        emit('jobs');
      },
      onSnapError('jobs')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'policeRanks'),
      (snap) => {
        state.policeRanks = snap.docs
          .map((d) => d.data() as PoliceRank)
          .sort((a, b) => a.order - b.order);
        emit('policeRanks');
      },
      onSnapError('policeRanks')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'healthRanks'),
      (snap) => {
        state.healthRanks = snap.docs
          .map((d) => d.data() as HealthRank)
          .sort((a, b) => a.order - b.order);
        emit('healthRanks');
      },
      onSnapError('healthRanks')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'judgeRanks'),
      (snap) => {
        state.judgeRanks = snap.docs
          .map((d) => d.data() as JudgeRank)
          .sort((a, b) => a.order - b.order);
        emit('judgeRanks');
      },
      onSnapError('judgeRanks')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'departments'),
      (snap) => {
        state.departments = snap.docs.map((d) => d.data() as Department);
        emit('departments');
      },
      onSnapError('departments')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'healthDepartments'),
      (snap) => {
        state.healthDepartments = snap.docs.map((d) => d.data() as Department);
        emit('healthDepartments');
      },
      onSnapError('healthDepartments')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'accounts'),
      (snap) => {
        state.accounts = snap.docs
          .map((d) => d.data() as UserAccount)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('accounts');
      },
      onSnapError('accounts')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'citizens'),
      (snap) => {
        state.citizens = snap.docs
          .map((d) => normalizeCitizenDoc(d.data() as Partial<Citizen>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        emit('citizens');
      },
      onSnapError('citizens')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'assets'),
      (snap) => {
        state.assets = snap.docs
          .map((d) => d.data() as CitizenAsset)
          .sort((a, b) => b.addedAt.localeCompare(a.addedAt));
        emit('assets');
      },
      onSnapError('assets')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'policeRoster'),
      (snap) => {
        state.policeRoster = snap.docs
          .map((d) => d.data() as PoliceOfficer)
          .sort((a, b) => a.hiredAt.localeCompare(b.hiredAt));
        emit('policeRoster');
      },
      onSnapError('policeRoster')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'healthRoster'),
      (snap) => {
        state.healthRoster = snap.docs
          .map((d) => d.data() as HealthOfficer)
          .sort((a, b) => a.hiredAt.localeCompare(b.hiredAt));
        emit('healthRoster');
      },
      onSnapError('healthRoster')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'records'),
      (snap) => {
        state.records = snap.docs
          .map((d) => d.data() as CriminalRecord)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        emit('records');
      },
      onSnapError('records')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'warrants'),
      (snap) => {
        state.warrants = snap.docs
          .map((d) => d.data() as Warrant)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        emit('warrants');
      },
      onSnapError('warrants')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'logs'), orderBy('timestamp', 'desc'), limit(250)),
      (snap) => {
        state.logs = snap.docs.map((d) => d.data() as OperationLog);
        emit('logs');
      },
      onSnapError('logs')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'bankTransactions'),
      (snap) => {
        state.bankTransactions = snap.docs
          .map((d) => d.data() as BankTransaction)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        emit('bankTransactions');
      },
      onSnapError('bankTransactions')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'messages'),
      (snap) => {
        state.messages = snap.docs
          .map((d) => d.data() as ChatMessage)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('messages');
      },
      onSnapError('messages')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'emergencyReports'),
      (snap) => {
        state.emergencyReports = snap.docs
          .map((d) => d.data() as EmergencyReport)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        emit('emergencyReports');
      },
      onSnapError('emergencyReports')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'healthReports'),
      (snap) => {
        state.healthReports = snap.docs
          .map((d) => d.data() as HealthReport)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        emit('healthReports');
      },
      onSnapError('healthReports')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'taghreedaProfiles'),
      (snap) => {
        state.taghreedaProfiles = snap.docs
          .map((d) => d.data() as SocialProfile)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('taghreedaProfiles');
      },
      onSnapError('taghreedaProfiles')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'tweets'),
      (snap) => {
        state.tweets = snap.docs
          .map((d) => d.data() as Tweet)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        emit('tweets');
      },
      onSnapError('tweets')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'tweetLikes'),
      (snap) => {
        state.tweetLikes = snap.docs.map((d) => d.data() as SocialLike);
        emit('tweetLikes');
      },
      onSnapError('tweetLikes')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'taghreedaFollows'),
      (snap) => {
        state.taghreedaFollows = snap.docs.map((d) => d.data() as SocialFollow);
        emit('taghreedaFollows');
      },
      onSnapError('taghreedaFollows')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'tikbookProfiles'),
      (snap) => {
        state.tikbookProfiles = snap.docs
          .map((d) => d.data() as SocialProfile)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        emit('tikbookProfiles');
      },
      onSnapError('tikbookProfiles')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'tikbookVideos'),
      (snap) => {
        state.tikbookVideos = snap.docs
          .map((d) => d.data() as TikbookVideo)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        emit('tikbookVideos');
      },
      onSnapError('tikbookVideos')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'tikbookLikes'),
      (snap) => {
        state.tikbookLikes = snap.docs.map((d) => d.data() as SocialLike);
        emit('tikbookLikes');
      },
      onSnapError('tikbookLikes')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'tikbookFollows'),
      (snap) => {
        state.tikbookFollows = snap.docs.map((d) => d.data() as SocialFollow);
        emit('tikbookFollows');
      },
      onSnapError('tikbookFollows')
    )
  );

  return () => {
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
  log: OperationLog
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'citizens', id: citizenId }];
  recordIds.forEach((id) => ops.push({ type: 'delete', col: 'records', id }));
  warrantIds.forEach((id) => ops.push({ type: 'delete', col: 'warrants', id }));
  assetIds.forEach((id) => ops.push({ type: 'delete', col: 'assets', id }));
  officerIds.forEach((id) => ops.push({ type: 'delete', col: 'policeRoster', id }));
  healthOfficerIds.forEach((id) => ops.push({ type: 'delete', col: 'healthRoster', id }));
  healthReportIds.forEach((id) => ops.push({ type: 'delete', col: 'healthReports', id }));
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
  const ops: BatchOp[] = [
    {
      type: 'update',
      col: 'jobs',
      id: job.id,
      data: {
        name: cleanName,
        sector: clampStr((job.sector ?? '').trim(), 80),
        description: clampStr((job.description ?? '').trim(), 300),
        order: Math.max(0, Math.min(1000, Number(job.order) || 0)),
      },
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
    emergencyReportIds: string[];
    healthReportIds: string[];
    taghreedaProfileIds?: string[];
    tweetIds?: string[];
    tweetLikeIds?: string[];
    taghreedaFollowIds?: string[];
    tikbookProfileIds?: string[];
    tikbookVideoIds?: string[];
    tikbookLikeIds?: string[];
    tikbookFollowIds?: string[];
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
  (existingState.tikbookFollowIds ?? []).forEach((id) =>
    deleteOps.push({ type: 'delete', col: 'tikbookFollows', id })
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
  (targetDb.tikbookFollows ?? []).forEach((f) =>
    createOps.push({ type: 'set', col: 'tikbookFollows', id: f.id, data: sanitizeSocialFollow(f) })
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

export async function fsDeleteTweet(tweetId: string, likeIds: string[]): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'tweets', id: tweetId }];
  likeIds.forEach((lid) => ops.push({ type: 'delete', col: 'tweetLikes', id: lid }));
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
  videoUrl?: string
): Promise<void> {
  const ops: BatchOp[] = [{ type: 'delete', col: 'tikbookVideos', id: videoId }];
  likeIds.forEach((lid) => ops.push({ type: 'delete', col: 'tikbookLikes', id: lid }));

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
  col: 'tweetLikes' | 'tikbookLikes',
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
