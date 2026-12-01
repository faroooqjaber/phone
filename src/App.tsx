import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  FileText,
  Siren,
  Settings2,
  Search,
  LogOut,
  KeyRound,
  Menu,
  X,
  ShieldCheck,
  Cloud,
  HeartPulse,
  PhoneCall,
  Smartphone,
} from 'lucide-react';
import {
  AgencyType,
  AssetType,
  BankTransaction,
  ChatMessage,
  Citizen,
  CitizenAsset,
  CitizenStatus,
  CriminalRecord,
  DEFAULT_JOB_TITLE,
  DEFAULT_PROVINCES,
  EmergencyReport,
  EmergencyReportAgency,
  EmergencyReportStatus,
  HealthOfficer,
  HealthReport,
  InstallableAppId,
  JobDefinition,
  JudgePermissions,
  MAX_PROVINCES,
  MDTDatabase,
  OfficerDutyStatus,
  OfficerSpecialty,
  OperationLog,
  PhoneAppId,
  PhoneSession,
  PhoneWallpaperId,
  PoliceOfficer,
  Province,
  RecordStatus,
  RecordType,
  SocialProfile,
  SystemSettings,
  TikbookVideo,
  ToastMessage,
  Tweet,
  UserAccount,
  Warrant,
  WarrantAgency,
  WarrantSeverity,
  WarrantStatus,
} from './types/mdt';
import {
  EXCLUSIVE_ADMIN_PASSWORD,
  EXCLUSIVE_ADMIN_USERNAME,
  INITIAL_SEED_DATA,
} from './data/seedData';
import {
  computeCitizenGeneralStatus,
  copyTextToClipboard,
  exportHealthRosterToCSV,
  exportRosterToCSV,
  generateCitizenPassword,
  generateId,
  generateUniqueNationalId,
  getCitizenFullName,
  getConversationId,
  parseBooleanFlag,
  parseCsvLines,
  parseDutyStatus,
  parseHealthSpecialties,
  parseSpecialties,
} from './utils/mdtHelpers';
import {
  ensureDatabaseSeeded,
  fsAddAsset,
  fsAddProvince,
  fsAdminAdjustBalance,
  fsAdminBatchSalary,
  fsAppendLog,
  fsBankTransfer,
  fsChangeAdminPassword,
  fsCreateCitizen,
  fsCreateEmergencyReport,
  fsCreateHealthReport,
  fsCreateJob,
  fsCreateRecordWithStatus,
  fsCreateTikbookVideo,
  fsCreateTikbookVideoWithChunks,
  fsCreateTweet,
  fsCreateWarrantWithStatus,
  fsDeleteAccount,
  fsDeleteAsset,
  fsDeleteChatMessage,
  fsDeleteCitizenCascade,
  fsDeleteDepartment,
  fsDeleteHealthDepartment,
  fsDeleteHealthRank,
  fsDeleteHealthReport,
  fsDeleteJobSafely,
  fsDeleteJudgeRank,
  fsDeletePoliceRank,
  fsDeleteProvince,
  fsDeleteRecord,
  fsDeleteTikbookVideo,
  fsDeleteTweet,
  fsFireHealthOfficer,
  fsFireOfficer,
  fsHireHealthOfficer,
  fsHireOfficer,
  fsImportCsvBatch,
  fsImportHealthCsvBatch,
  fsReorderHealthRanks,
  fsReorderPoliceRanks,
  fsReplaceEntireDatabase,
  fsSaveAccount,
  fsSaveDepartment,
  fsSaveHealthDepartment,
  fsSaveHealthRank,
  fsSaveJudgeRank,
  fsSavePoliceRank,
  fsSaveSocialProfile,
  fsSendMessage,
  fsSetSocialVerified,
  fsToggleSocialFollow,
  fsToggleSocialLike,
  fsUpdateAsset,
  fsUpdateCitizen,
  fsUpdateEmergencyReportStatus,
  fsUpdateHealthOfficer,
  fsUpdateJobWithCitizenSync,
  fsUpdateOfficer,
  fsUpdateProvince,
  fsUpdateRecordStatus,
  fsUpdateSettings,
  fsUpdateWarrantStatus,
  ProvinceDoc,
  subscribeToMdtDatabase,
} from './services/mdtFirestore';
import { CityEmblem } from './components/CityEmblem';
import { CityLogo } from './components/CityLogo';
import { LoginScreen } from './components/LoginScreen';
import { DashboardView, MdtNavTab } from './components/DashboardView';
import { CitizensView } from './components/CitizensView';
import { RecordsView } from './components/RecordsView';
import { WarrantsView } from './components/WarrantsView';
import { PoliceRosterView } from './components/PoliceRosterView';
import { HealthRosterView } from './components/HealthRosterView';
import { IncomingReportsView } from './components/IncomingReportsView';
import { HealthReportsView } from './components/HealthReportsView';
import { AdminPanelView } from './components/AdminPanelView';
import { CitizenProfileModal } from './components/CitizenProfileModal';
import { CommandPinModal } from './components/CommandPinModal';
import { ToastContainer } from './components/ToastContainer';
import { SmartphoneFrame } from './components/phone/SmartphoneFrame';
import { SmartphoneLoginScreen } from './components/phone/SmartphoneLoginScreen';
import { PhoneHomeScreen } from './components/phone/PhoneHomeScreen';
import { PhoneBankApp } from './components/phone/PhoneBankApp';
import { PhoneMessagesApp } from './components/phone/PhoneMessagesApp';
import { PhoneReportsApp } from './components/phone/PhoneReportsApp';
import { PhoneStoreApp } from './components/phone/PhoneStoreApp';
import { PhoneCitizenIdApp } from './components/phone/PhoneCitizenIdApp';
import { PhoneSettingsApp } from './components/phone/PhoneSettingsApp';
import { PhoneTaghreedaApp } from './components/phone/PhoneTaghreedaApp';
import { PhoneTikbookApp } from './components/phone/PhoneTikbookApp';
import { getCitizenStatusStyle } from './utils/statusStyles';
import { PHONE_WALLPAPERS } from './utils/phoneThemes';

const SESSION_USER_KEY = 'mdt_active_user_id';
const PHONE_SESSION_KEY = 'mdt_phone_session';
const LAST_WALLPAPER_KEY = 'mdt_last_wallpaper_id';

function migrateExclusiveAdmin(accounts: UserAccount[]): UserAccount[] {
  const nonAdmins = accounts.filter((a) => a.agency !== 'admin');
  const existingAdmin = accounts.find((a) => a.agency === 'admin');
  const adminAccount: UserAccount =
    existingAdmin && existingAdmin.username !== 'admin'
      ? existingAdmin
      : {
          id: existingAdmin?.id ?? 'acc-admin',
          fullName: 'المسؤول العام للنظام',
          username: EXCLUSIVE_ADMIN_USERNAME,
          password: EXCLUSIVE_ADMIN_PASSWORD,
          agency: 'admin',
          rankId: 'admin-root',
          active: true,
          createdAt: existingAdmin?.createdAt ?? '2026-11-20T08:00:00.000Z',
        };
  return [adminAccount, ...nonAdmins];
}

export default function App() {
  const [db, setDb] = useState<MDTDatabase>(INITIAL_SEED_DATA);
  const [provinceDocs, setProvinceDocs] = useState<ProvinceDoc[]>([]);
  const [isCloudReady, setIsCloudReady] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  // Smartphone vs Landscape Tablet MDT Mode
  const [deviceMode, setDeviceMode] = useState<'phone' | 'tablet'>('phone');
  const [phoneSession, setPhoneSession] = useState<PhoneSession>(() => {
    try {
      const raw = sessionStorage.getItem(PHONE_SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as PhoneSession;
    } catch {
      return null;
    }
  });
  const [activePhoneApp, setActivePhoneApp] = useState<PhoneAppId>('home');
  const [initialTikbookVideoId, setInitialTikbookVideoId] = useState<string | null>(null);
  const [lastWallpaperId, setLastWallpaperId] = useState<PhoneWallpaperId>(() => {
    try {
      const saved = localStorage.getItem(LAST_WALLPAPER_KEY);
      if (saved && PHONE_WALLPAPERS.some((w) => w.id === saved)) {
        return saved as PhoneWallpaperId;
      }
    } catch {
      // ignore localStorage errors
    }
    return 'obsidian-blue';
  });

  // MDT Session State
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(SESSION_USER_KEY);
    } catch {
      return null;
    }
  });
  const [commandMode, setCommandMode] = useState(false);
  const [healthCommandMode, setHealthCommandMode] = useState(false);
  const [activeTab, setActiveTab] = useState<MdtNavTab>('dashboard');
  const [selectedCitizenId, setSelectedCitizenId] = useState<string | null>(null);
  const [showCommandPinModal, setShowCommandPinModal] = useState(false);
  const [showHealthCommandPinModal, setShowHealthCommandPinModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Global search state
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const mobileSearchBoxRef = useRef<HTMLDivElement>(null);

  const addToast = (type: ToastMessage['type'], text: string) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  // Connect & Subscribe to Firebase Firestore Real-time Sync
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;

    (async () => {
      try {
        await ensureDatabaseSeeded();
        if (!active) return;
        unsubscribe = subscribeToMdtDatabase(
          (snap) => {
            if (!active) return;
            setDb(snap.database);
            setProvinceDocs(snap.provinceDocs);
          },
          () => {
            if (active) setIsCloudReady(true);
          },
          (err) => {
            if (active) {
              setFatalError(err instanceof Error ? err : new Error(String(err)));
            }
          }
        );
      } catch (err) {
        if (active) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    })();

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Sync MDT session user ID cleanly to sessionStorage
  useEffect(() => {
    try {
      if (currentUserId) {
        sessionStorage.setItem(SESSION_USER_KEY, currentUserId);
      } else {
        sessionStorage.removeItem(SESSION_USER_KEY);
      }
    } catch {
      // ignore sessionStorage errors
    }
  }, [currentUserId]);

  // Sync Smartphone session cleanly to sessionStorage
  useEffect(() => {
    try {
      if (phoneSession) {
        sessionStorage.setItem(PHONE_SESSION_KEY, JSON.stringify(phoneSession));
      } else {
        sessionStorage.removeItem(PHONE_SESSION_KEY);
      }
    } catch {
      // ignore sessionStorage errors
    }
  }, [phoneSession]);

  // Close search dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktop = searchBoxRef.current?.contains(target) ?? false;
      const inMobile = mobileSearchBoxRef.current?.contains(target) ?? false;
      if (!inDesktop && !inMobile) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (fatalError) {
    throw fatalError;
  }

  const runCloudOp = (promise: Promise<void>, fallbackErrMsg: string) => {
    promise.catch((err) => {
      console.error(err);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operationType') || msg.includes('Missing or insufficient permissions')) {
        setFatalError(err instanceof Error ? err : new Error(msg));
        return;
      }
      addToast('error', fallbackErrMsg);
    });
  };

  const currentUser: UserAccount | null = useMemo(
    () => db.accounts.find((a) => a.id === currentUserId) ?? null,
    [db.accounts, currentUserId]
  );

  const currentPhoneCitizen: Citizen | null = useMemo(() => {
    if (phoneSession?.kind !== 'citizen') return null;
    return db.citizens.find((c) => c.id === phoneSession.citizenId) ?? null;
  }, [db.citizens, phoneSession]);

  const phoneAdminAccount: UserAccount | null = useMemo(() => {
    if (phoneSession?.kind !== 'admin') return null;
    return (
      db.accounts.find((a) => a.id === phoneSession.accountId && a.agency === 'admin') ?? null
    );
  }, [db.accounts, phoneSession]);

  // If logged-in MDT user is deleted or deactivated remotely, sign out gracefully
  useEffect(() => {
    if (isCloudReady && currentUserId && (!currentUser || !currentUser.active)) {
      setCurrentUserId(null);
      setCommandMode(false);
      setHealthCommandMode(false);
    }
  }, [isCloudReady, currentUserId, currentUser]);

  // If logged-in Smartphone citizen/admin is deleted remotely, clear phoneSession
  useEffect(() => {
    if (!isCloudReady || !phoneSession) return;
    if (phoneSession.kind === 'citizen' && !currentPhoneCitizen) {
      setPhoneSession(null);
      setActivePhoneApp('home');
    } else if (phoneSession.kind === 'admin' && !phoneAdminAccount) {
      setPhoneSession(null);
      setActivePhoneApp('home');
    }
  }, [isCloudReady, phoneSession, currentPhoneCitizen, phoneAdminAccount]);

  // Keep lock-screen wallpaper preference synced with active user's cloud theme
  useEffect(() => {
    const activeWp =
      phoneSession?.kind === 'admin'
        ? db.settings.adminWallpaperId
        : phoneSession?.kind === 'citizen'
          ? currentPhoneCitizen?.wallpaperId
          : undefined;
    if (activeWp && PHONE_WALLPAPERS.some((w) => w.id === activeWp)) {
      setLastWallpaperId(activeWp);
      try {
        localStorage.setItem(LAST_WALLPAPER_KEY, activeWp);
      } catch {
        // ignore localStorage errors
      }
    }
  }, [phoneSession, currentPhoneCitizen?.wallpaperId, db.settings.adminWallpaperId]);

  const currentRankName = useMemo(() => {
    if (!currentUser) return '';
    if (currentUser.agency === 'admin') return 'المسؤول العام للنظام';
    if (currentUser.agency === 'police') {
      return db.policeRanks.find((r) => r.id === currentUser.rankId)?.name ?? 'عسكري';
    }
    if (currentUser.agency === 'health') {
      return db.healthRanks.find((r) => r.id === currentUser.rankId)?.name ?? 'مسعف / طبيب';
    }
    return db.judgeRanks.find((r) => r.id === currentUser.rankId)?.name ?? 'قاضي';
  }, [currentUser, db.policeRanks, db.healthRanks, db.judgeRanks]);

  const judgePerms: JudgePermissions = useMemo(() => {
    if (!currentUser || currentUser.agency !== 'justice') {
      return {
        manageCitizens: false,
        manageVerdicts: false,
        manageWarrants: false,
        deleteRecords: false,
        viewFullRecords: false,
      };
    }
    const rank = db.judgeRanks.find((r) => r.id === currentUser.rankId);
    return (
      rank?.permissions ?? {
        manageCitizens: false,
        manageVerdicts: false,
        manageWarrants: false,
        deleteRecords: false,
        viewFullRecords: true,
      }
    );
  }, [currentUser, db.judgeRanks]);

  // Derived capability flags
  const isAdmin = currentUser?.agency === 'admin';
  const isPolice = currentUser?.agency === 'police';
  const isJustice = currentUser?.agency === 'justice';
  const isHealth = currentUser?.agency === 'health';

  const canManageCitizens =
    isAdmin ||
    Boolean(currentUser?.canManageCitizens) ||
    (isJustice &&
      (judgePerms.manageCitizens ||
        Boolean(db.settings.citizenCreateAgencies?.includes('justice')))) ||
    (isPolice && Boolean(db.settings.citizenCreateAgencies?.includes('police'))) ||
    (isHealth && Boolean(db.settings.citizenCreateAgencies?.includes('health')));
  const canManageAssets = isAdmin || isJustice;
  const canIssueCitations = isAdmin || isPolice || (isJustice && judgePerms.manageVerdicts);
  const canManageVerdicts = isAdmin || (isJustice && judgePerms.manageVerdicts);
  const canManageWarrants = isAdmin || (isJustice && judgePerms.manageWarrants);
  const canIssuePoliceWarrant = isAdmin || isPolice;
  const canDeleteRecords = isAdmin || (isJustice && judgePerms.deleteRecords);
  const canManageRoster = isAdmin || (isPolice && commandMode);
  const canManageHealthRoster = isAdmin || (isHealth && healthCommandMode);
  const canManageHealthReports = isAdmin || isHealth;

  const makeLog = (
    action: string,
    details: string,
    actor?: UserAccount | null
  ): OperationLog => {
    const logActor = actor ?? currentUser;
    return {
      id: generateId('log'),
      action,
      details,
      actorName: logActor?.fullName ?? 'النظام',
      actorAgency: logActor?.agency ?? 'admin',
      timestamp: new Date().toISOString(),
    };
  };

  // ==================== SMARTPHONE OS HANDLERS ====================

  const handlePhoneCitizenLogin = (nationalId: string, password: string): string | null => {
    const cleanId = nationalId.trim();
    const citizen = db.citizens.find((c) => c.nationalId === cleanId);
    if (!citizen) {
      return 'لا يوجد مواطن مسجل بهذا الرقم الوطني.';
    }
    if (!citizen.password || citizen.password !== password) {
      return 'كلمة السر غير صحيحة.';
    }
    setPhoneSession({ kind: 'citizen', citizenId: citizen.id });
    setActivePhoneApp('home');
    addToast('success', `تم فتح الهاتف: أهلاً ${getCitizenFullName(citizen)}`);
    return null;
  };

  const handlePhoneAdminLogin = (username: string, password: string): string | null => {
    const account = db.accounts.find(
      (a) => a.agency === 'admin' && a.username.toLowerCase() === username.toLowerCase()
    );
    if (!account) {
      return 'حساب المسؤول غير صحيح.';
    }
    if (account.password !== password) {
      return 'كلمة مرور المسؤول غير صحيحة.';
    }
    if (!account.active) {
      return 'الحساب معطّل.';
    }
    setPhoneSession({ kind: 'admin', accountId: account.id });
    setCurrentUserId(account.id);
    setActivePhoneApp('home');
    addToast('success', `أهلاً بك، ${account.fullName}`);
    return null;
  };

  const handlePhoneLogout = () => {
    setPhoneSession(null);
    setActivePhoneApp('home');
  };

  const handleChangeCitizenPhonePassword = (newPassword: string): string | null => {
    if (!currentPhoneCitizen) return 'لا يوجد حساب مواطن نشط.';
    if (newPassword.trim().length < 4) return 'كلمة السر يجب أن تكون 4 أحرف على الأقل.';
    const syncedAccountIds = db.accounts
      .filter((a) => a.citizenId === currentPhoneCitizen.id)
      .map((a) => a.id);
    const log = makeLog(
      'تحديث كلمة السر الموحدة',
      `قام المواطن ${getCitizenFullName(currentPhoneCitizen)} بتحديث كلمة سره الشخصية الموحدة.`
    );
    runCloudOp(
      fsUpdateCitizen(
        currentPhoneCitizen.id,
        { password: newPassword.trim() },
        log,
        syncedAccountIds
      ),
      'تعذر تحديث كلمة السر الموحدة.'
    );
    addToast('success', 'تم تحديث كلمة السر الموحدة للهاتف وبوابة الوزارة بنجاح.');
    return null;
  };

  const handleInstallPhoneApp = (appId: InstallableAppId) => {
    if (phoneSession?.kind === 'admin') {
      addToast('success', 'التطبيق مثبّت بالفعل للمسؤول العام.');
      return;
    }
    if (!currentPhoneCitizen) return;
    const baseApps: InstallableAppId[] = Array.isArray(currentPhoneCitizen.installedApps)
      ? [...currentPhoneCitizen.installedApps]
      : currentPhoneCitizen.mdtInstalled
        ? ['mdt']
        : [];
    if (!baseApps.includes(appId)) {
      const nextApps = [...baseApps, appId];
      runCloudOp(
        fsUpdateCitizen(currentPhoneCitizen.id, {
          installedApps: nextApps,
          ...(appId === 'mdt' ? { mdtInstalled: true } : {}),
        }),
        'تعذر حفظ تثبيت التطبيق في السحابة.'
      );
    }
    const labelMap: Record<InstallableAppId, string> = {
      mdt: 'MDT',
      taghreeda: 'تغريدة',
      tikbook: 'التيك بوك',
    };
    addToast('success', `تم تحميل وتثبيت تطبيق ${labelMap[appId]} في هاتفك!`);
  };

  const handleSavePhoneAvatar = (avatarUrl: string) => {
    const cleanUrl = avatarUrl.trim();
    if (phoneSession?.kind === 'admin') {
      const nextSettings: SystemSettings = { ...db.settings, adminAvatarUrl: cleanUrl };
      runCloudOp(fsUpdateSettings(nextSettings), 'تعذر تحديث الصورة الشخصية في السحابة.');
      addToast('success', 'تم تحديث الصورة الشخصية للمسؤول بنجاح.');
      return;
    }
    if (!currentPhoneCitizen) return;
    runCloudOp(
      fsUpdateCitizen(currentPhoneCitizen.id, { avatarUrl: cleanUrl }),
      'تعذر حفظ الصورة الشخصية في السحابة.'
    );
    addToast('success', 'تم تحديث صورتك الشخصية بنجاح.');
  };

  const handleSavePhoneWallpaper = (wallpaperId: PhoneWallpaperId) => {
    setLastWallpaperId(wallpaperId);
    try {
      localStorage.setItem(LAST_WALLPAPER_KEY, wallpaperId);
    } catch {
      // ignore
    }
    if (phoneSession?.kind === 'admin') {
      const nextSettings: SystemSettings = { ...db.settings, adminWallpaperId: wallpaperId };
      runCloudOp(fsUpdateSettings(nextSettings), 'تعذر تحديث المظهر في السحابة.');
      addToast('success', 'تم تطبيق المظهر الجديد على هاتفك.');
      return;
    }
    if (!currentPhoneCitizen) return;
    runCloudOp(
      fsUpdateCitizen(currentPhoneCitizen.id, { wallpaperId }),
      'تعذر حفظ المظهر في السحابة.'
    );
    addToast('success', 'تم تطبيق المظهر الجديد على هاتفك.');
  };

  const getPhoneSocialIdentity = () => {
    if (phoneSession?.kind === 'admin') {
      return {
        ownerId: phoneAdminAccount?.id ?? 'acc-admin',
        ownerType: 'admin' as const,
        nationalId: 'ADMIN',
      };
    }
    if (currentPhoneCitizen) {
      return {
        ownerId: currentPhoneCitizen.id,
        ownerType: 'citizen' as const,
        nationalId: currentPhoneCitizen.nationalId,
      };
    }
    return null;
  };

  const handleSaveSocialProfile = (
    platform: 'taghreeda' | 'tikbook',
    payload: {
      id?: string;
      displayName: string;
      username: string;
      bio: string;
      avatarUrl: string;
    },
    isNew: boolean
  ): string | null => {
    const identity = getPhoneSocialIdentity();
    if (!identity) return 'يجب تسجيل الدخول أولاً.';
    const cleanDisplay = payload.displayName.trim();
    const cleanUsername = payload.username.trim().replace(/^@+/, '').toLowerCase();
    if (cleanDisplay.length < 2) {
      return 'الاسم الظاهر يجب أن يكون حرفين على الأقل.';
    }
    if (!/^[a-z0-9_]{2,32}$/.test(cleanUsername)) {
      return 'اسم المستخدم (@) يجب أن يحتوي على أحرف إنجليزية أو أرقام أو _ (من 2 إلى 32 رمزاً).';
    }
    const profilesList =
      platform === 'taghreeda' ? db.taghreedaProfiles : db.tikbookProfiles;
    const col = platform === 'taghreeda' ? 'taghreedaProfiles' : 'tikbookProfiles';
    const existingDuplicate = profilesList.find(
      (p) => p.username.toLowerCase() === cleanUsername && p.id !== payload.id
    );
    if (existingDuplicate) {
      return `المعرف @${cleanUsername} مستخدم بالفعل. اختر معرفاً آخر.`;
    }

    if (isNew) {
      if (profilesList.some((p) => p.ownerId === identity.ownerId)) {
        return 'لديك حساب منشأ بالفعل في هذا التطبيق.';
      }
      const newProfile: SocialProfile = {
        id: generateId(platform === 'taghreeda' ? 'tgp' : 'tkp'),
        ownerId: identity.ownerId,
        ownerType: identity.ownerType,
        nationalId: identity.nationalId,
        displayName: cleanDisplay,
        username: cleanUsername,
        bio: payload.bio.trim(),
        avatarUrl: payload.avatarUrl.trim(),
        verified: false,
        createdAt: new Date().toISOString(),
      };
      runCloudOp(fsSaveSocialProfile(col, newProfile, true), 'تعذر إنشاء الحساب في السحابة.');
      addToast(
        'success',
        platform === 'taghreeda'
          ? 'تم إنشاء حسابك في تغريدة بنجاح!'
          : 'تم إنشاء قناتك في التيك بوك بنجاح!'
      );
      return null;
    }

    const existing = profilesList.find((p) => p.id === payload.id);
    if (!existing || existing.ownerId !== identity.ownerId) {
      return 'لا يمكن تعديل هذا الملف الشخصي.';
    }
    const updatedProfile: SocialProfile = {
      ...existing,
      displayName: cleanDisplay,
      username: cleanUsername,
      bio: payload.bio.trim(),
      avatarUrl: payload.avatarUrl.trim(),
    };
    runCloudOp(fsSaveSocialProfile(col, updatedProfile, false), 'تعذر تحديث الملف الشخصي.');
    addToast('success', 'تم تحديث بيانات حسابك بنجاح.');
    return null;
  };

  const handleCreateTweet = (
    authorId: string,
    content: string,
    imageUrl?: string
  ): string | null => {
    const identity = getPhoneSocialIdentity();
    if (!identity) return 'يجب تسجيل الدخول أولاً.';
    const author = db.taghreedaProfiles.find((p) => p.id === authorId);
    if (!author || author.ownerId !== identity.ownerId) {
      return 'حساب النشر غير صالح.';
    }
    const cleanText = content.trim();
    if (!cleanText) return 'اكتب نص التغريدة أولاً.';
    const tweet: Tweet = {
      id: generateId('tw'),
      authorId: author.id,
      content: cleanText.slice(0, 280),
      ...(imageUrl?.trim() ? { imageUrl: imageUrl.trim() } : {}),
      createdAt: new Date().toISOString(),
    };
    runCloudOp(fsCreateTweet(tweet), 'تعذر نشر التغريدة في السحابة.');
    addToast('success', 'تم نشر تغريدتك!');
    return null;
  };

  const handleDeleteTweet = (tweetId: string) => {
    const identity = getPhoneSocialIdentity();
    const target = db.tweets.find((t) => t.id === tweetId);
    if (!target) return;
    const author = db.taghreedaProfiles.find((p) => p.id === target.authorId);
    const canDelete =
      phoneSession?.kind === 'admin' || (identity && author?.ownerId === identity.ownerId);
    if (!canDelete) return;
    const likeIds = db.tweetLikes.filter((l) => l.targetId === tweetId).map((l) => l.id);
    runCloudOp(fsDeleteTweet(tweetId, likeIds), 'تعذر حذف التغريدة.');
    addToast('warning', 'تم حذف التغريدة.');
  };

  const handleToggleTweetLike = (tweetId: string, userId: string) => {
    const likeId = `${tweetId}__${userId}`;
    const existing = db.tweetLikes.some(
      (l) => l.targetId === tweetId && l.userId === userId
    );
    runCloudOp(
      fsToggleSocialLike(
        'tweetLikes',
        {
          id: likeId,
          targetId: tweetId,
          userId,
          createdAt: new Date().toISOString(),
        },
        existing
      ),
      'تعذر تحديث الإعجاب.'
    );
  };

  const handleToggleTaghreedaFollow = (followerId: string, targetId: string) => {
    if (followerId === targetId) return;
    const followId = `${followerId}__${targetId}`;
    const existing = db.taghreedaFollows.some(
      (f) => f.followerId === followerId && f.targetId === targetId
    );
    runCloudOp(
      fsToggleSocialFollow(
        'taghreedaFollows',
        {
          id: followId,
          followerId,
          targetId,
          createdAt: new Date().toISOString(),
        },
        existing
      ),
      'تعذر تحديث المتابعة.'
    );
  };

  const handleCreateTikbookVideo = async (
    authorId: string,
    payload: {
      videoUrl?: string;
      chunks?: string[];
      mimeType?: string;
      caption: string;
      audioLabel?: string;
      onUploadProgress?: (pct: number, stage: string) => void;
    }
  ): Promise<string | null> => {
    const identity = getPhoneSocialIdentity();
    if (!identity) return 'يجب تسجيل الدخول أولاً.';
    const author = db.tikbookProfiles.find((p) => p.id === authorId);
    if (!author || author.ownerId !== identity.ownerId) {
      return 'حساب النشر غير صالح.';
    }
    const cleanCaption = payload.caption.trim();
    if (!cleanCaption) return 'أدخل وصفاً للمقطع.';

    const videoId = generateId('tkv');
    const createdAt = new Date().toISOString();

    if (payload.chunks && payload.chunks.length > 0) {
      const mime = payload.mimeType || 'video/mp4';
      const chunkedRef = `chunked://${videoId}?count=${payload.chunks.length}&mime=${encodeURIComponent(mime)}`;
      const video: TikbookVideo = {
        id: videoId,
        authorId: author.id,
        videoUrl: chunkedRef,
        caption: cleanCaption.slice(0, 220),
        audioLabel: payload.audioLabel?.trim() || 'الصوت الأصلي',
        createdAt,
      };
      try {
        payload.onUploadProgress?.(10, `جاري رفع الفيديو إلى السحابة (0 / ${payload.chunks.length})...`);
        await fsCreateTikbookVideoWithChunks(video, payload.chunks, (done, total) => {
          const pct = 10 + Math.round((done / total) * 85);
          payload.onUploadProgress?.(pct, `جاري رفع الفيديو إلى السحابة (${done} / ${total})...`);
        });
        payload.onUploadProgress?.(100, 'تم نشر الفيديو بنجاح!');
        addToast('success', 'تم نشر الفيديو على التيك بوك بنجاح!');
        return null;
      } catch (error) {
        console.error('TikBook chunked upload failed:', error);
        return 'تعذر رفع الفيديو إلى السحابة. يرجى التحقق من الاتصال والمحاولة مرة أخرى.';
      }
    }

    const cleanUrl = (payload.videoUrl ?? '').trim();
    const isHttpVideo = cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://');
    const isDataVideo = cleanUrl.startsWith('data:video/') && cleanUrl.length <= 938000;
    if (!cleanUrl || (!isHttpVideo && !isDataVideo)) {
      return 'أدخل رابط فيديو صالح يبدأ بـ http:// أو https:// أو ارفع ملف فيديو من الجهاز.';
    }
    const video: TikbookVideo = {
      id: videoId,
      authorId: author.id,
      videoUrl: cleanUrl,
      caption: cleanCaption.slice(0, 220),
      audioLabel: payload.audioLabel?.trim() || 'الصوت الأصلي',
      createdAt,
    };
    try {
      payload.onUploadProgress?.(60, 'جاري حفظ ونشر الفيديو في السحابة...');
      await fsCreateTikbookVideo(video);
      payload.onUploadProgress?.(100, 'تم نشر الفيديو بنجاح!');
      addToast('success', 'تم نشر الفيديو على التيك بوك بنجاح!');
      return null;
    } catch (error) {
      console.error('TikBook publish failed:', error);
      return 'تعذر نشر الفيديو في السحابة. تأكد من صحة البيانات والاتصال.';
    }
  };

  const handleDeleteTikbookVideo = (videoId: string) => {
    const identity = getPhoneSocialIdentity();
    const target = db.tikbookVideos.find((v) => v.id === videoId);
    if (!target) return;
    const author = db.tikbookProfiles.find((p) => p.id === target.authorId);
    const canDelete =
      phoneSession?.kind === 'admin' || (identity && author?.ownerId === identity.ownerId);
    if (!canDelete) return;
    const likeIds = db.tikbookLikes.filter((l) => l.targetId === videoId).map((l) => l.id);
    runCloudOp(fsDeleteTikbookVideo(videoId, likeIds, target.videoUrl), 'تعذر حذف المقطع.');
    addToast('warning', 'تم حذف مقطع الفيديو.');
  };

  const handleToggleTikbookLike = (videoId: string, userId: string) => {
    const likeId = `${videoId}__${userId}`;
    const existing = db.tikbookLikes.some(
      (l) => l.targetId === videoId && l.userId === userId
    );
    runCloudOp(
      fsToggleSocialLike(
        'tikbookLikes',
        {
          id: likeId,
          targetId: videoId,
          userId,
          createdAt: new Date().toISOString(),
        },
        existing
      ),
      'تعذر تحديث الإعجاب.'
    );
  };

  const handleToggleTikbookFollow = (followerId: string, targetId: string) => {
    if (followerId === targetId) return;
    const followId = `${followerId}__${targetId}`;
    const existing = db.tikbookFollows.some(
      (f) => f.followerId === followerId && f.targetId === targetId
    );
    runCloudOp(
      fsToggleSocialFollow(
        'tikbookFollows',
        {
          id: followId,
          followerId,
          targetId,
          createdAt: new Date().toISOString(),
        },
        existing
      ),
      'تعذر تحديث المتابعة.'
    );
  };

  const handleAdminVerifySocialProfile = (
    platform: 'taghreeda' | 'tikbook',
    profileId: string,
    verified: boolean
  ) => {
    const isAdminActor = isAdmin || phoneSession?.kind === 'admin';
    if (!isAdminActor) return;
    const col = platform === 'taghreeda' ? 'taghreedaProfiles' : 'tikbookProfiles';
    const profiles =
      platform === 'taghreeda' ? db.taghreedaProfiles : db.tikbookProfiles;
    const target = profiles.find((p) => p.id === profileId);
    const log = makeLog(
      verified ? 'توثيق حساب اجتماعي' : 'إلغاء توثيق حساب اجتماعي',
      `${platform === 'taghreeda' ? 'تغريدة' : 'التيك بوك'}: @${target?.username ?? profileId}`,
      phoneAdminAccount ?? currentUser
    );
    runCloudOp(
      fsSetSocialVerified(col, profileId, verified, log),
      'تعذر تحديث حالة التوثيق في السحابة.'
    );
    addToast(
      verified ? 'success' : 'warning',
      verified ? 'تم توثيق الحساب بالشارة الزرقاء!' : 'تم سحب شارة التوثيق من الحساب.'
    );
  };

  const handleShareTikbookToChat = (
    receiverCitizenId: string,
    video: TikbookVideo,
    authorName: string
  ) => {
    if (!currentPhoneCitizen) {
      addToast('info', 'المشاركة المباشرة في المحادثات متاحة من حساب المواطن.');
      return;
    }
    const cleanAuthor = authorName.replace(/::/g, ' ').trim();
    const cleanCaption = video.caption.replace(/::/g, ' ').replace(/\n/g, ' ').trim();
    handleSendPhoneMessage(
      receiverCitizenId,
      `#tikbook:${video.id}::${cleanAuthor}::${cleanCaption}`
    );
    addToast('success', 'تم إرسال مقطع الفيديو إلى المحادثة!');
  };

  const handleOpenMdtTablet = () => {
    if (phoneSession?.kind === 'admin' && phoneAdminAccount) {
      setCurrentUserId(phoneAdminAccount.id);
      setActiveTab('admin');
    } else if (currentUser?.agency === 'health') {
      setActiveTab('dashboard');
    }
    setDeviceMode('tablet');
  };

  // Smartphone Bank
  const handlePhoneTransfer = (
    recipientNationalId: string,
    amount: number,
    reason: string
  ): string | null => {
    if (!currentPhoneCitizen) return 'التحويل المباشر متاح لحسابات المواطنين.';
    const cleanTarget = recipientNationalId.trim();
    const recipient = db.citizens.find((c) => c.nationalId === cleanTarget);
    if (!recipient) return 'لا يوجد حساب بنكي مرتبط بهذا الرقم الوطني.';
    if (recipient.id === currentPhoneCitizen.id) return 'لا يمكنك التحويل لنفسك.';
    if (!Number.isFinite(amount) || amount <= 0) return 'أدخل مبلغ تحويل صحيح أكبر من صفر.';

    const senderBalance = currentPhoneCitizen.balance ?? 0;
    if (senderBalance < amount) {
      return `رصيدك الحالي (${senderBalance}$) غير كافٍ لإتمام العملية.`;
    }

    const tx: BankTransaction = {
      id: generateId('tx'),
      fromCitizenId: currentPhoneCitizen.id,
      fromName: getCitizenFullName(currentPhoneCitizen),
      fromNationalId: currentPhoneCitizen.nationalId,
      toCitizenId: recipient.id,
      toName: getCitizenFullName(recipient),
      toNationalId: recipient.nationalId,
      amount,
      reason: reason.trim() || 'حوالة مالية',
      type: 'transfer',
      createdAt: new Date().toISOString(),
    };

    runCloudOp(
      fsBankTransfer(
        currentPhoneCitizen.id,
        senderBalance - amount,
        recipient.id,
        (recipient.balance ?? 0) + amount,
        tx
      ),
      'تعذر إتمام التحويل البنكي في السحابة.'
    );
    addToast('success', `تم تحويل $${amount.toLocaleString('en-US')} إلى ${getCitizenFullName(recipient)}`);
    return null;
  };

  const handleAdminAdjustBalance = (
    citizenId: string,
    newBalance: number,
    reason: string
  ): string | null => {
    const target = db.citizens.find((c) => c.id === citizenId);
    if (!target) return 'المواطن غير موجود.';
    if (!Number.isFinite(newBalance) || newBalance < 0) return 'رصيد غير صالح.';

    const oldBalance = target.balance ?? 0;
    const diff = newBalance - oldBalance;
    const tx: BankTransaction | null =
      diff !== 0
        ? {
            id: generateId('tx'),
            fromCitizenId: diff > 0 ? 'CENTRAL_BANK' : target.id,
            fromName: diff > 0 ? 'البنك المركزي الحكومي' : getCitizenFullName(target),
            fromNationalId: diff > 0 ? '000000' : target.nationalId,
            toCitizenId: diff > 0 ? target.id : 'CENTRAL_BANK',
            toName: diff > 0 ? getCitizenFullName(target) : 'البنك المركزي الحكومي',
            toNationalId: diff > 0 ? target.nationalId : '000000',
            amount: Math.abs(diff),
            reason: reason.trim() || 'تعديل إداري للرصيد',
            type: diff > 0 ? 'admin_deposit' : 'admin_deduct',
            createdAt: new Date().toISOString(),
          }
        : null;

    const log = makeLog(
      'تعديل رصيد بنكي',
      `${getCitizenFullName(target)} (${target.nationalId}): من $${oldBalance} إلى $${newBalance}`
    );
    runCloudOp(
      fsAdminAdjustBalance(citizenId, newBalance, tx, log),
      'تعذر تعديل الرصيد في السحابة.'
    );
    addToast('success', `تم تحديث رصيد ${getCitizenFullName(target)}.`);
    return null;
  };

  const handleAdminDisburseSalary = (
    scope: 'all' | 'police' | 'health',
    amount: number,
    reason: string
  ): string | null => {
    if (!Number.isFinite(amount) || amount <= 0) return 'أدخل مبلغ راتب صحيح.';

    let targetCitizens: Citizen[] = [];
    if (scope === 'all') {
      targetCitizens = db.citizens;
    } else if (scope === 'police') {
      const ids = new Set(db.policeRoster.map((o) => o.citizenId));
      targetCitizens = db.citizens.filter((c) => ids.has(c.id));
    } else {
      const ids = new Set(db.healthRoster.map((o) => o.citizenId));
      targetCitizens = db.citizens.filter((c) => ids.has(c.id));
    }

    if (targetCitizens.length === 0) {
      return 'لا يوجد مواطنون مستحقون ضمن الفئة المحددة.';
    }

    const nowIso = new Date().toISOString();
    const updates = targetCitizens.map((c) => ({
      citizenId: c.id,
      nextBalance: (c.balance ?? 0) + amount,
      tx: {
        id: generateId('sal'),
        fromCitizenId: 'CENTRAL_BANK',
        fromName: 'الخزانة الحكومية (الرواتب)',
        fromNationalId: '000000',
        toCitizenId: c.id,
        toName: getCitizenFullName(c),
        toNationalId: c.nationalId,
        amount,
        reason: reason.trim() || 'صرف رواتب حكومية',
        type: 'salary' as const,
        createdAt: nowIso,
      },
    }));

    const scopeLabel =
      scope === 'all' ? 'جميع المواطنين' : scope === 'police' ? 'منسوبي الشرطة' : 'منسوبي الصحة';
    const log = makeLog(
      'صرف رواتب جماعية',
      `${scopeLabel} (${targetCitizens.length} مستفيد) — $${amount} لكل فرد`
    );

    runCloudOp(fsAdminBatchSalary(updates, log), 'تعذر تنفيذ صرف الرواتب في السحابة.');
    addToast('success', `تم صرف $${amount.toLocaleString('en-US')} لـ ${targetCitizens.length} حساب.`);
    return null;
  };

  const handleResetCitizenPhonePassword = (citizenId: string, newPassword: string): string | null => {
    const target = db.citizens.find((c) => c.id === citizenId);
    if (!target) return 'المواطن غير موجود.';
    if (!newPassword.trim() || newPassword.trim().length < 4) {
      return 'كلمة السر يجب أن تكون 4 أحرف على الأقل.';
    }
    const syncedAccountIds = db.accounts
      .filter((a) => a.citizenId === citizenId)
      .map((a) => a.id);
    const log = makeLog(
      'تعيين كلمة السر الموحدة لمواطن',
      `${getCitizenFullName(target)} (${target.nationalId})`
    );
    runCloudOp(
      fsUpdateCitizen(citizenId, { password: newPassword.trim() }, log, syncedAccountIds),
      'تعذر تحديث كلمة السر الموحدة.'
    );
    addToast('success', `تم تحديث كلمة السر الموحدة للمواطن ${getCitizenFullName(target)}.`);
    return null;
  };

  // Smartphone Messages
  const handleSendPhoneMessage = (receiverCitizenId: string, text: string) => {
    if (!currentPhoneCitizen) return;
    const receiver = db.citizens.find((c) => c.id === receiverCitizenId);
    if (!receiver) return;
    const msg: ChatMessage = {
      id: generateId('msg'),
      conversationId: getConversationId(currentPhoneCitizen.id, receiver.id),
      senderId: currentPhoneCitizen.id,
      senderName: getCitizenFullName(currentPhoneCitizen),
      senderNationalId: currentPhoneCitizen.nationalId,
      receiverId: receiver.id,
      receiverName: getCitizenFullName(receiver),
      receiverNationalId: receiver.nationalId,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };
    runCloudOp(fsSendMessage(msg), 'تعذر إرسال الرسالة.');
  };

  const handleDeletePhoneMessage = (messageId: string) => {
    if (!currentPhoneCitizen) return;
    const target = db.messages.find((m) => m.id === messageId);
    if (!target || target.senderId !== currentPhoneCitizen.id || target.isDeleted) return;
    runCloudOp(
      fsDeleteChatMessage(target.id, getCitizenFullName(currentPhoneCitizen)),
      'تعذر حذف الرسالة في السحابة.'
    );
    addToast('info', 'تم حذف رسالتك.');
  };

  // 911 Emergency Reports (Citizen Phone -> Police or Health ONLY)
  const handleCreateEmergencyReport = (payload: {
    agency: EmergencyReportAgency;
    title: string;
    location: string;
    details: string;
  }): string | null => {
    if (!payload.title.trim() || !payload.location.trim() || !payload.details.trim()) {
      return 'يرجى تعبئة كافة تفاصيل البلاغ.';
    }
    const reporterId = currentPhoneCitizen?.id ?? 'admin-reporter';
    const reporterName = currentPhoneCitizen
      ? getCitizenFullName(currentPhoneCitizen)
      : phoneAdminAccount?.fullName ?? 'المسؤول العام';
    const reporterNatId = currentPhoneCitizen?.nationalId ?? '000000';

    const report: EmergencyReport = {
      id: generateId('rep'),
      agency: payload.agency,
      title: payload.title.trim(),
      details: payload.details.trim(),
      location: payload.location.trim(),
      reporterCitizenId: reporterId,
      reporterName,
      reporterNationalId: reporterNatId,
      status: 'قيد الانتظار',
      createdAt: new Date().toISOString(),
    };
    const log = makeLog(
      'بلاغ طوارئ 911 جديد',
      `${payload.agency === 'police' ? 'الشرطة' : 'الصحة'}: ${report.title} — ${report.location}`
    );
    runCloudOp(fsCreateEmergencyReport(report, log), 'تعذر إرسال البلاغ في السحابة.');
    addToast('success', 'تم إرسال البلاغ بنجاح للجهة المختصة.');
    return null;
  };

  const handleUpdateEmergencyReportStatus = (
    reportId: string,
    status: EmergencyReportStatus
  ) => {
    if (!currentUser) return;
    const nowIso = new Date().toISOString();
    const target = db.emergencyReports.find((r) => r.id === reportId);
    const updates =
      status === 'تم الاستلام'
        ? { status, acceptedBy: currentUser.fullName, acceptedAt: nowIso }
        : { status, closedBy: currentUser.fullName, closedAt: nowIso };
    const log = makeLog(
      `تحديث بلاغ 911 (${status})`,
      `${target?.title ?? reportId} — بواسطة ${currentUser.fullName}`
    );
    runCloudOp(
      fsUpdateEmergencyReportStatus(reportId, updates, log),
      'تعذر تحديث حالة البلاغ.'
    );
    addToast('info', `تم تحديث حالة البلاغ إلى: ${status}`);
  };

  // ==================== MDT AUTHENTICATION ====================

  const handleLogin = (
    agency: AgencyType,
    identifier: string,
    password: string
  ): string | null => {
    const cleanId = identifier.trim();

    if (agency === 'admin') {
      const account = db.accounts.find(
        (a) => a.agency === 'admin' && a.username.toLowerCase() === cleanId.toLowerCase()
      );
      if (!account) {
        return 'بيانات دخول المسؤول غير صحيحة.';
      }
      if (account.password !== password) {
        return 'كلمة مرور المسؤول غير صحيحة.';
      }
      if (!account.active) {
        return 'تم تعطيل هذا الحساب من قبل المسؤول العام.';
      }
      setCurrentUserId(account.id);
      setCommandMode(false);
      setHealthCommandMode(false);
      setActiveTab('admin');
      runCloudOp(
        fsAppendLog(makeLog('تسجيل دخول MDT', `دخول ${account.fullName} إلى بوابة ${agency}`, account)),
        'تعذر تسجيل عملية الدخول في السجل السحابي.'
      );
      addToast('success', `أهلاً بك، ${account.fullName}`);
      return null;
    }

    const citizen = db.citizens.find((c) => c.nationalId === cleanId);
    if (!citizen) {
      return 'لا يوجد مواطن مسجل بهذا الرقم الوطني.';
    }

    const account = db.accounts.find(
      (a) => a.agency === agency && (a.citizenId === citizen.id || a.username === citizen.nationalId)
    );
    if (!account) {
      return 'هذا الرقم الوطني غير مصرح له أو غير موظف في هذه الوزارة.';
    }
    if (!account.active) {
      return 'تم تعطيل صلاحية دخولك لهذه الوزارة من قبل المسؤول العام أو القيادة.';
    }
    if (!citizen.password || citizen.password !== password) {
      return 'كلمة السر غير صحيحة. يرجى استخدام كلمة السر الشخصية الموحدة للمواطن.';
    }

    setCurrentUserId(account.id);
    setCommandMode(false);
    setHealthCommandMode(false);
    setActiveTab('dashboard');
    runCloudOp(
      fsAppendLog(makeLog('تسجيل دخول MDT', `دخول ${account.fullName} إلى بوابة ${agency}`, account)),
      'تعذر تسجيل عملية الدخول في السجل السحابي.'
    );
    addToast('success', `أهلاً بك، ${account.fullName}`);
    return null;
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    setCommandMode(false);
    setHealthCommandMode(false);
    setSelectedCitizenId(null);
    setGlobalSearch('');
    setMobileMenuOpen(false);
  };

  const handleVerifyCommandPin = (pin: string): boolean => {
    if (pin === db.settings.commandPin) {
      setCommandMode(true);
      setActiveTab('roster');
      runCloudOp(
        fsAppendLog(makeLog('تفعيل وضع قيادة الشرطة', 'تم فتح مركز القيادة باستخدام الرمز الموحد.')),
        'تعذر تسجيل العملية في السحابة.'
      );
      addToast('success', 'تم تفعيل وضع إدارة قيادة الشرطة (Command Center).');
      return true;
    }
    return false;
  };

  const handleVerifyHealthCommandPin = (pin: string): boolean => {
    const expected = db.settings.healthCommandPin ?? 'EMS-2026';
    if (pin === expected) {
      setHealthCommandMode(true);
      setActiveTab('health_roster');
      runCloudOp(
        fsAppendLog(makeLog('تفعيل وضع قيادة الصحة', 'تم فتح إدارة الطاقم الطبي بالرمز الموحد.')),
        'تعذر تسجيل العملية في السحابة.'
      );
      addToast('success', 'تم تفعيل وضع قيادة وزارة الصحة.');
      return true;
    }
    return false;
  };

  // ==================== CITIZEN OPERATIONS ====================

  const handleCreateCitizen = (payload: {
    firstName: string;
    secondName: string;
    age: number;
    province: Province;
    password?: string;
    jobId?: string;
    jobTitle?: string;
  }): Citizen => {
    const nationalId = generateUniqueNationalId(db.citizens);
    const personalPassword = payload.password?.trim() || generateCitizenPassword();
    const matchedJob = payload.jobId ? db.jobs.find((j) => j.id === payload.jobId) : undefined;
    const resolvedJobId = matchedJob ? matchedJob.id : '';
    const resolvedJobTitle =
      matchedJob?.name ?? (payload.jobTitle?.trim() || DEFAULT_JOB_TITLE);
    const newCitizen: Citizen = {
      id: generateId('cit'),
      firstName: payload.firstName,
      secondName: payload.secondName,
      age: payload.age,
      province: payload.province,
      nationalId,
      generalStatus: 'سليم',
      createdAt: new Date().toISOString(),
      password: personalPassword,
      balance: 5000,
      mdtInstalled: false,
      installedApps: [],
      wallpaperId: 'obsidian-blue',
      avatarUrl: '',
      jobId: resolvedJobId,
      jobTitle: resolvedJobTitle,
    };
    if (!canManageCitizens) {
      addToast('error', 'إضافة المواطنين متاحة حصراً للمسؤول العام والمخولين.');
      return newCitizen;
    }
    const log = makeLog(
      'إضافة مواطن جديد',
      `${getCitizenFullName(newCitizen)} (الرقم الوطني: ${nationalId} — الوظيفة: ${resolvedJobTitle})`
    );
    runCloudOp(fsCreateCitizen(newCitizen, log), 'تعذر حفظ المواطن في قاعدة البيانات السحابية.');
    addToast('success', `تم تسجيل المواطن برقم وطني: ${nationalId}`);
    return newCitizen;
  };

  const handleUpdateCitizen = (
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
  ) => {
    const syncedAccountIds = db.accounts
      .filter((a) => a.citizenId === citizenId)
      .map((a) => a.id);
    const syncedFullName = `${updates.firstName.trim()} ${updates.secondName.trim()}`;
    const log = makeLog(
      'تعديل بيانات مواطن',
      `${syncedFullName} — الحالة: ${updates.generalStatus}${updates.jobTitle ? ` — الوظيفة: ${updates.jobTitle}` : ''}`
    );
    runCloudOp(
      fsUpdateCitizen(citizenId, updates, log, syncedAccountIds, syncedFullName),
      'تعذر تحديث بيانات المواطن في قاعدة البيانات السحابية.'
    );
    addToast('success', 'تم تحديث بيانات المواطن بنجاح.');
  };

  const handleDeleteCitizen = (citizenId: string) => {
    const target = db.citizens.find((c) => c.id === citizenId);
    if (!target) return;
    if (selectedCitizenId === citizenId) {
      setSelectedCitizenId(null);
    }
    const recordIds = db.records.filter((r) => r.citizenId === citizenId).map((r) => r.id);
    const warrantIds = db.warrants.filter((w) => w.citizenId === citizenId).map((w) => w.id);
    const assetIds = db.assets.filter((a) => a.citizenId === citizenId).map((a) => a.id);
    const officerIds = db.policeRoster.filter((o) => o.citizenId === citizenId).map((o) => o.id);
    const healthOfficerIds = db.healthRoster
      .filter((o) => o.citizenId === citizenId)
      .map((o) => o.id);
    const healthReportIds = db.healthReports
      .filter((hr) => hr.citizenId === citizenId)
      .map((hr) => hr.id);
    const affectedAccounts = db.accounts.filter((a) => a.citizenId === citizenId);
    const log = makeLog(
      'حذف ملف مواطن',
      `تم حذف المواطن ${getCitizenFullName(target)} (${target.nationalId}) وكافة سجلاته.`
    );
    runCloudOp(
      fsDeleteCitizenCascade(
        citizenId,
        recordIds,
        warrantIds,
        assetIds,
        officerIds,
        healthOfficerIds,
        healthReportIds,
        affectedAccounts,
        log
      ),
      'تعذر حذف ملف المواطن من قاعدة البيانات السحابية.'
    );
    addToast('warning', `تم حذف المواطن ${getCitizenFullName(target)} بنجاح.`);
  };

  // ==================== ASSETS, RECORDS, WARRANTS ====================

  const handleAddAsset = (payload: {
    citizenId: string;
    type: AssetType;
    name: string;
    notes: string;
  }) => {
    if (!currentUser) return;
    const newAsset: CitizenAsset = {
      id: generateId('ast'),
      citizenId: payload.citizenId,
      type: payload.type,
      name: payload.name,
      notes: payload.notes,
      addedBy: currentUser.fullName,
      addedAt: new Date().toISOString(),
    };
    const citizen = db.citizens.find((c) => c.id === payload.citizenId);
    const log = makeLog(
      'إضافة ممتلك لمواطن',
      `${getCitizenFullName(citizen)} — ${payload.type}: ${payload.name}`
    );
    runCloudOp(fsAddAsset(newAsset, log), 'تعذر إضافة الممتلك إلى السحابة.');
    addToast('success', 'تمت إضافة الممتلك إلى ملف المواطن.');
  };

  const handleUpdateAsset = (
    assetId: string,
    updates: {
      type: AssetType;
      name: string;
      notes: string;
    }
  ) => {
    const log = makeLog('تعديل ممتلك مواطن', `${updates.type}: ${updates.name}`);
    runCloudOp(fsUpdateAsset(assetId, updates, log), 'تعذر تحديث الممتلك في السحابة.');
    addToast('success', 'تم تحديث بيانات الممتلك.');
  };

  const handleDeleteAsset = (assetId: string) => {
    const target = db.assets.find((a) => a.id === assetId);
    const log = makeLog('حذف ممتلك مواطن', target ? target.name : assetId);
    runCloudOp(fsDeleteAsset(assetId, log), 'تعذر حذف الممتلك من السحابة.');
    addToast('warning', 'تم حذف الممتلك من سجل المواطن.');
  };

  const handleAddRecord = (payload: {
    citizenId: string;
    charge: string;
    type: RecordType;
    fineAmount: number;
    jailMonths: number;
    status: RecordStatus;
  }) => {
    if (!currentUser) return;
    const newRec: CriminalRecord = {
      id: generateId('rec'),
      citizenId: payload.citizenId,
      charge: payload.charge,
      type: payload.type,
      fineAmount: payload.fineAmount,
      jailMonths: payload.jailMonths,
      status: payload.status,
      issuerName: currentUser.fullName,
      issuerRank: currentRankName,
      issuerAgency: currentUser.agency,
      createdAt: new Date().toISOString(),
    };
    const nextRecords = [newRec, ...db.records];
    const generalStatus = computeCitizenGeneralStatus(payload.citizenId, db.warrants, nextRecords);
    const cit = db.citizens.find((c) => c.id === payload.citizenId);
    const log = makeLog(
      payload.type === 'verdict' ? 'إصدار حكم قضائي' : 'تسجيل مخالفة',
      `${getCitizenFullName(cit)} — ${payload.charge}`
    );
    runCloudOp(
      fsCreateRecordWithStatus(newRec, payload.citizenId, generalStatus, log),
      'تعذر حفظ السجل الجنائي في السحابة.'
    );
    addToast(
      'success',
      payload.type === 'verdict' ? 'تم إصدار الحكم القضائي.' : 'تم تسجيل المخالفة بنجاح.'
    );
  };

  const handleUpdateRecordStatus = (recordId: string, status: RecordStatus) => {
    const target = db.records.find((r) => r.id === recordId);
    const nextRecords = db.records.map((r) => (r.id === recordId ? { ...r, status } : r));
    const generalStatus = target
      ? computeCitizenGeneralStatus(target.citizenId, db.warrants, nextRecords)
      : null;
    const log = makeLog('تحديث حالة مخالفة/حكم', `تم تغيير الحالة إلى (${status})`);
    runCloudOp(
      fsUpdateRecordStatus(recordId, status, target?.citizenId ?? null, generalStatus, log),
      'تعذر تحديث حالة السجل في السحابة.'
    );
    addToast('info', `تم تحديث الحالة إلى: ${status}`);
  };

  const handleDeleteRecord = (recordId: string) => {
    const target = db.records.find((r) => r.id === recordId);
    const nextRecords = db.records.filter((r) => r.id !== recordId);
    const generalStatus = target
      ? computeCitizenGeneralStatus(target.citizenId, db.warrants, nextRecords)
      : null;
    const log = makeLog('حذف سجل جنائي', target ? target.charge : recordId);
    runCloudOp(
      fsDeleteRecord(recordId, target?.citizenId ?? null, generalStatus, log),
      'تعذر حذف السجل من السحابة.'
    );
    addToast('warning', 'تم حذف السجل المحدد.');
  };

  const handleAddWarrant = (payload: {
    citizenId: string;
    reason: string;
    severity: WarrantSeverity;
    requestingAgency: WarrantAgency;
  }) => {
    if (!currentUser) return;
    const newWarrant: Warrant = {
      id: generateId('war'),
      citizenId: payload.citizenId,
      reason: payload.reason,
      severity: payload.severity,
      requestingAgency: payload.requestingAgency,
      status: 'نشط',
      issuerName: currentUser.fullName,
      issuerRank: currentRankName,
      createdAt: new Date().toISOString(),
    };
    const nextWarrants = [newWarrant, ...db.warrants];
    const generalStatus = computeCitizenGeneralStatus(payload.citizenId, nextWarrants, db.records);
    const cit = db.citizens.find((c) => c.id === payload.citizenId);
    const log = makeLog(
      'إصدار تعميم مطلوب',
      `${getCitizenFullName(cit)} (${payload.requestingAgency} - ${payload.severity})`
    );
    runCloudOp(
      fsCreateWarrantWithStatus(newWarrant, payload.citizenId, generalStatus, log),
      'تعذر نشر مذكرة المطلوب في السحابة.'
    );
    addToast('success', 'تم نشر تعميم المطلوب وتحديث ملف المواطن.');
  };

  const handleUpdateWarrantStatus = (warrantId: string, status: WarrantStatus) => {
    if (!currentUser) return;
    const target = db.warrants.find((w) => w.id === warrantId);
    const resolvedAt = new Date().toISOString();
    const resolvedBy = currentUser.fullName;
    const nextWarrants = db.warrants.map((w) =>
      w.id === warrantId ? { ...w, status, resolvedAt, resolvedBy } : w
    );
    const generalStatus = target
      ? computeCitizenGeneralStatus(target.citizenId, nextWarrants, db.records)
      : null;
    const cit = target ? db.citizens.find((c) => c.id === target.citizenId) : null;
    const log = makeLog(
      `تحديث مذكرة مطلوب (${status})`,
      `${getCitizenFullName(cit)} — بواسطة ${currentUser.fullName}`
    );
    runCloudOp(
      fsUpdateWarrantStatus(
        warrantId,
        status,
        resolvedAt,
        resolvedBy,
        target?.citizenId ?? null,
        generalStatus,
        log
      ),
      'تعذر تحديث مذكرة المطلوب في السحابة.'
    );
    addToast('success', `تم تغيير حالة المطلوب إلى: ${status}`);
  };

  // ==================== HEALTH REPORTS ====================

  const handleCreateHealthReport = (payload: {
    citizenId: string;
    reportType: string;
    diagnosis: string;
    treatment: string;
    notes: string;
  }): string | null => {
    if (!currentUser) return 'يجب تسجيل الدخول أولاً.';
    const citizen = db.citizens.find((c) => c.id === payload.citizenId);
    if (!citizen) return 'المواطن غير موجود.';
    if (!payload.diagnosis.trim() || !payload.treatment.trim()) {
      return 'التشخيص والإجراء العلاجي مطلوبان.';
    }

    const report: HealthReport = {
      id: generateId('hrp'),
      citizenId: citizen.id,
      citizenNationalId: citizen.nationalId,
      reportType: payload.reportType.trim() || 'فحص سريري',
      diagnosis: payload.diagnosis.trim(),
      treatment: payload.treatment.trim(),
      doctorName: currentUser.fullName,
      doctorRank: currentRankName,
      notes: payload.notes.trim(),
      createdAt: new Date().toISOString(),
    };
    const log = makeLog(
      'إصدار تقرير صحي',
      `${getCitizenFullName(citizen)} (${citizen.nationalId}) — ${report.reportType}`
    );
    runCloudOp(fsCreateHealthReport(report, log), 'تعذر حفظ التقرير الصحي في السحابة.');
    addToast('success', 'تم تسجيل التقرير الصحي في ملف المواطن.');
    return null;
  };

  const handleDeleteHealthReport = (reportId: string) => {
    const target = db.healthReports.find((r) => r.id === reportId);
    const log = makeLog('حذف تقرير صحي', target?.reportType ?? reportId);
    runCloudOp(fsDeleteHealthReport(reportId, log), 'تعذر حذف التقرير الصحي.');
    addToast('warning', 'تم حذف التقرير الصحي.');
  };

  // ==================== POLICE ROSTER & DEPARTMENTS ====================

  const handleHireOfficer = (payload: {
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
  }): string | null => {
    const unitNorm = payload.unit.trim().toLowerCase();
    if (db.policeRoster.some((o) => o.unit.trim().toLowerCase() === unitNorm)) {
      return `رقم اليونت (${payload.unit}) مستخدم مسبقاً لعسكري آخر. يرجى اختيار رقم يونت فريد.`;
    }
    if (db.policeRoster.some((o) => o.citizenId === payload.citizenId)) {
      return 'هذا المواطن مسجل بالفعل في قائمة العساكر.';
    }

    const citizen = db.citizens.find((c) => c.id === payload.citizenId);
    if (!citizen) {
      return 'المواطن المحدد غير موجود.';
    }
    if (payload.createLoginAccount && !citizen.password?.trim()) {
      return 'يجب تعيين كلمة سر شخصية في ملف المواطن قبل منحه صلاحية دخول MDT.';
    }

    const newOfficer: PoliceOfficer = {
      id: generateId('ros'),
      citizenId: payload.citizenId,
      status: payload.status,
      rankId: payload.rankId,
      position: payload.position,
      departmentId: payload.departmentId,
      unit: payload.unit.trim(),
      points: payload.points,
      specialties: payload.specialties,
      warnings: { w1: false, w2: false, w3: false },
      comments: payload.comments,
      hiredAt: new Date().toISOString(),
    };

    const citizenPass = citizen.password?.trim() ?? '';
    const existingPoliceAcc = db.accounts.find(
      (a) => a.agency === 'police' && a.citizenId === citizen.id
    );
    const newAccount: UserAccount | null = payload.createLoginAccount
      ? {
          id: existingPoliceAcc?.id ?? generateId('acc'),
          fullName: getCitizenFullName(citizen),
          username: citizen.nationalId,
          password: citizenPass,
          agency: 'police',
          rankId: payload.rankId,
          citizenId: citizen.id,
          active: true,
          createdAt: existingPoliceAcc?.createdAt ?? new Date().toISOString(),
        }
      : null;

    const log = makeLog(
      'توظيف عسكري جديد',
      `${getCitizenFullName(citizen)} — يونت ${newOfficer.unit}`
    );
    runCloudOp(fsHireOfficer(newOfficer, newAccount, log), 'تعذر حفظ بيانات العسكري في السحابة.');
    addToast('success', 'تم توظيف العسكري وإدراجه في القائمة بنجاح.');
    return null;
  };

  const handleUpdateOfficer = (
    officerId: string,
    updates: Partial<Omit<PoliceOfficer, 'id' | 'citizenId' | 'hiredAt'>>
  ): string | null => {
    if (updates.unit) {
      const unitNorm = updates.unit.trim().toLowerCase();
      if (
        db.policeRoster.some(
          (o) => o.id !== officerId && o.unit.trim().toLowerCase() === unitNorm
        )
      ) {
        return `رقم اليونت (${updates.unit}) مستخدم لعسكري آخر. يجب أن يكون اليونت فريداً.`;
      }
    }
    const target = db.policeRoster.find((o) => o.id === officerId);
    const syncedAccountIds =
      updates.rankId && target
        ? db.accounts
            .filter((a) => a.agency === 'police' && a.citizenId === target.citizenId)
            .map((a) => a.id)
        : [];
    const log = makeLog(
      'تعديل بيانات عسكري',
      `تحديث سجل العسكري (${updates.unit ?? target?.unit ?? officerId})`
    );
    runCloudOp(
      fsUpdateOfficer(officerId, updates, syncedAccountIds, updates.rankId, log),
      'تعذر حفظ تعديلات العسكري في السحابة.'
    );
    addToast('success', 'تم حفظ بيانات العسكري.');
    return null;
  };

  const handlePromoteDemote = (officerId: string, direction: 'up' | 'down') => {
    const sortedRanks = [...db.policeRanks].sort((a, b) => a.order - b.order);
    const officer = db.policeRoster.find((o) => o.id === officerId);
    if (!officer) return;
    const idx = sortedRanks.findIndex((r) => r.id === officer.rankId);
    if (idx === -1) return;
    const nextIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (nextIdx < 0 || nextIdx >= sortedRanks.length) {
      addToast(
        'info',
        direction === 'up' ? 'العسكري في أعلى رتبة بالفعل.' : 'العسكري في أدنى رتبة بالفعل.'
      );
      return;
    }
    const newRank = sortedRanks[nextIdx];
    const citizen = db.citizens.find((c) => c.id === officer.citizenId);
    const syncedAccountIds = db.accounts
      .filter((a) => a.agency === 'police' && a.citizenId === officer.citizenId)
      .map((a) => a.id);
    const log = makeLog(
      direction === 'up' ? 'ترقية عسكري' : 'تنزيل رتبة عسكري',
      `${getCitizenFullName(citizen)} إلى رتبة ${newRank.name}`
    );
    runCloudOp(
      fsUpdateOfficer(officerId, { rankId: newRank.id }, syncedAccountIds, newRank.id, log),
      'تعذر تحديث رتبة العسكري في السحابة.'
    );
    addToast(
      'success',
      `${direction === 'up' ? 'تمت ترقية' : 'تم تنزيل'} ${getCitizenFullName(citizen)} إلى ${newRank.name}`
    );
  };

  const handleFireOfficer = (officerId: string) => {
    const officer = db.policeRoster.find((o) => o.id === officerId);
    if (!officer) return;
    const citizen = db.citizens.find((c) => c.id === officer.citizenId);
    const accountIdsToDelete = db.accounts
      .filter(
        (a) => a.agency === 'police' && a.citizenId === officer.citizenId && a.id !== currentUserId
      )
      .map((a) => a.id);
    const log = makeLog(
      'فصل عسكري',
      `تم فصل ${getCitizenFullName(citizen)} (يونت ${officer.unit}) من الخدمة.`
    );
    runCloudOp(
      fsFireOfficer(officerId, accountIdsToDelete, log),
      'تعذر تنفيذ فصل العسكري في السحابة.'
    );
    addToast('warning', `تم فصل العسكري ${getCitizenFullName(citizen)}.`);
  };

  const handleAddDepartment = (payload: {
    code: string;
    name: string;
    description: string;
  }): string | null => {
    if (db.departments.some((d) => d.code.toLowerCase() === payload.code.toLowerCase())) {
      return `رمز القسم (${payload.code}) موجود مسبقاً.`;
    }
    const newDept = { id: generateId('dept'), ...payload };
    const log = makeLog('إضافة قسم شرطي', `${newDept.code} — ${newDept.name}`);
    runCloudOp(fsSaveDepartment(newDept, true, log), 'تعذر حفظ القسم في السحابة.');
    addToast('success', `تمت إضافة القسم ${newDept.code}.`);
    return null;
  };

  const handleUpdateDepartment = (
    id: string,
    payload: { code: string; name: string; description: string }
  ): string | null => {
    if (
      db.departments.some(
        (d) => d.id !== id && d.code.toLowerCase() === payload.code.toLowerCase()
      )
    ) {
      return `رمز القسم (${payload.code}) مستخدم لقسم آخر.`;
    }
    const log = makeLog('تعديل قسم شرطي', `${payload.code} — ${payload.name}`);
    runCloudOp(fsSaveDepartment({ id, ...payload }, false, log), 'تعذر تحديث القسم في السحابة.');
    addToast('success', 'تم تحديث بيانات القسم.');
    return null;
  };

  const handleDeleteDepartment = (id: string): string | null => {
    if (db.policeRoster.some((o) => o.departmentId === id)) {
      return 'لا يمكن حذف القسم لوجود عساكر معينين فيه حالياً. انقلهم أولاً.';
    }
    if (db.departments.length <= 1) {
      return 'يجب الإبقاء على قسم شرطي واحد على الأقل.';
    }
    const target = db.departments.find((d) => d.id === id);
    const log = makeLog('حذف قسم شرطي', target?.code ?? id);
    runCloudOp(fsDeleteDepartment(id, log), 'تعذر حذف القسم من السحابة.');
    addToast('warning', `تم حذف القسم ${target?.code ?? ''}.`);
    return null;
  };

  // CSV Export & Import + Google Sheets Sync
  const handleExportCsv = () => {
    const csv = exportRosterToCSV(db.policeRoster, db.citizens, db.policeRanks, db.departments);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `police-roster-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('success', 'تم تصدير قائمة العساكر بصيغة CSV بنجاح.');
  };

  const handleImportCsvText = (csvText: string) => {
    const rows = parseCsvLines(csvText);
    if (rows.length < 2) {
      addToast('error', 'ملف CSV فارغ أو لا يحتوي على صفوف بيانات.');
      return;
    }

    const header = rows[0].map((h) => h.toLowerCase().trim());
    const col = (names: string[], fallbackIdx: number) => {
      const idx = header.findIndex((h) => names.some((n) => h.includes(n)));
      return idx !== -1 ? idx : fallbackIdx;
    };

    const nameIdx = col(['name', 'الاسم'], 0);
    const natIdx = col(['nationalid', 'الرقم الوطني'], 1);
    const statusIdx = col(['status', 'الحالة'], 2);
    const rankIdx = col(['rank', 'الرتبة'], 3);
    const posIdx = col(['position', 'المنصب'], 4);
    const deptIdx = col(['department', 'القسم'], 5);
    const unitIdx = col(['unit', 'اليونت'], 6);
    const pointsIdx = col(['points', 'النقاط'], 7);
    const specIdx = col(['specialties', 'التخصصات'], 8);
    const w1Idx = col(['warning 1', 'w1'], 9);
    const w2Idx = col(['warning 2', 'w2'], 10);
    const w3Idx = col(['warning 3', 'w3'], 11);
    const commIdx = col(['comments', 'الملاحظات'], 12);

    let importedCount = 0;
    let skippedDupUnits = 0;

    const workingCitizens = [...db.citizens];
    const workingRoster = [...db.policeRoster];
    const createdCitizens: Citizen[] = [];
    const rosterUpserts: { officer: PoliceOfficer; isNew: boolean }[] = [];

    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.every((c) => !c.trim())) continue;

      const rawName = (r[nameIdx] ?? '').trim();
      const rawNatId = (r[natIdx] ?? '').trim();
      const rawUnit = (r[unitIdx] ?? '').trim();
      if (!rawName || !rawUnit) continue;

      let citizen =
        (rawNatId ? workingCitizens.find((c) => c.nationalId === rawNatId) : undefined) ??
        workingCitizens.find(
          (c) => `${c.firstName} ${c.secondName}`.trim().toLowerCase() === rawName.toLowerCase()
        );

      if (!citizen) {
        if (!canManageCitizens) {
          continue;
        }
        const parts = rawName.split(/\s+/);
        citizen = {
          id: generateId('cit'),
          firstName: parts[0] || rawName,
          secondName: parts.slice(1).join(' ') || 'غير محدد',
          age: 26,
          province: db.provinces[0] ?? DEFAULT_PROVINCES[0],
          nationalId: generateUniqueNationalId(workingCitizens),
          generalStatus: 'سليم',
          createdAt: new Date().toISOString(),
          password: generateCitizenPassword(),
          balance: 5000,
          mdtInstalled: false,
          installedApps: [],
          wallpaperId: 'obsidian-blue',
          avatarUrl: '',
          jobId: '',
          jobTitle: DEFAULT_JOB_TITLE,
        };
        workingCitizens.push(citizen);
        createdCitizens.push(citizen);
      }

      const rawRank = (r[rankIdx] ?? '').toLowerCase();
      const matchedRank =
        db.policeRanks.find(
          (rk) => rk.name.toLowerCase().includes(rawRank) || rawRank.includes(rk.name.toLowerCase())
        ) ?? db.policeRanks[db.policeRanks.length - 1];

      const rawDept = (r[deptIdx] ?? '').toLowerCase();
      const matchedDept =
        db.departments.find(
          (d) => d.code.toLowerCase() === rawDept || d.name.toLowerCase().includes(rawDept)
        ) ?? db.departments[0];

      const existingByCitizenIdx = workingRoster.findIndex((o) => o.citizenId === citizen!.id);
      const unitTakenByOther = workingRoster.some(
        (o, idx) =>
          idx !== existingByCitizenIdx &&
          o.unit.trim().toLowerCase() === rawUnit.toLowerCase()
      );
      if (unitTakenByOther) {
        skippedDupUnits++;
        continue;
      }

      const entry: PoliceOfficer = {
        id: existingByCitizenIdx !== -1 ? workingRoster[existingByCitizenIdx].id : generateId('ros'),
        citizenId: citizen.id,
        status: parseDutyStatus(r[statusIdx] ?? 'Available'),
        rankId: matchedRank?.id ?? db.policeRanks[0].id,
        position: (r[posIdx] ?? '').trim(),
        departmentId: matchedDept?.id ?? db.departments[0].id,
        unit: rawUnit,
        points: Number(r[pointsIdx]) || 0,
        specialties: parseSpecialties(r[specIdx] ?? ''),
        warnings: {
          w1: parseBooleanFlag(r[w1Idx] ?? ''),
          w2: parseBooleanFlag(r[w2Idx] ?? ''),
          w3: parseBooleanFlag(r[w3Idx] ?? ''),
        },
        comments: (r[commIdx] ?? '').trim(),
        hiredAt:
          existingByCitizenIdx !== -1
            ? workingRoster[existingByCitizenIdx].hiredAt
            : new Date().toISOString(),
      };

      if (existingByCitizenIdx !== -1) {
        workingRoster[existingByCitizenIdx] = entry;
        rosterUpserts.push({ officer: entry, isNew: false });
      } else {
        workingRoster.push(entry);
        rosterUpserts.push({ officer: entry, isNew: true });
      }
      importedCount++;
    }

    const log = makeLog(
      'استيراد قائمة العساكر CSV',
      `تم استيراد/تحديث ${importedCount} عسكري (تجاوز ${skippedDupUnits} لتكرار اليونت)`
    );
    runCloudOp(
      fsImportCsvBatch(createdCitizens, rosterUpserts, log),
      'تعذر مزامنة بيانات CSV مع السحابة.'
    );
    addToast(
      'success',
      `تمت المزامنة: ${importedCount} عسكري.${skippedDupUnits > 0 ? ` (تم تخطي ${skippedDupUnits} لتكرار رقم اليونت)` : ''}`
    );
  };

  const handleSyncGoogleSheetsUrl = async (url: string) => {
    runCloudOp(
      fsUpdateSettings({ ...db.settings, googleSheetsCsvUrl: url }),
      'تعذر حفظ رابط Google Sheets في السحابة.'
    );
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const csvText = await response.text();
      handleImportCsvText(csvText);
    } catch {
      addToast(
        'error',
        'تعذر جلب الرابط مباشرة (تأكد من أن الرابط منشور كـ CSV عبر Publish to web أو استخدم رفع ملف CSV).'
      );
    }
  };

  // ==================== HEALTH ROSTER & DEPARTMENTS ====================

  const handleHireHealthOfficer = (payload: {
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
  }): string | null => {
    const unitNorm = payload.unit.trim().toLowerCase();
    if (db.healthRoster.some((o) => o.unit.trim().toLowerCase() === unitNorm)) {
      return `الرمز الطبي (${payload.unit}) مستخدم مسبقاً لكادر آخر. يرجى اختيار رمز فريد.`;
    }
    if (db.healthRoster.some((o) => o.citizenId === payload.citizenId)) {
      return 'هذا المواطن مسجل بالفعل في طاقم وزارة الصحة.';
    }

    const citizen = db.citizens.find((c) => c.id === payload.citizenId);
    if (!citizen) {
      return 'المواطن المحدد غير موجود.';
    }
    if (payload.createLoginAccount && !citizen.password?.trim()) {
      return 'يجب تعيين كلمة سر شخصية في ملف المواطن قبل منحه صلاحية دخول MDT.';
    }

    const newOfficer: HealthOfficer = {
      id: generateId('hros'),
      citizenId: payload.citizenId,
      status: payload.status,
      rankId: payload.rankId,
      position: payload.position,
      departmentId: payload.departmentId,
      unit: payload.unit.trim(),
      points: payload.points,
      specialties: payload.specialties,
      warnings: { w1: false, w2: false, w3: false },
      comments: payload.comments,
      hiredAt: new Date().toISOString(),
    };

    const citizenPass = citizen.password?.trim() ?? '';
    const existingHealthAcc = db.accounts.find(
      (a) => a.agency === 'health' && a.citizenId === citizen.id
    );
    const newAccount: UserAccount | null = payload.createLoginAccount
      ? {
          id: existingHealthAcc?.id ?? generateId('acc'),
          fullName: getCitizenFullName(citizen),
          username: citizen.nationalId,
          password: citizenPass,
          agency: 'health',
          rankId: payload.rankId,
          citizenId: citizen.id,
          active: true,
          createdAt: existingHealthAcc?.createdAt ?? new Date().toISOString(),
        }
      : null;

    const log = makeLog(
      'توظيف كادر صحي جديد',
      `${getCitizenFullName(citizen)} — وحدة طبية ${newOfficer.unit}`
    );
    runCloudOp(
      fsHireHealthOfficer(newOfficer, newAccount, log),
      'تعذر حفظ بيانات الكادر الصحي في السحابة.'
    );
    addToast('success', 'تم توظيف الكادر الطبي وإدراجه في وزارة الصحة.');
    return null;
  };

  const handleUpdateHealthOfficer = (
    officerId: string,
    updates: Partial<Omit<HealthOfficer, 'id' | 'citizenId' | 'hiredAt'>>
  ): string | null => {
    if (updates.unit) {
      const unitNorm = updates.unit.trim().toLowerCase();
      if (
        db.healthRoster.some(
          (o) => o.id !== officerId && o.unit.trim().toLowerCase() === unitNorm
        )
      ) {
        return `الرمز الطبي (${updates.unit}) مستخدم لكادر آخر.`;
      }
    }
    const target = db.healthRoster.find((o) => o.id === officerId);
    const syncedAccountIds =
      updates.rankId && target
        ? db.accounts
            .filter((a) => a.agency === 'health' && a.citizenId === target.citizenId)
            .map((a) => a.id)
        : [];
    const log = makeLog(
      'تعديل بيانات كادر صحي',
      `تحديث سجل (${updates.unit ?? target?.unit ?? officerId})`
    );
    runCloudOp(
      fsUpdateHealthOfficer(officerId, updates, syncedAccountIds, updates.rankId, log),
      'تعذر حفظ تعديلات الكادر الصحي في السحابة.'
    );
    addToast('success', 'تم حفظ بيانات الكادر الطبي.');
    return null;
  };

  const handlePromoteDemoteHealth = (officerId: string, direction: 'up' | 'down') => {
    const sortedRanks = [...db.healthRanks].sort((a, b) => a.order - b.order);
    const officer = db.healthRoster.find((o) => o.id === officerId);
    if (!officer) return;
    const idx = sortedRanks.findIndex((r) => r.id === officer.rankId);
    if (idx === -1) return;
    const nextIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (nextIdx < 0 || nextIdx >= sortedRanks.length) {
      addToast(
        'info',
        direction === 'up' ? 'الكادر في أعلى رتبة صحية بالفعل.' : 'الكادر في أدنى رتبة صحية بالفعل.'
      );
      return;
    }
    const newRank = sortedRanks[nextIdx];
    const citizen = db.citizens.find((c) => c.id === officer.citizenId);
    const syncedAccountIds = db.accounts
      .filter((a) => a.agency === 'health' && a.citizenId === officer.citizenId)
      .map((a) => a.id);
    const log = makeLog(
      direction === 'up' ? 'ترقية كادر صحي' : 'تنزيل رتبة كادر صحي',
      `${getCitizenFullName(citizen)} إلى رتبة ${newRank.name}`
    );
    runCloudOp(
      fsUpdateHealthOfficer(officerId, { rankId: newRank.id }, syncedAccountIds, newRank.id, log),
      'تعذر تحديث رتبة الكادر الصحي.'
    );
    addToast(
      'success',
      `${direction === 'up' ? 'تمت ترقية' : 'تم تنزيل'} ${getCitizenFullName(citizen)} إلى ${newRank.name}`
    );
  };

  const handleFireHealthOfficer = (officerId: string) => {
    const officer = db.healthRoster.find((o) => o.id === officerId);
    if (!officer) return;
    const citizen = db.citizens.find((c) => c.id === officer.citizenId);
    const accountIdsToDelete = db.accounts
      .filter(
        (a) => a.agency === 'health' && a.citizenId === officer.citizenId && a.id !== currentUserId
      )
      .map((a) => a.id);
    const log = makeLog(
      'فصل كادر صحي',
      `تم فصل ${getCitizenFullName(citizen)} (وحدة ${officer.unit}) من وزارة الصحة.`
    );
    runCloudOp(
      fsFireHealthOfficer(officerId, accountIdsToDelete, log),
      'تعذر فصل الكادر الطبي.'
    );
    addToast('warning', `تم فصل ${getCitizenFullName(citizen)} من وزارة الصحة.`);
  };

  const handleAddHealthDepartment = (payload: {
    code: string;
    name: string;
    description: string;
  }): string | null => {
    if (db.healthDepartments.some((d) => d.code.toLowerCase() === payload.code.toLowerCase())) {
      return `رمز القسم الطبي (${payload.code}) موجود مسبقاً.`;
    }
    const newDept = { id: generateId('hdept'), ...payload };
    const log = makeLog('إضافة قسم طبي', `${newDept.code} — ${newDept.name}`);
    runCloudOp(fsSaveHealthDepartment(newDept, true, log), 'تعذر حفظ القسم الطبي.');
    addToast('success', `تمت إضافة القسم الطبي ${newDept.code}.`);
    return null;
  };

  const handleUpdateHealthDepartment = (
    id: string,
    payload: { code: string; name: string; description: string }
  ): string | null => {
    if (
      db.healthDepartments.some(
        (d) => d.id !== id && d.code.toLowerCase() === payload.code.toLowerCase()
      )
    ) {
      return `رمز القسم الطبي (${payload.code}) مستخدم لقسم آخر.`;
    }
    const log = makeLog('تعديل قسم طبي', `${payload.code} — ${payload.name}`);
    runCloudOp(fsSaveHealthDepartment({ id, ...payload }, false, log), 'تعذر تحديث القسم الطبي.');
    addToast('success', 'تم تحديث بيانات القسم الطبي.');
    return null;
  };

  const handleDeleteHealthDepartment = (id: string): string | null => {
    if (db.healthRoster.some((o) => o.departmentId === id)) {
      return 'لا يمكن حذف القسم لوجود كوادر معينة فيه حالياً. انقلهم أولاً.';
    }
    if (db.healthDepartments.length <= 1) {
      return 'يجب الإبقاء على قسم طبي واحد على الأقل.';
    }
    const target = db.healthDepartments.find((d) => d.id === id);
    const log = makeLog('حذف قسم طبي', target?.code ?? id);
    runCloudOp(fsDeleteHealthDepartment(id, log), 'تعذر حذف القسم الطبي.');
    addToast('warning', `تم حذف القسم ${target?.code ?? ''}.`);
    return null;
  };

  const handleExportHealthCsv = () => {
    const csv = exportHealthRosterToCSV(
      db.healthRoster,
      db.citizens,
      db.healthRanks,
      db.healthDepartments
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `health-roster-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('success', 'تم تصدير قائمة طاقم وزارة الصحة بصيغة CSV.');
  };

  const handleImportHealthCsvText = (csvText: string) => {
    const rows = parseCsvLines(csvText);
    if (rows.length < 2) {
      addToast('error', 'ملف CSV فارغ أو لا يحتوي على صفوف بيانات.');
      return;
    }

    const header = rows[0].map((h) => h.toLowerCase().trim());
    const col = (names: string[], fallbackIdx: number) => {
      const idx = header.findIndex((h) => names.some((n) => h.includes(n)));
      return idx !== -1 ? idx : fallbackIdx;
    };

    const nameIdx = col(['name', 'الاسم'], 0);
    const natIdx = col(['nationalid', 'الرقم الوطني'], 1);
    const statusIdx = col(['status', 'الحالة'], 2);
    const rankIdx = col(['rank', 'الرتبة'], 3);
    const posIdx = col(['position', 'المنصب'], 4);
    const deptIdx = col(['department', 'القسم'], 5);
    const unitIdx = col(['medicalunit', 'unit', 'الوحدة'], 6);
    const pointsIdx = col(['points', 'النقاط'], 7);
    const specIdx = col(['specialties', 'التخصصات'], 8);
    const w1Idx = col(['warning 1', 'w1'], 9);
    const w2Idx = col(['warning 2', 'w2'], 10);
    const w3Idx = col(['warning 3', 'w3'], 11);
    const commIdx = col(['comments', 'الملاحظات'], 12);

    let importedCount = 0;
    let skippedDupUnits = 0;

    const workingCitizens = [...db.citizens];
    const workingRoster = [...db.healthRoster];
    const createdCitizens: Citizen[] = [];
    const rosterUpserts: { officer: HealthOfficer; isNew: boolean }[] = [];

    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.every((c) => !c.trim())) continue;

      const rawName = (r[nameIdx] ?? '').trim();
      const rawNatId = (r[natIdx] ?? '').trim();
      const rawUnit = (r[unitIdx] ?? '').trim();
      if (!rawName || !rawUnit) continue;

      let citizen =
        (rawNatId ? workingCitizens.find((c) => c.nationalId === rawNatId) : undefined) ??
        workingCitizens.find(
          (c) => `${c.firstName} ${c.secondName}`.trim().toLowerCase() === rawName.toLowerCase()
        );

      if (!citizen) {
        if (!canManageCitizens) {
          continue;
        }
        const parts = rawName.split(/\s+/);
        citizen = {
          id: generateId('cit'),
          firstName: parts[0] || rawName,
          secondName: parts.slice(1).join(' ') || 'غير محدد',
          age: 26,
          province: db.provinces[0] ?? DEFAULT_PROVINCES[0],
          nationalId: generateUniqueNationalId(workingCitizens),
          generalStatus: 'سليم',
          createdAt: new Date().toISOString(),
          password: generateCitizenPassword(),
          balance: 5000,
          mdtInstalled: false,
          installedApps: [],
          wallpaperId: 'obsidian-blue',
          avatarUrl: '',
          jobId: '',
          jobTitle: DEFAULT_JOB_TITLE,
        };
        workingCitizens.push(citizen);
        createdCitizens.push(citizen);
      }

      const rawRank = (r[rankIdx] ?? '').toLowerCase();
      const matchedRank =
        db.healthRanks.find(
          (rk) => rk.name.toLowerCase().includes(rawRank) || rawRank.includes(rk.name.toLowerCase())
        ) ?? db.healthRanks[db.healthRanks.length - 1];

      const rawDept = (r[deptIdx] ?? '').toLowerCase();
      const matchedDept =
        db.healthDepartments.find(
          (d) => d.code.toLowerCase() === rawDept || d.name.toLowerCase().includes(rawDept)
        ) ?? db.healthDepartments[0];

      const existingByCitizenIdx = workingRoster.findIndex((o) => o.citizenId === citizen!.id);
      const unitTakenByOther = workingRoster.some(
        (o, idx) =>
          idx !== existingByCitizenIdx &&
          o.unit.trim().toLowerCase() === rawUnit.toLowerCase()
      );
      if (unitTakenByOther) {
        skippedDupUnits++;
        continue;
      }

      const entry: HealthOfficer = {
        id:
          existingByCitizenIdx !== -1 ? workingRoster[existingByCitizenIdx].id : generateId('hros'),
        citizenId: citizen.id,
        status: parseDutyStatus(r[statusIdx] ?? 'Available'),
        rankId: matchedRank?.id ?? db.healthRanks[0].id,
        position: (r[posIdx] ?? '').trim(),
        departmentId: matchedDept?.id ?? db.healthDepartments[0].id,
        unit: rawUnit,
        points: Number(r[pointsIdx]) || 0,
        specialties: parseHealthSpecialties(r[specIdx] ?? ''),
        warnings: {
          w1: parseBooleanFlag(r[w1Idx] ?? ''),
          w2: parseBooleanFlag(r[w2Idx] ?? ''),
          w3: parseBooleanFlag(r[w3Idx] ?? ''),
        },
        comments: (r[commIdx] ?? '').trim(),
        hiredAt:
          existingByCitizenIdx !== -1
            ? workingRoster[existingByCitizenIdx].hiredAt
            : new Date().toISOString(),
      };

      if (existingByCitizenIdx !== -1) {
        workingRoster[existingByCitizenIdx] = entry;
        rosterUpserts.push({ officer: entry, isNew: false });
      } else {
        workingRoster.push(entry);
        rosterUpserts.push({ officer: entry, isNew: true });
      }
      importedCount++;
    }

    const log = makeLog(
      'استيراد كوادر الصحة CSV',
      `تم استيراد/تحديث ${importedCount} كادر طبي`
    );
    runCloudOp(
      fsImportHealthCsvBatch(createdCitizens, rosterUpserts, log),
      'تعذر مزامنة CSV مع السحابة.'
    );
    addToast('success', `تمت المزامنة: ${importedCount} كادر طبي.`);
  };

  // ==================== ADMIN OPERATIONS ====================

  const handleUpdateSettings = (updates: Partial<SystemSettings>) => {
    const nextSettings: SystemSettings = { ...db.settings, ...updates };
    const log = makeLog(
      'تحديث إعدادات النظام',
      `المدينة: ${updates.cityName ?? db.settings.cityName}`
    );
    runCloudOp(fsUpdateSettings(nextSettings, log), 'تعذر حفظ الإعدادات في السحابة.');
    addToast('success', 'تم حفظ إعدادات المدينة والأمان بنجاح.');
  };

  const handleChangeAdminPassword = (newPassword: string) => {
    const adminAcc = db.accounts.find((a) => a.agency === 'admin');
    if (!adminAcc) return;
    const log = makeLog('تغيير كلمة مرور المسؤول', 'تم تحديث كلمة المرور بنجاح.');
    runCloudOp(
      fsChangeAdminPassword(adminAcc.id, newPassword, log),
      'تعذر تحديث كلمة المرور في السحابة.'
    );
    addToast('success', 'تم تغيير كلمة مرور المسؤول العام.');
  };

  const handleExportJsonBackup = () => {
    const dataStr = JSON.stringify(db, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mdt-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('success', 'تم تصدير النسخة الاحتياطية الكاملة (JSON).');
  };

  const buildExistingIdsSnapshot = () => {
    const adminAcc = db.accounts.find((a) => a.agency === 'admin');
    return {
      provinceIds: provinceDocs.map((p) => p.id),
      jobIds: db.jobs.map((j) => j.id),
      policeRankIds: db.policeRanks.map((r) => r.id),
      healthRankIds: db.healthRanks.map((r) => r.id),
      judgeRankIds: db.judgeRanks.map((r) => r.id),
      departmentIds: db.departments.map((d) => d.id),
      healthDepartmentIds: db.healthDepartments.map((d) => d.id),
      accountIds: db.accounts.map((a) => a.id),
      citizenIds: db.citizens.map((c) => c.id),
      assetIds: db.assets.map((a) => a.id),
      rosterIds: db.policeRoster.map((o) => o.id),
      healthRosterIds: db.healthRoster.map((o) => o.id),
      recordIds: db.records.map((r) => r.id),
      warrantIds: db.warrants.map((w) => w.id),
      logIds: db.logs.map((l) => l.id),
      bankTransactionIds: db.bankTransactions.map((t) => t.id),
      messageIds: db.messages.map((m) => m.id),
      emergencyReportIds: db.emergencyReports.map((r) => r.id),
      healthReportIds: db.healthReports.map((hr) => hr.id),
      taghreedaProfileIds: db.taghreedaProfiles.map((p) => p.id),
      tweetIds: db.tweets.map((t) => t.id),
      tweetLikeIds: db.tweetLikes.map((l) => l.id),
      taghreedaFollowIds: db.taghreedaFollows.map((f) => f.id),
      tikbookProfileIds: db.tikbookProfiles.map((p) => p.id),
      tikbookVideoIds: db.tikbookVideos.map((v) => v.id),
      tikbookLikeIds: db.tikbookLikes.map((l) => l.id),
      tikbookFollowIds: db.tikbookFollows.map((f) => f.id),
      adminAccountId: adminAcc?.id ?? 'acc-admin',
    };
  };

  const handleImportJsonBackup = (jsonString: string) => {
    try {
      const parsed = JSON.parse(jsonString) as Partial<MDTDatabase>;
      if (
        !parsed.settings ||
        !Array.isArray(parsed.policeRanks) ||
        !Array.isArray(parsed.judgeRanks) ||
        !Array.isArray(parsed.accounts) ||
        !Array.isArray(parsed.citizens)
      ) {
        addToast('error', 'ملف النسخة الاحتياطية غير صالح أو غير مكتمل.');
        return;
      }
      const nextDb: MDTDatabase = {
        settings: { ...INITIAL_SEED_DATA.settings, ...parsed.settings },
        provinces:
          Array.isArray(parsed.provinces) && parsed.provinces.length > 0
            ? parsed.provinces.slice(0, MAX_PROVINCES)
            : [...DEFAULT_PROVINCES],
        jobs: Array.isArray(parsed.jobs) ? parsed.jobs : INITIAL_SEED_DATA.jobs,
        policeRanks: parsed.policeRanks,
        healthRanks: Array.isArray(parsed.healthRanks)
          ? parsed.healthRanks
          : INITIAL_SEED_DATA.healthRanks,
        judgeRanks: parsed.judgeRanks,
        departments: parsed.departments ?? INITIAL_SEED_DATA.departments,
        healthDepartments: Array.isArray(parsed.healthDepartments)
          ? parsed.healthDepartments
          : INITIAL_SEED_DATA.healthDepartments,
        accounts: migrateExclusiveAdmin(parsed.accounts),
        citizens: parsed.citizens,
        assets: Array.isArray(parsed.assets) ? parsed.assets : [],
        policeRoster: parsed.policeRoster ?? [],
        healthRoster: Array.isArray(parsed.healthRoster) ? parsed.healthRoster : [],
        records: parsed.records ?? [],
        warrants: parsed.warrants ?? [],
        logs: parsed.logs ?? [],
        bankTransactions: Array.isArray(parsed.bankTransactions) ? parsed.bankTransactions : [],
        messages: Array.isArray(parsed.messages) ? parsed.messages : [],
        emergencyReports: Array.isArray(parsed.emergencyReports) ? parsed.emergencyReports : [],
        healthReports: Array.isArray(parsed.healthReports) ? parsed.healthReports : [],
        taghreedaProfiles: Array.isArray(parsed.taghreedaProfiles) ? parsed.taghreedaProfiles : [],
        tweets: Array.isArray(parsed.tweets) ? parsed.tweets : [],
        tweetLikes: Array.isArray(parsed.tweetLikes) ? parsed.tweetLikes : [],
        taghreedaFollows: Array.isArray(parsed.taghreedaFollows) ? parsed.taghreedaFollows : [],
        tikbookProfiles: Array.isArray(parsed.tikbookProfiles) ? parsed.tikbookProfiles : [],
        tikbookVideos: Array.isArray(parsed.tikbookVideos) ? parsed.tikbookVideos : [],
        tikbookLikes: Array.isArray(parsed.tikbookLikes) ? parsed.tikbookLikes : [],
        tikbookFollows: Array.isArray(parsed.tikbookFollows) ? parsed.tikbookFollows : [],
      };
      runCloudOp(
        fsReplaceEntireDatabase(nextDb, buildExistingIdsSnapshot()),
        'تعذر رفع النسخة الاحتياطية إلى السحابة.'
      );
      addToast('success', 'تم استيراد النسخة الاحتياطية ومزامنتها سحابياً.');
    } catch {
      addToast('error', 'تعذر قراءة ملف JSON. تأكد من سلامة الملف.');
    }
  };

  const handleResetDemoData = () => {
    runCloudOp(
      fsReplaceEntireDatabase(INITIAL_SEED_DATA, buildExistingIdsSnapshot()),
      'تعذر إعادة ضبط البيانات السحابية.'
    );
    addToast('info', 'تمت إعادة ضبط البيانات التجريبية الافتراضية في السحابة.');
  };

  // Police Ranks CRUD
  const handleAddPoliceRank = (name: string) => {
    const maxOrder = db.policeRanks.reduce((m, r) => Math.max(m, r.order), 0);
    const newRank = { id: generateId('pr'), name, order: maxOrder + 1 };
    const log = makeLog('إضافة رتبة شرطة', name);
    runCloudOp(fsSavePoliceRank(newRank, true, log), 'تعذر إضافة الرتبة في السحابة.');
    addToast('success', `تمت إضافة الرتبة: ${name}`);
  };

  const handleUpdatePoliceRank = (id: string, name: string) => {
    const target = db.policeRanks.find((r) => r.id === id);
    if (!target) return;
    runCloudOp(
      fsSavePoliceRank({ ...target, name }, false),
      'تعذر تعديل اسم الرتبة في السحابة.'
    );
    addToast('success', 'تم تعديل اسم الرتبة.');
  };

  const handleMovePoliceRank = (id: string, direction: 'up' | 'down') => {
    const sorted = [...db.policeRanks].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((r) => r.id === id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx === -1 || swapIdx < 0 || swapIdx >= sorted.length) return;
    const temp = sorted[idx];
    sorted[idx] = sorted[swapIdx];
    sorted[swapIdx] = temp;
    const reordered = sorted.map((r, i) => ({ ...r, order: i + 1 }));
    runCloudOp(fsReorderPoliceRanks(reordered), 'تعذر إعادة ترتيب الرتب في السحابة.');
  };

  const handleDeletePoliceRank = (id: string): string | null => {
    if (
      db.policeRoster.some((o) => o.rankId === id) ||
      db.accounts.some((a) => a.rankId === id)
    ) {
      return 'لا يمكن حذف الرتبة لأنها مرتبطة بعساكر أو حسابات حالية.';
    }
    const remaining = db.policeRanks
      .filter((r) => r.id !== id)
      .sort((a, b) => a.order - b.order);
    runCloudOp(fsDeletePoliceRank(id, remaining), 'تعذر حذف الرتبة من السحابة.');
    addToast('warning', 'تم حذف الرتبة.');
    return null;
  };

  // Health Ranks CRUD
  const handleAddHealthRank = (name: string) => {
    const maxOrder = db.healthRanks.reduce((m, r) => Math.max(m, r.order), 0);
    const newRank = { id: generateId('hr'), name, order: maxOrder + 1 };
    const log = makeLog('إضافة رتبة صحية', name);
    runCloudOp(fsSaveHealthRank(newRank, true, log), 'تعذر إضافة الرتبة الصحية.');
    addToast('success', `تمت إضافة الرتبة الصحية: ${name}`);
  };

  const handleUpdateHealthRank = (id: string, name: string) => {
    const target = db.healthRanks.find((r) => r.id === id);
    if (!target) return;
    runCloudOp(fsSaveHealthRank({ ...target, name }, false), 'تعذر تعديل اسم الرتبة الصحية.');
    addToast('success', 'تم تعديل اسم الرتبة الصحية.');
  };

  const handleMoveHealthRank = (id: string, direction: 'up' | 'down') => {
    const sorted = [...db.healthRanks].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((r) => r.id === id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx === -1 || swapIdx < 0 || swapIdx >= sorted.length) return;
    const temp = sorted[idx];
    sorted[idx] = sorted[swapIdx];
    sorted[swapIdx] = temp;
    const reordered = sorted.map((r, i) => ({ ...r, order: i + 1 }));
    runCloudOp(fsReorderHealthRanks(reordered), 'تعذر إعادة ترتيب الرتب الصحية.');
  };

  const handleDeleteHealthRank = (id: string): string | null => {
    if (
      db.healthRoster.some((o) => o.rankId === id) ||
      db.accounts.some((a) => a.rankId === id)
    ) {
      return 'لا يمكن حذف الرتبة لأنها مرتبطة بكوادر طبية أو حسابات حالية.';
    }
    const remaining = db.healthRanks
      .filter((r) => r.id !== id)
      .sort((a, b) => a.order - b.order);
    runCloudOp(fsDeleteHealthRank(id, remaining), 'تعذر حذف الرتبة الصحية.');
    addToast('warning', 'تم حذف الرتبة الصحية.');
    return null;
  };

  // Judge Ranks CRUD
  const handleAddJudgeRank = (name: string, permissions: JudgePermissions) => {
    const maxOrder = db.judgeRanks.reduce((m, r) => Math.max(m, r.order), 0);
    const newRank = { id: generateId('jr'), name, order: maxOrder + 1, permissions };
    const log = makeLog('إضافة رتبة قضائية', name);
    runCloudOp(fsSaveJudgeRank(newRank, true, log), 'تعذر إضافة الرتبة القضائية في السحابة.');
    addToast('success', `تمت إضافة الرتبة القضائية: ${name}`);
  };

  const handleUpdateJudgeRank = (
    id: string,
    name: string,
    permissions: JudgePermissions
  ) => {
    const target = db.judgeRanks.find((r) => r.id === id);
    if (!target) return;
    runCloudOp(
      fsSaveJudgeRank({ ...target, name, permissions }, false),
      'تعذر تحديث صلاحيات الرتبة في السحابة.'
    );
    addToast('success', 'تم تحديث صلاحيات الرتبة القضائية.');
  };

  const handleDeleteJudgeRank = (id: string): string | null => {
    if (db.accounts.some((a) => a.rankId === id)) {
      return 'لا يمكن حذف الرتبة القضائية لوجود قضاة مرتبطين بها حالياً.';
    }
    runCloudOp(fsDeleteJudgeRank(id), 'تعذر حذف الرتبة القضائية من السحابة.');
    addToast('warning', 'تم حذف الرتبة القضائية.');
    return null;
  };

  // Accounts CRUD
  const handleCreateAccount = (payload: {
    fullName: string;
    username: string;
    password: string;
    agency: 'police' | 'justice' | 'health';
    rankId: string;
    citizenId?: string;
    canManageCitizens?: boolean;
  }): string | null => {
    const linkedCitizen = payload.citizenId
      ? db.citizens.find((c) => c.id === payload.citizenId)
      : undefined;
    if (!linkedCitizen) {
      return 'يجب ربط الصلاحية بملف مواطن مسجل.';
    }
    const effectiveUsername = linkedCitizen.nationalId;
    const effectivePassword = linkedCitizen.password?.trim() || payload.password;
    const effectiveFullName = getCitizenFullName(linkedCitizen);
    if (!effectivePassword) {
      return 'يجب تعيين كلمة سر شخصية في ملف المواطن أولاً.';
    }
    if (
      db.accounts.some(
        (a) =>
          a.agency === payload.agency &&
          (a.citizenId === linkedCitizen.id || a.username === effectiveUsername)
      )
    ) {
      return 'هذا المواطن يمتلك صلاحية دخول مسجلة بالفعل في هذه الوزارة.';
    }
    const newAcc: UserAccount = {
      id: generateId('acc'),
      fullName: effectiveFullName,
      username: effectiveUsername,
      password: effectivePassword,
      agency: payload.agency,
      rankId: payload.rankId,
      citizenId: linkedCitizen.id,
      active: true,
      canManageCitizens: Boolean(payload.canManageCitizens),
      createdAt: new Date().toISOString(),
    };
    const log = makeLog('إنشاء صلاحية دخول', `${newAcc.fullName} (${newAcc.agency})`);
    runCloudOp(fsSaveAccount(newAcc, true, log), 'تعذر حفظ الصلاحية في السحابة.');
    addToast('success', `تم منح صلاحية الدخول للمواطن ${newAcc.fullName}.`);
    return null;
  };

  const handleUpdateAccount = (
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
  ): string | null => {
    const existing = db.accounts.find((a) => a.id === id);
    if (!existing) return 'الحساب غير موجود.';
    const linkedCitizen = payload.citizenId
      ? db.citizens.find((c) => c.id === payload.citizenId)
      : undefined;
    if (!linkedCitizen) {
      return 'يجب ربط الصلاحية بملف مواطن مسجل.';
    }
    const effectiveUsername = linkedCitizen.nationalId;
    const effectivePassword = linkedCitizen.password?.trim() || payload.password;
    const effectiveFullName = getCitizenFullName(linkedCitizen);
    if (
      db.accounts.some(
        (a) =>
          a.id !== id &&
          a.agency === payload.agency &&
          (a.citizenId === linkedCitizen.id || a.username === effectiveUsername)
      )
    ) {
      return 'توجد صلاحية دخول أخرى لنفس المواطن في هذه الوزارة.';
    }
    const updated: UserAccount = {
      ...existing,
      ...payload,
      fullName: effectiveFullName,
      username: effectiveUsername,
      password: effectivePassword,
      citizenId: linkedCitizen.id,
      canManageCitizens: Boolean(payload.canManageCitizens),
    };
    const log = makeLog('تحديث صلاحية دخول', `${effectiveFullName} (${effectiveUsername})`);
    runCloudOp(fsSaveAccount(updated, false, log), 'تعذر تحديث الصلاحية في السحابة.');
    addToast('success', 'تم تحديث صلاحية الدخول.');
    return null;
  };

  const handleDeleteAccount = (id: string) => {
    const target = db.accounts.find((a) => a.id === id);
    const log = makeLog('حذف حساب مستخدم', target?.fullName ?? id);
    runCloudOp(fsDeleteAccount(id, log), 'تعذر حذف الحساب من السحابة.');
    addToast('warning', 'تم حذف الحساب.');
  };

  // Jobs CRUD (Admin Only)
  const handleAddJob = (payload: {
    name: string;
    sector: string;
    description: string;
  }): string | null => {
    if (!isAdmin) return 'إدارة الوظائف متاحة حصراً للمسؤول العام.';
    const cleanName = payload.name.trim();
    if (!cleanName) return 'يرجى إدخال مسمى الوظيفة.';
    if (cleanName === DEFAULT_JOB_TITLE) {
      return 'هذا المسمى محفوظ للخيار الافتراضي في النظام.';
    }
    if (db.jobs.some((j) => j.name.trim().toLowerCase() === cleanName.toLowerCase())) {
      return 'هذه الوظيفة موجودة بالفعل في القائمة المعتمدة.';
    }
    const maxOrder = db.jobs.reduce((m, j) => Math.max(m, j.order), 0);
    const newJob: JobDefinition = {
      id: generateId('job'),
      name: cleanName,
      sector: payload.sector.trim(),
      description: payload.description.trim(),
      order: maxOrder + 1,
      createdAt: new Date().toISOString(),
    };
    const log = makeLog('إضافة وظيفة جديدة', `${newJob.name}${newJob.sector ? ` (${newJob.sector})` : ''}`);
    runCloudOp(fsCreateJob(newJob, log), 'تعذر حفظ الوظيفة الجديدة في السحابة.');
    addToast('success', `تمت إضافة وظيفة: ${newJob.name}`);
    return null;
  };

  const handleUpdateJob = (
    jobId: string,
    payload: { name: string; sector: string; description: string }
  ): string | null => {
    if (!isAdmin) return 'إدارة الوظائف متاحة حصراً للمسؤول العام.';
    const existing = db.jobs.find((j) => j.id === jobId);
    if (!existing) return 'الوظيفة غير موجودة.';
    const cleanName = payload.name.trim();
    if (!cleanName) return 'يرجى إدخال مسمى الوظيفة.';
    if (cleanName === DEFAULT_JOB_TITLE) {
      return 'هذا المسمى محفوظ للخيار الافتراضي في النظام.';
    }
    if (
      db.jobs.some(
        (j) => j.id !== jobId && j.name.trim().toLowerCase() === cleanName.toLowerCase()
      )
    ) {
      return 'توجد وظيفة أخرى بنفس الاسم.';
    }
    const affectedCitizenIds = db.citizens
      .filter((c) => c.jobId === jobId)
      .map((c) => c.id);
    const updatedJob: JobDefinition = {
      ...existing,
      name: cleanName,
      sector: payload.sector.trim(),
      description: payload.description.trim(),
    };
    const log = makeLog(
      'تعديل وظيفة معتمدة',
      `${existing.name} ← ${cleanName} (تحديث ${affectedCitizenIds.length} مواطن)`
    );
    runCloudOp(
      fsUpdateJobWithCitizenSync(updatedJob, affectedCitizenIds, log),
      'تعذر تحديث الوظيفة في السحابة.'
    );
    addToast('success', `تم تحديث الوظيفة: ${cleanName}`);
    return null;
  };

  const handleDeleteJob = (jobId: string) => {
    if (!isAdmin) return;
    const target = db.jobs.find((j) => j.id === jobId);
    if (!target) return;
    const affectedCitizenIds = db.citizens
      .filter((c) => c.jobId === jobId)
      .map((c) => c.id);
    const log = makeLog(
      'حذف وظيفة معتمدة',
      `تم حذف "${target.name}" مع الإبقاء على مسمى الوظيفة محفوظاً للمواطنين (${affectedCitizenIds.length}).`
    );
    runCloudOp(
      fsDeleteJobSafely(jobId, affectedCitizenIds, log),
      'تعذر حذف الوظيفة من السحابة.'
    );
    addToast('warning', `تم حذف وظيفة "${target.name}" دون التأثير على حسابات المواطنين.`);
  };

  // Provinces CRUD (Max 5)
  const handleAddProvince = (name: string): string | null => {
    if (db.provinces.length >= MAX_PROVINCES) {
      return `تم الوصول للحد الأقصى (${MAX_PROVINCES} محافظات).`;
    }
    if (db.provinces.some((p) => p.trim().toLowerCase() === name.trim().toLowerCase())) {
      return 'هذه المحافظة موجودة بالفعل.';
    }
    const maxOrder = provinceDocs.reduce((m, p) => Math.max(m, p.order), -1);
    const newProv: ProvinceDoc = {
      id: generateId('prov'),
      name: name.trim(),
      order: maxOrder + 1,
    };
    const log = makeLog('إضافة محافظة', newProv.name);
    runCloudOp(fsAddProvince(newProv, log), 'تعذر إضافة المحافظة في السحابة.');
    addToast('success', `تمت إضافة محافظة: ${newProv.name}`);
    return null;
  };

  const handleUpdateProvince = (oldName: string, newName: string): string | null => {
    const trimmed = newName.trim();
    if (!trimmed) return 'اسم المحافظة غير صالح.';
    if (
      oldName !== trimmed &&
      db.provinces.some((p) => p.trim().toLowerCase() === trimmed.toLowerCase())
    ) {
      return 'يوجد محافظة أخرى بنفس الاسم.';
    }
    const targetDoc = provinceDocs.find((p) => p.name === oldName);
    if (!targetDoc) return 'المحافظة غير موجودة.';
    const affectedCitizenIds = db.citizens
      .filter((c) => c.province === oldName)
      .map((c) => c.id);
    const log = makeLog('تعديل اسم محافظة', `من (${oldName}) إلى (${trimmed})`);
    runCloudOp(
      fsUpdateProvince(targetDoc.id, trimmed, affectedCitizenIds, log),
      'تعذر تحديث المحافظة في السحابة.'
    );
    addToast('success', `تم تحديث المحافظة إلى: ${trimmed}`);
    return null;
  };

  const handleDeleteProvince = (name: string): string | null => {
    if (db.provinces.length <= 1) {
      return 'يجب الإبقاء على محافظة واحدة على الأقل في النظام.';
    }
    if (db.citizens.some((c) => c.province === name)) {
      return 'لا يمكن حذف المحافظة لوجود مواطنين مسجلين فيها حالياً.';
    }
    const targetDoc = provinceDocs.find((p) => p.name === name);
    if (!targetDoc) return 'المحافظة غير موجودة.';
    const log = makeLog('حذف محافظة', name);
    runCloudOp(fsDeleteProvince(targetDoc.id, log), 'تعذر حذف المحافظة من السحابة.');
    addToast('warning', `تم حذف محافظة: ${name}`);
    return null;
  };

  const handleCopyCitizenCredentials = async (citizen: Citizen) => {
    if (!isAdmin) return;
    const text = `الرقم الوطني: ${citizen.nationalId}\nكلمة السر: ${citizen.password ?? ''}`;
    const ok = await copyTextToClipboard(text);
    if (ok) {
      addToast('success', 'تم نسخ بيانات دخول المواطن');
    } else {
      addToast('error', 'تعذر النسخ التلقائي. يرجى النسخ يدوياً.');
    }
  };

  // Global search results
  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return db.citizens
      .filter(
        (c) =>
          c.firstName.toLowerCase().includes(q) ||
          c.secondName.toLowerCase().includes(q) ||
          `${c.firstName} ${c.secondName}`.toLowerCase().includes(q) ||
          c.nationalId.includes(q)
      )
      .slice(0, 8);
  }, [globalSearch, db.citizens]);

  const selectedCitizen = useMemo(
    () => db.citizens.find((c) => c.id === selectedCitizenId) ?? null,
    [db.citizens, selectedCitizenId]
  );

  // Initial Cloud Connection Splash
  if (!isCloudReady) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col items-center justify-center p-6 gap-4"
      >
        <CityLogo
          logoUrl={db.settings.cityLogoUrl}
          cityName={db.settings.cityName}
          size={68}
          fallbackVariant="mdt"
          roundedClass="rounded-2xl"
        />
        <div className="text-center space-y-1.5">
          <p className="text-base font-bold text-white">جاري الاتصال بقاعدة البيانات السحابية...</p>
          <p className="text-xs text-slate-400">مزامنة بيانات الهاتف ونظام MDT عبر Firebase Firestore</p>
        </div>
        <div className="w-48 h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div className="h-full w-1/2 bg-blue-500 rounded-full animate-pulse" />
        </div>
      </div>
    );
  }

  // ==================== SMARTPHONE MODE ====================
  if (deviceMode === 'phone') {
    const isAdminPhone = phoneSession?.kind === 'admin';
    const currentAvatarUrl = isAdminPhone
      ? db.settings.adminAvatarUrl ?? ''
      : currentPhoneCitizen?.avatarUrl ?? '';
    const currentWallpaperId: PhoneWallpaperId = isAdminPhone
      ? db.settings.adminWallpaperId ?? 'obsidian-blue'
      : phoneSession?.kind === 'citizen'
        ? currentPhoneCitizen?.wallpaperId ?? 'obsidian-blue'
        : lastWallpaperId;
    const installedApps: InstallableAppId[] = isAdminPhone
      ? ['mdt', 'taghreeda', 'tikbook']
      : Array.isArray(currentPhoneCitizen?.installedApps)
        ? currentPhoneCitizen.installedApps
        : currentPhoneCitizen?.mdtInstalled
          ? ['mdt']
          : [];
    const isMdtInstalledForPhone = isAdminPhone || installedApps.includes('mdt');
    const openReportsCount = isAdminPhone
      ? db.emergencyReports.filter((r) => r.status !== 'مغلق').length
      : db.emergencyReports.filter(
          (r) =>
            r.reporterCitizenId === currentPhoneCitizen?.id && r.status !== 'مغلق'
        ).length;

    return (
      <>
        <SmartphoneFrame
          cityName={db.settings.cityName}
          showHomeBar={Boolean(phoneSession)}
          onPressHome={() => {
            setInitialTikbookVideoId(null);
            setActivePhoneApp('home');
          }}
        >
          {!phoneSession ? (
            <SmartphoneLoginScreen
              cityName={db.settings.cityName}
              cityLogoUrl={db.settings.cityLogoUrl}
              wallpaperId={lastWallpaperId}
              onCitizenLogin={handlePhoneCitizenLogin}
              onAdminLogin={handlePhoneAdminLogin}
            />
          ) : activePhoneApp === 'home' ? (
            <PhoneHomeScreen
              cityName={db.settings.cityName}
              session={phoneSession}
              citizen={currentPhoneCitizen}
              adminAccount={phoneAdminAccount}
              avatarUrl={currentAvatarUrl}
              wallpaperId={currentWallpaperId}
              installedApps={installedApps}
              mdtInstalled={isMdtInstalledForPhone}
              openReportsCount={openReportsCount}
              onOpenApp={(app) => {
                if (app !== 'tikbook') setInitialTikbookVideoId(null);
                setActivePhoneApp(app);
              }}
              onOpenMdtTablet={handleOpenMdtTablet}
              onLogout={handlePhoneLogout}
            />
          ) : activePhoneApp === 'bank' ? (
            <PhoneBankApp
              currentCitizen={currentPhoneCitizen}
              isAdminSession={isAdminPhone}
              citizens={db.citizens}
              transactions={db.bankTransactions}
              onBack={() => setActivePhoneApp('home')}
              onTransfer={handlePhoneTransfer}
              onAdminAdjustBalance={handleAdminAdjustBalance}
              onAdminDisburseSalary={(amount, reason) =>
                handleAdminDisburseSalary('all', amount, reason)
              }
            />
          ) : activePhoneApp === 'messages' ? (
            <PhoneMessagesApp
              currentCitizen={currentPhoneCitizen}
              citizens={db.citizens}
              messages={db.messages}
              onBack={() => setActivePhoneApp('home')}
              onSendMessage={handleSendPhoneMessage}
              onDeleteMessage={handleDeletePhoneMessage}
              onOpenTikbookVideo={(videoId) => {
                setInitialTikbookVideoId(videoId);
                setActivePhoneApp('tikbook');
              }}
            />
          ) : activePhoneApp === 'reports' ? (
            <PhoneReportsApp
              currentCitizen={currentPhoneCitizen}
              isAdminSession={isAdminPhone}
              provinces={db.provinces}
              reports={db.emergencyReports}
              onBack={() => setActivePhoneApp('home')}
              onCreateReport={handleCreateEmergencyReport}
            />
          ) : activePhoneApp === 'store' ? (
            <PhoneStoreApp
              cityName={db.settings.cityName}
              installedApps={installedApps}
              isAdminSession={isAdminPhone}
              onBack={() => setActivePhoneApp('home')}
              onInstallApp={handleInstallPhoneApp}
              onOpenPhoneApp={(app) => setActivePhoneApp(app)}
              onOpenMdtTablet={handleOpenMdtTablet}
            />
          ) : activePhoneApp === 'settings' ? (
            <PhoneSettingsApp
              isAdminSession={isAdminPhone}
              citizen={currentPhoneCitizen}
              adminAccount={phoneAdminAccount}
              currentAvatarUrl={currentAvatarUrl}
              currentWallpaperId={currentWallpaperId}
              onBack={() => setActivePhoneApp('home')}
              onSaveAvatar={handleSavePhoneAvatar}
              onSaveWallpaper={handleSavePhoneWallpaper}
            />
          ) : activePhoneApp === 'taghreeda' ? (
            <PhoneTaghreedaApp
              isAdminSession={isAdminPhone}
              citizen={currentPhoneCitizen}
              adminAccount={phoneAdminAccount}
              profiles={db.taghreedaProfiles}
              tweets={db.tweets}
              likes={db.tweetLikes}
              follows={db.taghreedaFollows}
              onBack={() => setActivePhoneApp('home')}
              onSaveProfile={(payload, isNew) =>
                handleSaveSocialProfile('taghreeda', payload, isNew)
              }
              onCreateTweet={handleCreateTweet}
              onDeleteTweet={handleDeleteTweet}
              onToggleLike={handleToggleTweetLike}
              onToggleFollow={handleToggleTaghreedaFollow}
              onAdminToggleVerify={(profileId, verified) =>
                handleAdminVerifySocialProfile('taghreeda', profileId, verified)
              }
            />
          ) : activePhoneApp === 'tikbook' ? (
            <PhoneTikbookApp
              isAdminSession={isAdminPhone}
              citizen={currentPhoneCitizen}
              adminAccount={phoneAdminAccount}
              citizens={db.citizens}
              profiles={db.tikbookProfiles}
              videos={db.tikbookVideos}
              likes={db.tikbookLikes}
              follows={db.tikbookFollows}
              initialVideoId={initialTikbookVideoId}
              onBack={() => {
                setInitialTikbookVideoId(null);
                setActivePhoneApp('home');
              }}
              onSaveProfile={(payload, isNew) =>
                handleSaveSocialProfile('tikbook', payload, isNew)
              }
              onCreateVideo={handleCreateTikbookVideo}
              onDeleteVideo={handleDeleteTikbookVideo}
              onToggleLike={handleToggleTikbookLike}
              onToggleFollow={handleToggleTikbookFollow}
              onAdminToggleVerify={(profileId, verified) =>
                handleAdminVerifySocialProfile('tikbook', profileId, verified)
              }
              onShareToChat={handleShareTikbookToChat}
              onNotify={(type, text) => addToast(type, text)}
            />
          ) : (
            <PhoneCitizenIdApp
              cityName={db.settings.cityName}
              cityLogoUrl={db.settings.cityLogoUrl}
              citizen={currentPhoneCitizen}
              assets={db.assets}
              records={db.records}
              warrants={db.warrants}
              healthReports={db.healthReports}
              onBack={() => setActivePhoneApp('home')}
              onChangePassword={handleChangeCitizenPhonePassword}
              onSaveAvatar={handleSavePhoneAvatar}
              onNotify={(type, text) => addToast(type, text)}
            />
          )}
        </SmartphoneFrame>

        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  // ==================== LANDSCAPE TABLET MDT MODE ====================

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#060911] lg:p-4 xl:p-6 flex items-stretch justify-center">
        <div className="w-full max-w-[1440px] lg:rounded-[28px] lg:border-[6px] lg:border-slate-800 lg:shadow-[0_32px_90px_-15px_rgba(0,0,0,0.9)] overflow-hidden bg-[#0B0F19]">
          <LoginScreen
            cityName={db.settings.cityName}
            cityLogoUrl={db.settings.cityLogoUrl}
            onLogin={handleLogin}
            onBackToPhone={() => setDeviceMode('phone')}
          />
        </div>
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </div>
    );
  }

  const agencyAccent = {
    police: {
      label: 'وزارة الداخلية - الشرطة',
      navActive: 'bg-blue-600/15 text-blue-300 border-blue-500/40',
      badge: 'text-blue-400',
    },
    justice: {
      label: 'وزارة العدل - القضاء',
      navActive: 'bg-amber-600/15 text-amber-300 border-amber-500/40',
      badge: 'text-amber-400',
    },
    health: {
      label: 'وزارة الصحة (EMS)',
      navActive: 'bg-emerald-600/15 text-emerald-300 border-emerald-500/40',
      badge: 'text-emerald-400',
    },
    admin: {
      label: 'إدارة النظام العام',
      navActive: 'bg-violet-600/15 text-violet-300 border-violet-500/40',
      badge: 'text-violet-400',
    },
  }[currentUser.agency];

  const pendingReportsCount = db.emergencyReports.filter((r) => {
    if (r.status === 'مغلق') return false;
    if (isPolice) return r.agency === 'police';
    if (isHealth) return r.agency === 'health';
    if (isAdmin) return true;
    return false;
  }).length;

  const navItems: {
    id: MdtNavTab;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
    badge?: number;
  }[] = [
    {
      id: 'dashboard',
      label: 'لوحة العمليات',
      icon: <LayoutDashboard className="w-4 h-4" />,
      visible: true,
    },
    {
      id: 'reports',
      label: 'البلاغات الواردة 911',
      icon: <PhoneCall className="w-4 h-4" />,
      visible: isPolice || isHealth || isAdmin,
      badge: pendingReportsCount,
    },
    {
      id: 'citizens',
      label: 'سجل المواطنين',
      icon: <Users className="w-4 h-4" />,
      visible: true,
    },
    {
      id: 'records',
      label: 'المخالفات والأحكام',
      icon: <FileText className="w-4 h-4" />,
      visible: isPolice || isJustice || isAdmin,
    },
    {
      id: 'warrants',
      label: 'نظام المطلوبين',
      icon: <Siren className="w-4 h-4" />,
      visible: isPolice || isJustice || isAdmin,
    },
    {
      id: 'roster',
      label: 'قائمة العساكر',
      icon: <CityEmblem variant="police" size={18} />,
      visible: isPolice || isAdmin,
    },
    {
      id: 'health_roster',
      label: 'كادر وزارة الصحة',
      icon: <CityEmblem variant="health" size={18} />,
      visible: isHealth || isAdmin,
    },
    {
      id: 'health_reports',
      label: 'التقارير الصحية',
      icon: <HeartPulse className="w-4 h-4" />,
      visible: isHealth || isAdmin,
    },
    {
      id: 'admin',
      label: 'لوحة تحكم المسؤول',
      icon: <Settings2 className="w-4 h-4" />,
      visible: isAdmin,
    },
  ];

  return (
    <div className="min-h-screen bg-[#060911] lg:p-4 xl:p-6 flex flex-col items-center">
      <div className="w-full max-w-[1440px] flex-1 min-h-screen lg:min-h-[calc(100vh-3rem)] max-w-full overflow-x-hidden bg-[#0B0F19] text-slate-100 flex flex-col lg:rounded-[26px] lg:border-[5px] lg:border-slate-800 lg:ring-1 lg:ring-slate-700/70 lg:shadow-[0_32px_90px_-15px_rgba(0,0,0,0.9)] lg:overflow-hidden">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 h-14 md:h-16 px-3 sm:px-6 bg-[#111827]/95 backdrop-blur border-b border-slate-800 flex items-center justify-between gap-2 sm:gap-4">
          {/* Zone 1: Hamburger + Brand & City Name */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[44px] min-w-[44px] -mr-1.5 flex items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 shrink-0"
              aria-label="فتح القائمة الجانبية"
            >
              <Menu className="w-5 h-5" />
            </button>

            <CityLogo
              logoUrl={db.settings.cityLogoUrl}
              cityName={db.settings.cityName}
              size={32}
              fallbackVariant={currentUser.agency}
              roundedClass="rounded-lg"
            />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-white leading-tight truncate max-w-[120px] sm:max-w-[190px] md:max-w-none">
                {db.settings.cityName}
              </p>
              <p
                className={`hidden sm:block text-[11px] font-semibold ${agencyAccent.badge} truncate`}
              >
                {agencyAccent.label}
              </p>
            </div>
          </div>

          {/* Zone 2: Unified Global Search Bar (Desktop & Tablet) */}
          <div ref={searchBoxRef} className="hidden md:block relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={globalSearch}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="بحث فوري عن مواطن (الاسم الأول، الثاني، أو الرقم الوطني 6 أرقام)..."
              className="w-full pr-10 pl-4 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />

            {searchOpen && globalSearch.trim().length > 0 && (
              <div className="absolute right-0 left-0 mt-1.5 rounded-xl bg-[#111827] border border-slate-700 shadow-2xl overflow-hidden z-40">
                {searchResults.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">
                    لا توجد نتائج مطابقة لـ "{globalSearch}"
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800 max-h-80 overflow-y-auto">
                    {searchResults.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setSelectedCitizenId(c.id);
                          setSearchOpen(false);
                        }}
                        className="w-full px-4 py-3 text-right hover:bg-slate-800/60 transition-colors flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-white">{getCitizenFullName(c)}</p>
                          <p className="text-xs text-slate-400">
                            الرقم الوطني:{' '}
                            <span className="font-mono-tabular text-blue-300">{c.nationalId}</span>
                            {' · '}
                            {c.province}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded border text-xs font-semibold ${getCitizenStatusStyle(
                            c.generalStatus
                          )}`}
                        >
                          {c.generalStatus}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Zone 3: Back to Phone + Cloud + Command Login + Logout */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDeviceMode('phone');
                setActivePhoneApp('home');
              }}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[40px] sm:min-h-0 py-1.5 sm:py-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-700 text-xs font-semibold text-white transition-colors whitespace-nowrap"
              title="العودة للهاتف"
            >
              <Smartphone className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span className="hidden sm:inline">العودة للهاتف</span>
            </button>

            <div
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[11px] font-semibold shrink-0"
              title="متزامن لحظياً مع Firebase Firestore"
            >
              <Cloud className="w-3.5 h-3.5 shrink-0" />
              <span>متصل سحابياً</span>
            </div>

            {isPolice && (
              <>
                {!commandMode ? (
                  <button
                    type="button"
                    onClick={() => setShowCommandPinModal(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[40px] sm:min-h-0 py-1.5 sm:py-2 rounded-lg border border-blue-500/40 bg-blue-600/15 hover:bg-blue-600/25 text-xs font-semibold text-blue-300 transition-colors whitespace-nowrap"
                  >
                    <KeyRound className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden md:inline">تسجيل دخول القيادة</span>
                    <span className="md:hidden">القيادة</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setCommandMode(false);
                      addToast('info', 'تم الخروج من وضع القيادة والعودة للوضع الميداني.');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[40px] sm:min-h-0 py-1.5 sm:py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden md:inline">وضع القيادة نشط (خروج)</span>
                    <span className="md:hidden">خروج القيادة</span>
                  </button>
                )}
              </>
            )}

            {isHealth && (
              <>
                {!healthCommandMode ? (
                  <button
                    type="button"
                    onClick={() => setShowHealthCommandPinModal(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[40px] sm:min-h-0 py-1.5 sm:py-2 rounded-lg border border-emerald-500/40 bg-emerald-600/15 hover:bg-emerald-600/25 text-xs font-semibold text-emerald-300 transition-colors whitespace-nowrap"
                  >
                    <KeyRound className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden md:inline">قيادة الصحة</span>
                    <span className="md:hidden">القيادة</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setHealthCommandMode(false);
                      addToast('info', 'تم الخروج من وضع قيادة وزارة الصحة.');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[40px] sm:min-h-0 py-1.5 sm:py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden md:inline">قيادة الصحة نشط (خروج)</span>
                    <span className="md:hidden">خروج القيادة</span>
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[40px] sm:min-h-0 py-1.5 sm:py-2 rounded-lg border border-slate-700 bg-[#0B0F19] hover:bg-slate-800 text-xs font-semibold text-slate-300 transition-colors whitespace-nowrap"
              title="تسجيل الخروج من MDT"
              aria-label="تسجيل الخروج"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </header>

        {/* Main Layout */}
        <div className="flex-1 flex relative min-w-0">
          {mobileMenuOpen && (
            <div
              className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
          )}

          {/* Sidebar / Mobile Slide-over Drawer */}
          <aside
            className={`fixed inset-y-0 right-0 z-50 w-72 max-w-[85vw] bg-[#111827] border-l border-slate-800 p-4 flex flex-col justify-between shadow-2xl transform transition-transform duration-200 ease-out lg:static lg:translate-x-0 lg:w-64 lg:z-auto lg:shadow-none lg:shrink-0 ${
              mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
            }`}
          >
            <div className="space-y-5 overflow-y-auto">
              <div className="lg:hidden flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CityLogo
                    logoUrl={db.settings.cityLogoUrl}
                    cityName={db.settings.cityName}
                    size={30}
                    fallbackVariant={currentUser.agency}
                    roundedClass="rounded-lg"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{db.settings.cityName}</p>
                    <p className={`text-[11px] font-semibold ${agencyAccent.badge} truncate`}>
                      {agencyAccent.label}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 shrink-0"
                  aria-label="إغلاق القائمة"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#0B0F19] border border-slate-800 space-y-1">
                <p className="text-xs text-slate-400">المستخدم الحالي</p>
                <p className="text-sm font-bold text-white truncate">{currentUser.fullName}</p>
                <p className={`text-xs font-medium ${agencyAccent.badge} truncate`}>
                  {currentRankName}
                </p>
              </div>

              <nav className="space-y-1.5">
                {navItems
                  .filter((item) => item.visible)
                  .map((item) => {
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3.5 min-h-[44px] lg:min-h-0 py-2.5 rounded-lg text-xs sm:text-sm lg:text-xs font-semibold border transition-colors whitespace-nowrap ${
                          isActive
                            ? agencyAccent.navActive
                            : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          {item.icon}
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge !== undefined && item.badge > 0 && (
                          <span className="px-1.5 py-0.5 rounded-md bg-red-600 text-[10px] font-mono-tabular font-bold text-white">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
              </nav>
            </div>

            <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-500 space-y-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDeviceMode('phone');
                  setActivePhoneApp('home');
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                <Smartphone className="w-3.5 h-3.5 text-blue-400" />
                <span>العودة للهاتف</span>
              </button>
              <p className="inline-flex items-center gap-1.5 text-emerald-400/90">
                <Cloud className="w-3.5 h-3.5 shrink-0" />
                <span>مزامنة لحظية سحابية (Firestore)</span>
              </p>
            </div>
          </aside>

          {/* Main Viewport */}
          <main className="flex-1 min-w-0 px-3 py-4 sm:p-6 lg:p-7 overflow-y-auto">
            <div className="max-w-7xl mx-auto">
              {/* Mobile Quick Search Bar */}
              <div ref={mobileSearchBoxRef} className="md:hidden relative mb-4">
                <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={globalSearch}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setGlobalSearch(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="بحث سريع عن مواطن بالاسم أو الرقم الوطني..."
                  className="w-full min-h-[44px] pr-10 pl-10 py-2.5 rounded-xl bg-[#111827] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                />
                {globalSearch.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setGlobalSearch('');
                      setSearchOpen(false);
                    }}
                    className="absolute left-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-white"
                    aria-label="مسح البحث"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}

                {searchOpen && globalSearch.trim().length > 0 && (
                  <div className="absolute right-0 left-0 mt-1.5 rounded-xl bg-[#111827] border border-slate-700 shadow-2xl overflow-hidden z-40">
                    {searchResults.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400">
                        لا توجد نتائج مطابقة لـ "{globalSearch}"
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-800 max-h-72 overflow-y-auto">
                        {searchResults.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setSelectedCitizenId(c.id);
                              setSearchOpen(false);
                            }}
                            className="w-full px-3.5 py-3 min-h-[52px] text-right hover:bg-slate-800/60 active:bg-slate-800 transition-colors flex items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-white truncate">
                                {getCitizenFullName(c)}
                              </p>
                              <p className="text-xs text-slate-400">
                                <span className="font-mono-tabular text-blue-300">
                                  #{c.nationalId}
                                </span>
                                {' · '}
                                {c.province}
                              </p>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded border text-xs font-semibold shrink-0 ${getCitizenStatusStyle(
                                c.generalStatus
                              )}`}
                            >
                              {c.generalStatus}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {activeTab === 'dashboard' && (
                <DashboardView
                  cityName={db.settings.cityName}
                  currentAgency={currentUser.agency}
                  citizens={db.citizens}
                  warrants={db.warrants}
                  records={db.records}
                  roster={db.policeRoster}
                  healthRoster={db.healthRoster}
                  emergencyReports={db.emergencyReports}
                  healthReports={db.healthReports}
                  canManageWarrants={canManageWarrants}
                  onOpenCitizen={(id) => setSelectedCitizenId(id)}
                  onUpdateWarrantStatus={handleUpdateWarrantStatus}
                  onNavigate={(tab) => setActiveTab(tab)}
                />
              )}

              {activeTab === 'reports' && (isPolice || isHealth || isAdmin) && (
                <IncomingReportsView
                  currentAgency={currentUser.agency}
                  reports={db.emergencyReports}
                  citizens={db.citizens}
                  onOpenCitizen={(id) => setSelectedCitizenId(id)}
                  onUpdateReportStatus={handleUpdateEmergencyReportStatus}
                />
              )}

              {activeTab === 'citizens' && (
                <CitizensView
                  citizens={db.citizens}
                  provinces={db.provinces}
                  jobs={db.jobs}
                  isAdmin={isAdmin}
                  canManageCitizens={canManageCitizens}
                  onOpenCitizen={(id) => setSelectedCitizenId(id)}
                  onCopyCitizenCredentials={handleCopyCitizenCredentials}
                  onCreateCitizen={handleCreateCitizen}
                  onUpdateCitizen={handleUpdateCitizen}
                  onDeleteCitizen={handleDeleteCitizen}
                />
              )}

              {activeTab === 'records' && (isPolice || isJustice || isAdmin) && (
                <RecordsView
                  cityName={db.settings.cityName}
                  records={db.records}
                  citizens={db.citizens}
                  currentAgency={currentUser.agency}
                  canIssueCitations={canIssueCitations}
                  canManageVerdicts={canManageVerdicts}
                  canDeleteRecords={canDeleteRecords}
                  onOpenCitizen={(id) => setSelectedCitizenId(id)}
                  onAddRecord={handleAddRecord}
                  onUpdateRecordStatus={handleUpdateRecordStatus}
                  onDeleteRecord={handleDeleteRecord}
                />
              )}

              {activeTab === 'warrants' && (isPolice || isJustice || isAdmin) && (
                <WarrantsView
                  cityName={db.settings.cityName}
                  warrants={db.warrants}
                  citizens={db.citizens}
                  currentAgency={currentUser.agency}
                  canIssuePoliceWarrant={canIssuePoliceWarrant}
                  canManageWarrants={canManageWarrants}
                  onOpenCitizen={(id) => setSelectedCitizenId(id)}
                  onAddWarrant={handleAddWarrant}
                  onUpdateWarrantStatus={handleUpdateWarrantStatus}
                />
              )}

              {activeTab === 'roster' && (isPolice || isAdmin) && (
                <PoliceRosterView
                  roster={db.policeRoster}
                  citizens={db.citizens}
                  policeRanks={db.policeRanks}
                  departments={db.departments}
                  googleSheetsCsvUrl={db.settings.googleSheetsCsvUrl}
                  canManageRoster={canManageRoster}
                  isPoliceUser={isPolice}
                  onOpenCommandModal={() => setShowCommandPinModal(true)}
                  onOpenCitizen={(id) => setSelectedCitizenId(id)}
                  onHireOfficer={handleHireOfficer}
                  onUpdateOfficer={handleUpdateOfficer}
                  onPromoteDemote={handlePromoteDemote}
                  onFireOfficer={handleFireOfficer}
                  onAddDepartment={handleAddDepartment}
                  onUpdateDepartment={handleUpdateDepartment}
                  onDeleteDepartment={handleDeleteDepartment}
                  onExportCsv={handleExportCsv}
                  onImportCsvText={handleImportCsvText}
                  onSyncGoogleSheetsUrl={handleSyncGoogleSheetsUrl}
                />
              )}

              {activeTab === 'health_roster' && (isHealth || isAdmin) && (
                <HealthRosterView
                  roster={db.healthRoster}
                  citizens={db.citizens}
                  healthRanks={db.healthRanks}
                  healthDepartments={db.healthDepartments}
                  canManageRoster={canManageHealthRoster}
                  isHealthUser={isHealth}
                  onOpenHealthCommandModal={() => setShowHealthCommandPinModal(true)}
                  onOpenCitizen={(id) => setSelectedCitizenId(id)}
                  onHireHealthOfficer={handleHireHealthOfficer}
                  onUpdateHealthOfficer={handleUpdateHealthOfficer}
                  onPromoteDemoteHealth={handlePromoteDemoteHealth}
                  onFireHealthOfficer={handleFireHealthOfficer}
                  onAddHealthDepartment={handleAddHealthDepartment}
                  onUpdateHealthDepartment={handleUpdateHealthDepartment}
                  onDeleteHealthDepartment={handleDeleteHealthDepartment}
                  onExportHealthCsv={handleExportHealthCsv}
                  onImportHealthCsvText={handleImportHealthCsvText}
                />
              )}

              {activeTab === 'health_reports' && (isHealth || isAdmin) && (
                <HealthReportsView
                  healthReports={db.healthReports}
                  citizens={db.citizens}
                  canDeleteReports={isAdmin || healthCommandMode}
                  onOpenCitizen={(id) => setSelectedCitizenId(id)}
                  onCreateHealthReport={handleCreateHealthReport}
                  onDeleteHealthReport={handleDeleteHealthReport}
                />
              )}

              {activeTab === 'admin' && isAdmin && (
                <AdminPanelView
                  settings={db.settings}
                  provinces={db.provinces}
                  jobs={db.jobs}
                  policeRanks={db.policeRanks}
                  healthRanks={db.healthRanks}
                  judgeRanks={db.judgeRanks}
                  departments={db.departments}
                  accounts={db.accounts}
                  citizens={db.citizens}
                  logs={db.logs}
                  onUpdateSettings={handleUpdateSettings}
                  onChangeAdminPassword={handleChangeAdminPassword}
                  onExportJsonBackup={handleExportJsonBackup}
                  onImportJsonBackup={handleImportJsonBackup}
                  onResetDemoData={handleResetDemoData}
                  onAddPoliceRank={handleAddPoliceRank}
                  onUpdatePoliceRank={handleUpdatePoliceRank}
                  onMovePoliceRank={handleMovePoliceRank}
                  onDeletePoliceRank={handleDeletePoliceRank}
                  onAddHealthRank={handleAddHealthRank}
                  onUpdateHealthRank={handleUpdateHealthRank}
                  onMoveHealthRank={handleMoveHealthRank}
                  onDeleteHealthRank={handleDeleteHealthRank}
                  onAddJudgeRank={handleAddJudgeRank}
                  onUpdateJudgeRank={handleUpdateJudgeRank}
                  onDeleteJudgeRank={handleDeleteJudgeRank}
                  onCreateAccount={handleCreateAccount}
                  onUpdateAccount={handleUpdateAccount}
                  onDeleteAccount={handleDeleteAccount}
                  onAddDepartment={handleAddDepartment}
                  onUpdateDepartment={handleUpdateDepartment}
                  onDeleteDepartment={handleDeleteDepartment}
                  onCreateCitizen={handleCreateCitizen}
                  onUpdateCitizen={handleUpdateCitizen}
                  onOpenCitizen={(id) => setSelectedCitizenId(id)}
                  onAddProvince={handleAddProvince}
                  onUpdateProvince={handleUpdateProvince}
                  onDeleteProvince={handleDeleteProvince}
                  onAddJob={handleAddJob}
                  onUpdateJob={handleUpdateJob}
                  onDeleteJob={handleDeleteJob}
                  onAdminAdjustBalance={handleAdminAdjustBalance}
                  onAdminDisburseSalary={handleAdminDisburseSalary}
                  onResetCitizenPhonePassword={handleResetCitizenPhonePassword}
                  taghreedaProfiles={db.taghreedaProfiles}
                  tikbookProfiles={db.tikbookProfiles}
                  onAdminVerifySocialProfile={handleAdminVerifySocialProfile}
                />
              )}
            </div>
          </main>
        </div>

        {/* Citizen Profile Modal */}
        {selectedCitizen && (
          <CitizenProfileModal
            key={selectedCitizen.id}
            citizen={selectedCitizen}
            cityName={db.settings.cityName}
            cityLogoUrl={db.settings.cityLogoUrl}
            provinces={db.provinces}
            jobs={db.jobs}
            records={db.records}
            warrants={db.warrants}
            assets={db.assets}
            healthReports={db.healthReports}
            currentAgency={currentUser.agency}
            canManageCitizens={canManageCitizens}
            canManageAssets={canManageAssets}
            canIssueCitations={canIssueCitations}
            canManageVerdicts={canManageVerdicts}
            canManageWarrants={canManageWarrants}
            canIssuePoliceWarrant={canIssuePoliceWarrant}
            canDeleteRecords={canDeleteRecords}
            canManageHealthReports={canManageHealthReports}
            onClose={() => setSelectedCitizenId(null)}
            onUpdateCitizen={handleUpdateCitizen}
            onAddRecord={handleAddRecord}
            onUpdateRecordStatus={handleUpdateRecordStatus}
            onDeleteRecord={handleDeleteRecord}
            onAddWarrant={handleAddWarrant}
            onUpdateWarrantStatus={handleUpdateWarrantStatus}
            onAddAsset={handleAddAsset}
            onUpdateAsset={handleUpdateAsset}
            onDeleteAsset={handleDeleteAsset}
            onAddHealthReport={handleCreateHealthReport}
            onDeleteHealthReport={handleDeleteHealthReport}
            onSaveCitizenAvatar={(citId, avatarUrl) => {
              runCloudOp(
                fsUpdateCitizen(citId, { avatarUrl: avatarUrl.trim() }),
                'تعذر تحديث صورة المواطن في السحابة.'
              );
              addToast('success', 'تم تحديث صورة المواطن الشخصية.');
            }}
            onNotify={(type, text) => addToast(type, text)}
          />
        )}

        {/* Police Command PIN Modal */}
        <CommandPinModal
          open={showCommandPinModal}
          onClose={() => setShowCommandPinModal(false)}
          onVerify={handleVerifyCommandPin}
        />

        {/* Health Command PIN Modal */}
        <CommandPinModal
          open={showHealthCommandPinModal}
          onClose={() => setShowHealthCommandPinModal(false)}
          onVerify={handleVerifyHealthCommandPin}
          title="تسجيل دخول قيادة وزارة الصحة"
          description="أدخل الرمز الموحد لقيادة وزارة الصحة المعتمد من مسؤول النظام لفتح صلاحيات التوظيف والترقية والفصل وإدارة الأقسام الطبية."
          submitLabel="فتح قيادة الصحة"
          accentColor="emerald"
        />
      </div>

      {/* Toast Stack */}
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </div>
  );
}
