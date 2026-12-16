import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  FileText,
  Siren,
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
  Gift,
  Megaphone,
} from 'lucide-react';
import {
  AgencyType,
  AssetType,
  BankTransaction,
  ChatGroup,
  ChatGroupMessage,
  ChatMessage,
  Citizen,
  CitizenAsset,
  CitizenNote,
  CitizenPresence,
  CitizenStatus,
  CityBill,
  CityBillCategory,
  CriminalRecord,
  CryptoAsset,
  CryptoHolding,
  CryptoMarketSettings,
  CryptoNewsImpact,
  CryptoNewsItem,
  CryptoTransaction,
  DarkWebCategory,
  DarkWebComment,
  DarkWebIdentityMode,
  DarkWebPost,
  DarkWebReaction,
  DEFAULT_JOB_TITLE,
  DEFAULT_PROVINCES,
  EmergencyReport,
  EmergencyReportAgency,
  EmergencyReportStatus,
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
  HealthReport,
  InstallableAppId,
  JobApplication,
  JobApplicationStatus,
  JobCardColor,
  JobCardIcon,
  JobDefinition,
  JobEntityType,
  JudgePermissions,
  MapPin,
  MarketBidEntry,
  MarketCategory,
  MarketListing,
  MarketSaleType,
  MAX_PROVINCES,
  MDTDatabase,
  MinistryAnnouncement,
  OfficerDutyStatus,
  OfficerSpecialty,
  OperationLog,
  PhoneAppId,
  PhoneLanguage,
  PhoneNotificationItem,
  PhoneSession,
  PhoneThemeMode,
  PhoneTimeFormat,
  PhoneWallpaperId,
  PoliceOfficer,
  Province,
  RecordStatus,
  RecordType,
  RideRequest,
  RideStatus,
  SocialComment,
  SocialProfile,
  SystemSettings,
  TaxiDriverApplication,
  TaxiDriverStatus,
  TikbookLiveBackdropId,
  TikbookLiveBan,
  TikbookLiveCharacterId,
  TikbookLiveGiftId,
  TikbookLiveGiftRecord,
  TikbookLiveMessage,
  TikbookLiveSpeechLog,
  TikbookLiveStream,
  TikbookLiveViewer,
  TikbookVideo,
  ToastMessage,
  TurfZone,
  Tweet,
  UserAccount,
  Warrant,
  WarrantAgency,
  WarrantSeverity,
  WarrantStatus,
} from './types/mdt';
import { isFirestoreOfflineError, isFirestoreQuotaError, waitForInitialConnection } from './firebase';
import {
  EXCLUSIVE_ADMIN_PASSWORD,
  EXCLUSIVE_ADMIN_USERNAME,
  INITIAL_SEED_DATA,
} from './data/seedData';
import {
  computeCitizenGeneralStatus,
  exportHealthRosterToCSV,
  exportRosterToCSV,
  formatCurrency,
  generateCitizenPassword,
  generateId,
  generateUniqueNationalId,
  getCitizenFullName,
  getConversationId,
  isCitizenCurrentlyJailed,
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
  fsAdminAdjustEntityAccount,
  fsAdminBatchSalary,
  fsAppendLog,
  fsBankTransfer,
  fsChangeAdminPassword,
  fsCitizenEntityAccountTransfer,
  fsCreateChatGroup,
  fsCreateCitizen,
  fsCreateDarkWebComment,
  fsCreateDarkWebPost,
  fsCreateEmergencyReport,
  fsCreateGangAnnouncement,
  fsCreateGangMessage,
  fsCreateHealthReport,
  fsCreateJob,
  fsCreateMinistryAnnouncement,
  fsCreateRecordWithStatus,
  fsCreateSocialComment,
  fsCreateTikbookVideo,
  fsCreateTikbookVideoWithChunks,
  fsCreateTweet,
  fsCreateWarrantWithStatus,
  fsDeleteAccount,
  fsDeleteAsset,
  fsDeleteChatMessage,
  fsDeleteCitizenCascade,
  fsDeleteDarkWebComment,
  fsDeleteDarkWebPost,
  fsDeleteDepartment,
  fsDeleteEntityAccount,
  fsDeleteGangAnnouncement,
  fsDeleteGangCascade,
  fsDeleteGangMember,
  fsDeleteGangMessage,
  fsDeleteGangSupervisor,
  fsDeleteGroupMessage,
  fsDeleteGangRank,
  fsDeleteHealthDepartment,
  fsDeleteHealthRank,
  fsDeleteHealthReport,
  fsDeleteJobSafely,
  fsDeleteJudgeRank,
  fsDeleteMapPin,
  fsDeleteMinistryAnnouncement,
  fsDeletePoliceRank,
  fsDeleteProvince,
  fsDeleteRecord,
  fsDeleteSocialComment,
  fsDeleteTikbookVideo,
  fsDeleteTurfZone,
  fsDeleteTweet,
  fsFireHealthOfficer,
  fsFireOfficer,
  fsHireHealthOfficer,
  fsHireOfficer,
  fsImportCsvBatch,
  fsImportHealthCsvBatch,
  fsLeaveChatGroup,
  fsMarkDirectMessagesRead,
  fsRemoveLiveViewer,
  fsReorderHealthRanks,
  fsReorderPoliceRanks,
  fsReplaceEntireDatabase,
  fsSaveAccount,
  fsSaveDepartment,
  fsSaveEntityAccount,
  fsSaveGang,
  fsSaveGangMember,
  fsSaveGangRank,
  fsSaveGangSupervisor,
  fsSaveHealthDepartment,
  fsSaveHealthRank,
  fsSaveJudgeRank,
  fsSaveMapPin,
  fsSavePoliceRank,
  fsSaveSocialProfile,
  fsSaveTurfZone,
  fsSendGangBroadcast,
  fsSendGroupMessage,
  fsSendMessage,
  fsSetSocialVerified,
  fsToggleDarkWebReaction,
  fsToggleSocialFollow,
  fsToggleSocialLike,
  fsUpdateAsset,
  fsUpdateCitizen,
  fsUpdateEmergencyReportStatus,
  fsUpdateGangMemberRank,
  fsUpdateHealthOfficer,
  fsUpdateJobWithCitizenSync,
  fsUpdateOfficer,
  fsUpdateProvince,
  fsUpdateRecordStatus,
  fsUpdateSettings,
  fsUpdateWarrantStatus,
  fsEditChatMessage,
  fsToggleChatReaction,
  fsEditGroupMessage,
  fsToggleGroupReaction,
  fsUpdateChatPresence,
  fsStartTikbookLiveStream,
  fsEndTikbookLiveStream,
  fsSendTikbookPkInvite,
  fsCancelTikbookPkInvite,
  fsRespondTikbookPkInvite,
  fsSetTikbookPkMultiplier,
  fsEndTikbookPkBattle,
  fsClearTikbookPkBattle,
  fsSendTikbookLiveSpeech,
  fsSendTikbookLiveChatMessage,
  fsIncrementTikbookLiveLikes,
  fsSendTikbookLiveGift,
  fsSetTikbookLiveBan,
  fsUpsertLiveViewer,
  fsMigrateTikbookLiveViewers,
  fsSaveCitizenNote,
  fsDeleteCitizenNote,
  fsExecuteCryptoBuyTrade,
  fsExecuteCryptoSellTrade,
  fsSaveCryptoAssets,
  fsUpdateCryptoMarketSettings,
  fsCreateCryptoNews,
  fsDeleteCryptoNews,
  fsCreateMarketListing,
  fsExecuteFixedMarketBuy,
  fsPlaceMarketBid,
  fsSettleAuctionListing,
  fsDeleteMarketListing,
  fsCreateCityBill,
  fsPayCityBill,
  fsPayCitationRecord,
  fsDeleteCityBill,
  fsCreateJobApplication,
  fsUpdateJobApplicationStatus,
  fsDeleteJobApplication,
  fsCreateRideRequest,
  fsUpdateRideStatus,
  fsNegotiateRideOffer,
  fsSendRideChatMessage,
  fsExpireRideRequest,
  fsCompleteRideWithPayment,
  fsSubmitTaxiDriverApplication,
  fsUpdateTaxiDriverApplicationStatus,
  fsDeleteTaxiDriverApplication,
  fsRemoveLiveViewerStrict,
  fetchCitizenByIdFresh,
  fetchDomainBundle,
  fetchLiveViewersOnce,
  fetchWhatsAppConversationMessages,
  fetchWhatsAppGroupMessagesOnce,
  ProvinceDoc,
  subscribeToActiveTikbookLiveStream,
  subscribeToGlobalSettings,
  subscribeToTaxiRidesLive,
  subscribeToWhatsAppLive,
  SyncDomainId,
} from './services/mdtFirestore';
import {
  enqueuePendingCleanup,
  filterActiveTikbookStreams,
  flushPendingCleanupQueue,
  markLiveStreamTombstoned,
  normalizeTikbookStreamWithTtl,
} from './services/liveSyncOptimizer';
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
import { MinistryAnnouncementsView } from './components/MinistryAnnouncementsView';
import { LiveSupportLedgerView } from './components/LiveSupportLedgerView';
import { CitizenProfileModal } from './components/CitizenProfileModal';
import { CommandPinModal } from './components/CommandPinModal';
import { ToastContainer } from './components/ToastContainer';
import { SmartphoneFrame } from './components/phone/SmartphoneFrame';
import { SmartphoneLoginScreen } from './components/phone/SmartphoneLoginScreen';
import { PhoneLockScreen } from './components/phone/PhoneLockScreen';
import { PhoneSetupWizard } from './components/phone/PhoneSetupWizard';
import { PhoneHackedScreen } from './components/phone/PhoneHackedScreen';
import { PhoneJailedScreen } from './components/phone/PhoneJailedScreen';
import { PhoneHomeScreen } from './components/phone/PhoneHomeScreen';
import { PhoneBankApp } from './components/phone/PhoneBankApp';
import { PhoneMessagesApp } from './components/phone/PhoneMessagesApp';
import { PhoneReportsApp } from './components/phone/PhoneReportsApp';
import { PhoneStoreApp } from './components/phone/PhoneStoreApp';
import { PhoneCitizenIdApp } from './components/phone/PhoneCitizenIdApp';
import { PhoneSettingsApp } from './components/phone/PhoneSettingsApp';
import { PhoneTaghreedaApp } from './components/phone/PhoneTaghreedaApp';
import { PhoneTikbookApp } from './components/phone/PhoneTikbookApp';
import { TIKBOOK_LIVE_GIFTS } from './components/phone/TikbookLiveStage';
import { PhoneGangTabletApp } from './components/phone/PhoneGangTabletApp';
import { PhoneAdminApp } from './components/phone/PhoneAdminApp';
import { PhoneMapsApp } from './components/phone/PhoneMapsApp';
import { PhoneInvestmentsApp } from './components/phone/PhoneInvestmentsApp';
import { PhoneMarketApp } from './components/phone/PhoneMarketApp';
import { PhoneBillsApp } from './components/phone/PhoneBillsApp';
import { PhoneJobsCenterApp } from './components/phone/PhoneJobsCenterApp';
import { PhoneRidesApp } from './components/phone/PhoneRidesApp';
import { PhoneTaxiDriverApp } from './components/phone/PhoneTaxiDriverApp';
import { PhoneNotesApp } from './components/phone/PhoneNotesApp';
import { PhoneDarkChatApp } from './components/phone/PhoneDarkChatApp';
import { HackerTerminalLoginScreen } from './components/cyber/HackerTerminalLoginScreen';
import { HackerPcTerminalApp } from './components/cyber/HackerPcTerminalApp';
import { CyberTerminalSession } from './types/cyber';
import { resetCyberAttackPreserveLocations } from './services/cyberWarfareService';
import { getCitizenStatusStyle } from './utils/statusStyles';
import {
  getSavedPhoneTimeFormat,
  getWallpaperOption,
  PHONE_WALLPAPERS,
  savePhoneTimeFormat,
} from './utils/phoneThemes';
import {
  getNotificationPermission,
  isBrowserNotificationsSupported,
  playNotificationChime,
  requestNotificationPermission,
  setBrowserPushEnabled,
  showBrowserNotification,
  unlockAudioContext,
  type BrowserNotificationPermissionState,
} from './utils/notificationSound';

const SESSION_USER_KEY = 'mdt_active_user_id';
const PHONE_SESSION_KEY = 'mdt_phone_session_v2';
const LAST_WALLPAPER_KEY = 'mdt_last_wallpaper_id';
const CLOUD_CACHE_KEY = 'mdt_cloud_cache_v1';

function loadCachedCloudState(): {
  database: MDTDatabase;
  provinceDocs: ProvinceDoc[];
} {
  try {
    const raw = localStorage.getItem(CLOUD_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        database?: Partial<MDTDatabase>;
        provinceDocs?: ProvinceDoc[];
      };
      if (parsed?.database && typeof parsed.database === 'object') {
        const cachedLiveStreams = Array.isArray(parsed.database.tikbookLiveStreams)
          ? parsed.database.tikbookLiveStreams.map(normalizeTikbookStreamWithTtl)
          : [];
        return {
          database: {
            ...INITIAL_SEED_DATA,
            ...parsed.database,
            tikbookLiveStreams: cachedLiveStreams,
            settings: {
              ...INITIAL_SEED_DATA.settings,
              ...(parsed.database.settings ?? {}),
            },
            cryptoSettings: {
              ...INITIAL_SEED_DATA.cryptoSettings,
              ...(parsed.database.cryptoSettings ?? {}),
            },
          },
          provinceDocs: Array.isArray(parsed.provinceDocs) ? parsed.provinceDocs : [],
        };
      }
    }
  } catch {
    // ignore corrupted cache
  }
  return { database: INITIAL_SEED_DATA, provinceDocs: [] };
}

function mergeDocsById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  if (incoming.length === 0) return existing;
  const map = new Map<string, T>();
  for (const item of incoming) {
    map.set(item.id, item);
  }
  for (const item of existing) {
    if (!map.has(item.id)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

function saveCachedCloudState(database: MDTDatabase, provinceDocs: ProvinceDoc[]): void {
  try {
    const compactVideos = database.tikbookVideos.slice(0, 30).map((v) =>
      v.videoUrl && v.videoUrl.length > 16000 ? { ...v, videoUrl: '' } : v
    );
    const compactSettings =
      database.settings.cityMapUrl && database.settings.cityMapUrl.length > 60000
        ? { ...database.settings, cityMapUrl: '' }
        : database.settings;
    const payload = {
      database: {
        ...database,
        settings: compactSettings,
        tikbookVideos: compactVideos,
      },
      provinceDocs,
    };
    localStorage.setItem(CLOUD_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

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
  const initialCached = useMemo(() => loadCachedCloudState(), []);
  const [db, setDb] = useState<MDTDatabase>(initialCached.database);
  const [provinceDocs, setProvinceDocs] = useState<ProvinceDoc[]>(initialCached.provinceDocs);
  const dbRef = useRef<MDTDatabase>(initialCached.database);
  const provinceDocsRef = useRef<ProvinceDoc[]>(initialCached.provinceDocs);
  dbRef.current = db;
  provinceDocsRef.current = provinceDocs;
  const [isCloudReady, setIsCloudReady] = useState(false);
  const [authCoreReady, setAuthCoreReady] = useState(
    () =>
      initialCached.database.accounts.length > 0 ||
      initialCached.database.citizens.length > 0
  );
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const quotaNotifiedRef = useRef(false);

  const mutateDb = (
    updater: (prev: MDTDatabase) => MDTDatabase,
    nextProvinces?: ProvinceDoc[]
  ) => {
    const targetProvinces = nextProvinces ?? provinceDocsRef.current;
    if (nextProvinces) {
      provinceDocsRef.current = nextProvinces;
      setProvinceDocs(nextProvinces);
    }
    setDb((prev) => {
      const next = updater(prev);
      dbRef.current = next;
      saveCachedCloudState(next, targetProvinces);
      return next;
    });
  };

  // Smartphone vs Landscape Tablet MDT vs Hacker PC Terminal Mode
  const [deviceMode, setDeviceMode] = useState<'phone' | 'tablet' | 'hacker_pc'>('phone');
  const [hackerReturnMode, setHackerReturnMode] = useState<'phone' | 'tablet'>('phone');
  const [cyberSession, setCyberSession] = useState<CyberTerminalSession | null>(null);
  const [phoneSession, setPhoneSession] = useState<PhoneSession>(() => {
    try {
      const localRaw = localStorage.getItem(PHONE_SESSION_KEY);
      if (localRaw) {
        return JSON.parse(localRaw) as PhoneSession;
      }
      const legacySessionRaw = sessionStorage.getItem(PHONE_SESSION_KEY);
      if (legacySessionRaw) {
        localStorage.setItem(PHONE_SESSION_KEY, legacySessionRaw);
        return JSON.parse(legacySessionRaw) as PhoneSession;
      }
      return null;
    } catch {
      return null;
    }
  });
  const [phoneTimeFormat, setPhoneTimeFormat] = useState<PhoneTimeFormat>(() =>
    getSavedPhoneTimeFormat()
  );
  const [activePhoneApp, setActivePhoneApp] = useState<PhoneAppId>('home');
  const [activeTikbookLiveStreamId, setActiveTikbookLiveStreamId] = useState<string | null>(null);
  const [isPhoneLocked, setIsPhoneLocked] = useState<boolean>(true);
  const [phoneNotifications, setPhoneNotifications] = useState<PhoneNotificationItem[]>([]);
  const [activeBannerNotif, setActiveBannerNotif] = useState<PhoneNotificationItem | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const recentPushNotifRef = useRef<{ sig: string; at: number } | null>(null);
  const recentBannerToastRef = useRef<{ sig: string; at: number } | null>(null);
  const notificationsHydratedRef = useRef<string | null>(null);
  const prevNotifSnapshotRef = useRef<{
    msgIds: Set<string>;
    groupMsgIds: Set<string>;
    txIds: Set<string>;
    liveIds: Set<string>;
    pkInviteReceivedIds: Set<string>;
    annIds: Set<string>;
    gangAnnIds: Set<string>;
    repStatusMap: Map<string, string>;
    cityBillIds: Set<string>;
    jobAppStatusMap: Map<string, string>;
    rideStatusMap: Map<string, string>;
    taxiDriverStatusMap: Map<string, string>;
    marketBidderMap: Map<string, string>;
  } | null>(null);
  const [gangTabletSupervisorLaunch, setGangTabletSupervisorLaunch] = useState(false);
  const [initialTikbookVideoId, setInitialTikbookVideoId] = useState<string | null>(null);
  const [browserNotifPerm, setBrowserNotifPerm] = useState<BrowserNotificationPermissionState>(() =>
    getNotificationPermission()
  );
  const [dismissedNotifBanner, setDismissedNotifBanner] = useState(false);
  const soundEnabledRef = useRef<boolean>(true);
  const [lastWallpaperId, setLastWallpaperId] = useState<PhoneWallpaperId>(() => {
    try {
      const saved = localStorage.getItem(LAST_WALLPAPER_KEY);
      if (saved && PHONE_WALLPAPERS.some((w) => w.id === saved)) {
        return saved as PhoneWallpaperId;
      }
    } catch {
      // ignore localStorage errors
    }
    return 'ios-titanium';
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

  const addToast = (type: ToastMessage['type'], text: string, targetAppId?: PhoneAppId) => {
    const cleanText = text.trim();
    if (!cleanText) return;

    const usePhoneTopBanner =
      deviceMode === 'phone' &&
      activePhoneApp !== 'admin_app' &&
      activePhoneApp !== 'gang_tablet';

    if (usePhoneTopBanner) {
      const sig = `${type}::${cleanText}`;
      const now = Date.now();
      const isDuplicateRecent =
        recentBannerToastRef.current?.sig === sig && now - recentBannerToastRef.current.at < 2500;
      recentBannerToastRef.current = { sig, at: now };

      const isEn =
        phoneSession?.kind === 'admin'
          ? db.settings.adminPhoneLanguage === 'en'
          : db.citizens.find(
              (c) => c.id === (phoneSession?.kind === 'citizen' ? phoneSession.citizenId : '')
            )?.phoneLanguage === 'en';

      const title =
        type === 'success'
          ? isEn
            ? 'Done'
            : 'تم بنجاح'
          : type === 'error'
            ? isEn
              ? 'Alert'
              : 'تنبيه'
            : type === 'warning'
              ? isEn
                ? 'Warning'
                : 'تحذير'
              : isEn
                ? 'Notice'
                : 'إشعار';

      const bannerId =
        isDuplicateRecent && activeBannerNotif?.kind === 'toast'
          ? activeBannerNotif.id
          : generateId('tnotif');

      if (!isDuplicateRecent) {
        const nextBanner: PhoneNotificationItem = {
          id: bannerId,
          appId: targetAppId ?? (activePhoneApp !== 'home' ? activePhoneApp : 'settings'),
          title,
          body: cleanText,
          createdAt: new Date().toISOString(),
          read: true,
          accent:
            type === 'success'
              ? 'emerald'
              : type === 'error'
                ? 'rose'
                : type === 'warning'
                  ? 'amber'
                  : 'blue',
          kind: 'toast',
          toastType: type,
          navigateOnClick: Boolean(targetAppId),
        };
        setActiveBannerNotif(nextBanner);
      }

      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
      bannerTimerRef.current = window.setTimeout(() => {
        setActiveBannerNotif((prev) => (prev?.id === bannerId ? null : prev));
      }, 4000);
      return;
    }

    const id = generateId('toast');
    setToasts((prev) => {
      if (prev.some((t) => t.type === type && t.text === cleanText)) {
        return prev;
      }
      return [...prev, { id, type, text: cleanText }];
    });
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const pushPhoneNotification = (
    item: Omit<PhoneNotificationItem, 'id' | 'createdAt' | 'read'>
  ) => {
    const cleanTitle = item.title.trim();
    const cleanBody = item.body.trim();
    const sig = `${item.appId}::${cleanTitle}::${cleanBody}`;
    const now = Date.now();
    if (recentPushNotifRef.current?.sig === sig && now - recentPushNotifRef.current.at < 4000) {
      return;
    }
    recentPushNotifRef.current = { sig, at: now };

    const fullItem: PhoneNotificationItem = {
      ...item,
      title: cleanTitle,
      body: cleanBody,
      id: generateId('pnotif'),
      createdAt: new Date().toISOString(),
      read: false,
      kind: 'notif',
    };
    setPhoneNotifications((prev) => {
      const top = prev[0];
      if (
        top &&
        top.appId === fullItem.appId &&
        top.title === fullItem.title &&
        top.body === fullItem.body &&
        now - Date.parse(top.createdAt) < 5000
      ) {
        return prev;
      }
      return [fullItem, ...prev].slice(0, 40);
    });
    setActiveBannerNotif(fullItem);
    if (soundEnabledRef.current) {
      const variant =
        item.appId === 'reports' ? 'urgent' : item.appId === 'bank' ? 'success' : 'default';
      playNotificationChime(variant);
    }
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => {
      setActiveBannerNotif((prev) => (prev?.id === fullItem.id ? null : prev));
    }, 4500);
  };

  const notifyQuotaModeOnce = () => {
    setIsCloudReady(true);
    if (!quotaNotifiedRef.current) {
      quotaNotifiedRef.current = true;
      addToast(
        'warning',
        'تم بلوغ الحد اليومي المجاني لقراءات قاعدة البيانات. يتم عرض البيانات المحفوظة مؤقتاً.'
      );
    }
  };

  const applyDomainBundles = (
    results: Array<{
      patch: Partial<MDTDatabase>;
      provinceDocs?: ProvinceDoc[];
    } | null>
  ) => {
    let nextProvinces: ProvinceDoc[] | undefined;
    const mergedPatch: Partial<MDTDatabase> = {};
    for (const res of results) {
      if (!res) continue;
      if (res.provinceDocs) {
        nextProvinces = res.provinceDocs;
      }
      Object.assign(mergedPatch, res.patch);
    }
    if (mergedPatch.tikbookLiveStreams) {
      mergedPatch.tikbookLiveStreams = mergedPatch.tikbookLiveStreams.map(
        normalizeTikbookStreamWithTtl
      );
    }
    if (Object.keys(mergedPatch).length === 0 && !nextProvinces) return;
    mutateDb((prev) => ({ ...prev, ...mergedPatch }), nextProvinces);
  };

  const loadDomains = async (
    domains: SyncDomainId[],
    force = false
  ): Promise<void> => {
    if (domains.length === 0) return;
    try {
      const results = await Promise.all(
        domains.map((domain) =>
          fetchDomainBundle(domain, { force }).catch((err) => {
            if (isFirestoreQuotaError(err)) {
              notifyQuotaModeOnce();
              return null;
            }
            if (isFirestoreOfflineError(err)) {
              return null;
            }
            throw err;
          })
        )
      );
      applyDomainBundles(results);
      if (domains.includes('auth_core')) {
        setAuthCoreReady(true);
      }
    } catch (err) {
      if (isFirestoreQuotaError(err)) {
        notifyQuotaModeOnce();
        return;
      }
      if (isFirestoreOfflineError(err)) {
        return;
      }
      console.error('[loadDomains]', err);
    }
  };

  const runPendingCleanupFlush = () => {
    void flushPendingCleanupQueue({
      endLiveStream: (task) =>
        fsEndTikbookLiveStream(
          task.streamId,
          task.reason,
          task.endedAt,
          task.sysMsg,
          task.log,
          task.pkCleanup
        ),
      removeLiveViewer: (task) => fsRemoveLiveViewerStrict(task.viewerId),
      shouldAbortOnError: (err) =>
        isFirestoreQuotaError(err) || isFirestoreOfflineError(err),
    });
  };

  // Boot Sync: Single Global Settings Listener (phonesHacked) + 60s-Cached Core Auth/Meta + Pending Cleanup Flush
  useEffect(() => {
    let active = true;
    let unsubscribeSettings: (() => void) | null = null;

    (async () => {
      try {
        await waitForInitialConnection(2000);
        if (!active) return;
        await ensureDatabaseSeeded();
        if (!active) return;

        unsubscribeSettings = subscribeToGlobalSettings(
          (settings) => {
            if (!active) return;
            mutateDb((prev) => ({
              ...prev,
              settings: { ...prev.settings, ...settings },
            }));
            setIsCloudReady(true);
          },
          () => {
            if (active) notifyQuotaModeOnce();
          },
          (err) => {
            if (!active) return;
            if (isFirestoreQuotaError(err)) {
              notifyQuotaModeOnce();
              return;
            }
            if (isFirestoreOfflineError(err)) {
              setIsCloudReady(true);
              return;
            }
            setFatalError(err instanceof Error ? err : new Error(String(err)));
          }
        );

        await loadDomains(['auth_core', 'settings_meta']);
        if (!active) return;
        setIsCloudReady(true);
        runPendingCleanupFlush();
      } catch (err) {
        if (!active) return;
        if (isFirestoreQuotaError(err)) {
          notifyQuotaModeOnce();
          return;
        }
        if (isFirestoreOfflineError(err)) {
          setIsCloudReady(true);
          return;
        }
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      }
    })();

    const handleOnline = () => runPendingCleanupFlush();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        runPendingCleanupFlush();
      }
    };
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (unsubscribeSettings) unsubscribeSettings();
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

  // Sync Smartphone session cleanly to localStorage so returning users open directly to PIN lock screen
  useEffect(() => {
    try {
      if (phoneSession) {
        localStorage.setItem(PHONE_SESSION_KEY, JSON.stringify(phoneSession));
        sessionStorage.setItem(PHONE_SESSION_KEY, JSON.stringify(phoneSession));
      } else {
        localStorage.removeItem(PHONE_SESSION_KEY);
        sessionStorage.removeItem(PHONE_SESSION_KEY);
      }
    } catch {
      // ignore storage errors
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
      console.error('[runCloudOp]', { fallbackErrMsg, err });
      if (isFirestoreQuotaError(err)) {
        addToast('error', 'تم بلوغ الحد اليومي المجاني لقاعدة البيانات، تعذر الحفظ السحابي حالياً.');
        return;
      }
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('Missing or insufficient permissions') ||
        msg.includes('permission-denied')
      ) {
        setFatalError(err instanceof Error ? err : new Error(msg));
        return;
      }
      const displayMsg =
        err instanceof Error && msg && !msg.startsWith('{') ? msg : fallbackErrMsg;
      addToast('error', displayMsg);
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

  const activePhoneGangSupervisor: GangSupervisor | null = useMemo(() => {
    if (phoneSession?.kind !== 'citizen' || !currentPhoneCitizen) return null;
    return (
      db.gangSupervisors.find(
        (s) =>
          s.active &&
          (s.citizenId === currentPhoneCitizen.id || s.id === `gsup-${currentPhoneCitizen.id}`)
      ) ?? null
    );
  }, [phoneSession?.kind, currentPhoneCitizen, db.gangSupervisors]);

  const assignedSupervisorGangsCount = useMemo(() => {
    if (!activePhoneGangSupervisor) return 0;
    return db.gangs.filter((g) => activePhoneGangSupervisor.assignedGangIds.includes(g.id)).length;
  }, [activePhoneGangSupervisor, db.gangs]);

  const [jailClockNow, setJailClockNow] = useState(() => Date.now());
  const autoReleasedSentenceRef = useRef<string | null>(null);

  const isAdminPhoneExempt = useMemo(
    () =>
      phoneSession?.kind === 'admin' ||
      Boolean(
        currentPhoneCitizen &&
          db.accounts.some(
            (a) => a.citizenId === currentPhoneCitizen.id && a.agency === 'admin' && a.active
          )
      ),
    [phoneSession?.kind, currentPhoneCitizen, db.accounts]
  );

  const isPhoneHackedActiveForCitizen = Boolean(db.settings.phonesHacked) && !isAdminPhoneExempt;
  const isPhoneCitizenCurrentlyJailed = Boolean(
    phoneSession?.kind === 'citizen' &&
      currentPhoneCitizen &&
      isCitizenCurrentlyJailed(currentPhoneCitizen, jailClockNow)
  );
  const needsPhoneSetupComputed =
    Boolean(phoneSession) &&
    phoneSession?.kind !== 'admin' &&
    Boolean(currentPhoneCitizen) &&
    (!currentPhoneCitizen?.phoneSetupCompleted || !currentPhoneCitizen?.phonePin);
  const isPhoneUnlockedSession =
    deviceMode === 'phone' &&
    Boolean(phoneSession) &&
    !needsPhoneSetupComputed &&
    !isPhoneLocked &&
    !isPhoneHackedActiveForCitizen &&
    !isPhoneCitizenCurrentlyJailed;

  const getCitizenRestrictionError = (): string | null => {
    if (phoneSession?.kind === 'admin') return null;
    if (isPhoneHackedActiveForCitizen) {
      return 'الهاتف مخترق حالياً — النظام معطل مؤقتاً.';
    }
    if (isPhoneCitizenCurrentlyJailed) {
      return 'أنت مسجون حالياً — هذه الخدمة محظورة حتى الإفراج.';
    }
    return null;
  };

  useEffect(() => {
    if (!currentPhoneCitizen?.isJailed || !currentPhoneCitizen?.jailEndsAt) return;
    const citizenId = currentPhoneCitizen.id;
    const jailEndsAt = currentPhoneCitizen.jailEndsAt;
    const endMs = Date.parse(jailEndsAt);
    if (!Number.isFinite(endMs)) return;

    const handleSentenceExpiryCheck = () => {
      const now = Date.now();
      setJailClockNow(now);
      if (now < endMs) return;

      const sentenceKey = `${citizenId}:${jailEndsAt}`;
      if (autoReleasedSentenceRef.current === sentenceKey) return;
      autoReleasedSentenceRef.current = sentenceKey;

      const clearUpdates: Partial<Citizen> = {
        isJailed: false,
        jailReason: '',
        jailDurationMinutes: 0,
        jailedAt: '',
        jailEndsAt: '',
        jailedBy: '',
        jailedByAgency: '',
      };
      mutateDb((prev) => ({
        ...prev,
        citizens: prev.citizens.map((c) => (c.id === citizenId ? { ...c, ...clearUpdates } : c)),
      }));
      runCloudOp(
        fsUpdateCitizen(citizenId, clearUpdates),
        'تعذر تحديث انتهاء مدة السجن في السحابة.'
      );
      addToast('success', 'انتهت مدة السجن وتم فتح الهاتف تلقائياً.');
    };

    handleSentenceExpiryCheck();
    const timer = window.setInterval(handleSentenceExpiryCheck, 1000);
    return () => window.clearInterval(timer);
  }, [currentPhoneCitizen?.id, currentPhoneCitizen?.isJailed, currentPhoneCitizen?.jailEndsAt]);

  useEffect(() => {
    soundEnabledRef.current =
      phoneSession?.kind === 'admin'
        ? db.settings.adminSoundNotificationsEnabled !== false
        : currentPhoneCitizen?.soundNotificationsEnabled !== false;
  }, [
    phoneSession?.kind,
    db.settings.adminSoundNotificationsEnabled,
    currentPhoneCitizen?.soundNotificationsEnabled,
  ]);

  useEffect(() => {
    let active = true;
    const syncPermission = async () => {
      const current = getNotificationPermission();
      if (!active) return;
      setBrowserNotifPerm(current);
      if (current === 'default') {
        const res = await requestNotificationPermission();
        if (active) setBrowserNotifPerm(res);
      }
    };
    void syncPermission();

    let gesturePrompted = false;
    const handleUnlock = () => {
      unlockAudioContext();
      if (!gesturePrompted && getNotificationPermission() === 'default') {
        gesturePrompted = true;
        void requestNotificationPermission().then((res) => {
          if (active) setBrowserNotifPerm(res);
        });
      }
    };
    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });
    return () => {
      active = false;
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, []);

  const handleEnableBrowserNotifications = async () => {
    unlockAudioContext();
    setBrowserPushEnabled(true);
    const res = await requestNotificationPermission();
    setBrowserNotifPerm(res);
    const isEn =
      phoneSession?.kind === 'admin'
        ? db.settings.adminPhoneLanguage === 'en'
        : currentPhoneCitizen?.phoneLanguage === 'en';
    if (res === 'granted') {
      playNotificationChime('success');
      showBrowserNotification({
        title: isEn ? 'Browser Notifications Active' : 'تم تفعيل إشعارات المتصفح',
        body: isEn
          ? 'You will now receive instant alerts for live streams & messages.'
          : 'ستصلك الآن إشعارات البثوث المباشرة والرسائل فوراً!',
        tag: 'browser-push-enabled',
        onlyWhenBackground: false,
      });
      addToast('success', 'تم تفعيل إشعارات المتصفح الفورية بنجاح!');
    }
  };

  const typingThrottleRef = useRef<{ ts: number; key: string }>({ ts: 0, key: '' });
  const typingClearTimerRef = useRef<number | null>(null);
  const lastSpeechSentAtRef = useRef<Record<string, number>>({});

  // Scoped Real-Time Listener #1: WhatsApp (messages, groups, groupMessages, presence — limit 20, ONLY while WhatsApp open)
  useEffect(() => {
    if (!isCloudReady || !isPhoneUnlockedSession || activePhoneApp !== 'messages') {
      return;
    }
    const unsub = subscribeToWhatsAppLive({
      onMessages: (msgs) => {
        mutateDb((prev) => ({
          ...prev,
          messages: mergeDocsById(prev.messages, msgs),
        }));
      },
      onChatGroups: (groups) => {
        mutateDb((prev) => ({
          ...prev,
          chatGroups: mergeDocsById(prev.chatGroups, groups),
        }));
      },
      onChatGroupMessages: (gmsgs) => {
        mutateDb((prev) => ({
          ...prev,
          chatGroupMessages: mergeDocsById(prev.chatGroupMessages, gmsgs),
        }));
      },
      onChatPresence: (presence) => {
        mutateDb((prev) => ({
          ...prev,
          chatPresence: mergeDocsById(prev.chatPresence, presence),
        }));
      },
      onQuotaError: () => notifyQuotaModeOnce(),
    });
    return () => unsub();
  }, [isCloudReady, isPhoneUnlockedSession, activePhoneApp]);

  // Publish online presence ONLY while WhatsApp is open (on enter & exit; zero idle heartbeats)
  useEffect(() => {
    if (
      !isCloudReady ||
      !isPhoneUnlockedSession ||
      activePhoneApp !== 'messages' ||
      phoneSession?.kind !== 'citizen' ||
      !currentPhoneCitizen
    ) {
      return;
    }
    const citizenId = currentPhoneCitizen.id;
    const publishPresence = (online: boolean) => {
      const nowIso = new Date().toISOString();
      const payload: CitizenPresence = {
        id: citizenId,
        citizenId,
        isOnline: online,
        lastSeenAt: nowIso,
        typingTargetId: '',
        typingTargetType: '',
        typingUpdatedAt: '',
        updatedAt: nowIso,
      };
      fsUpdateChatPresence(payload).catch(() => {});
    };

    publishPresence(true);
    const handleUnload = () => publishPresence(false);
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      if (typingClearTimerRef.current !== null) {
        window.clearTimeout(typingClearTimerRef.current);
        typingClearTimerRef.current = null;
      }
      publishPresence(false);
    };
  }, [isCloudReady, isPhoneUnlockedSession, activePhoneApp, phoneSession?.kind, currentPhoneCitizen?.id]);

  // Scoped Real-Time Listener #2: Taxi (rideRequests limit 20 — ONLY while Rides / Taxi Driver app open)
  useEffect(() => {
    if (
      !isCloudReady ||
      !isPhoneUnlockedSession ||
      (activePhoneApp !== 'rides' && activePhoneApp !== 'taxi_driver')
    ) {
      return;
    }
    const unsub = subscribeToTaxiRidesLive({
      onRides: (rides) => {
        mutateDb((prev) => ({
          ...prev,
          rideRequests: mergeDocsById(prev.rideRequests, rides),
        }));
      },
      onQuotaError: () => notifyQuotaModeOnce(),
    });
    return () => unsub();
  }, [isCloudReady, isPhoneUnlockedSession, activePhoneApp]);

  // Scoped Real-Time Listener #3: Active TikBook Live Stream (1 stream doc + 15 recent comments ONLY while inside stream)
  useEffect(() => {
    if (!isPhoneUnlockedSession || activePhoneApp !== 'tikbook') {
      setActiveTikbookLiveStreamId(null);
      return;
    }
    if (!isCloudReady || !activeTikbookLiveStreamId) {
      return;
    }

    let active = true;
    const unsub = subscribeToActiveTikbookLiveStream(activeTikbookLiveStreamId, {
      onStream: (stream) => {
        if (!active || !stream) return;
        const normalized = normalizeTikbookStreamWithTtl(stream);
        mutateDb((prev) => ({
          ...prev,
          tikbookLiveStreams: mergeDocsById(prev.tikbookLiveStreams, [normalized]),
        }));
      },
      onMessages: (msgs) => {
        if (!active) return;
        mutateDb((prev) => ({
          ...prev,
          tikbookLiveMessages: mergeDocsById(prev.tikbookLiveMessages, msgs),
        }));
      },
      onQuotaError: () => notifyQuotaModeOnce(),
    });

    fetchLiveViewersOnce(activeTikbookLiveStreamId)
      .then((viewers) => {
        if (!active) return;
        mutateDb((prev) => ({
          ...prev,
          tikbookLiveViewers: [
            ...prev.tikbookLiveViewers.filter((v) => v.streamId !== activeTikbookLiveStreamId),
            ...viewers,
          ],
        }));
      })
      .catch(() => {});

    return () => {
      active = false;
      unsub();
    };
  }, [isCloudReady, isPhoneUnlockedSession, activePhoneApp, activeTikbookLiveStreamId]);

  // On-Open 60s-Cached One-Time Fetch for Non-Real-Time Apps & MDT Tablet
  useEffect(() => {
    if (!isCloudReady) return;
    if (deviceMode === 'hacker_pc') {
      void loadDomains(['auth_core', 'settings_meta']);
      return;
    }
    if (deviceMode === 'tablet') {
      if (!currentUser) {
        void loadDomains(['auth_core', 'settings_meta']);
      } else {
        const tabletDomains: SyncDomainId[] = ['mdt_core', 'settings_meta', 'auth_core'];
        if (currentUser.agency === 'justice') {
          tabletDomains.push('tikbook_live_list');
        }
        void loadDomains(tabletDomains);
      }
      return;
    }

    if (!isPhoneUnlockedSession) return;
    const appDomainMap: Partial<Record<PhoneAppId, SyncDomainId[]>> = {
      market: ['market', 'auth_core'],
      taghreeda: ['taghreeda'],
      tikbook: ['tikbook_feed', 'tikbook_live_list', 'auth_core'],
      bank: ['bank', 'auth_core'],
      investments: ['investments', 'auth_core'],
      bills: ['bills', 'mdt_core'],
      jobs_center: ['settings_meta'],
      reports: ['reports', 'settings_meta'],
      notes: ['notes'],
      maps: ['maps'],
      gang_tablet: ['gangs', 'auth_core', 'maps', 'bank'],
      identity: ['mdt_core'],
      rides: ['taxi_apps', 'auth_core'],
      taxi_driver: ['taxi_apps', 'auth_core'],
      messages: ['auth_core'],
      store: ['settings_meta'],
      settings: ['settings_meta'],
      admin_app: [
        'auth_core',
        'settings_meta',
        'admin_logs',
        'bills',
        'investments',
        'gangs',
        'maps',
        'taghreeda',
        'tikbook_feed',
        'tikbook_live_list',
      ],
    };
    const domains = appDomainMap[activePhoneApp];
    if (domains && domains.length > 0) {
      void loadDomains(domains);
    }
  }, [isCloudReady, deviceMode, activePhoneApp, isPhoneUnlockedSession, currentUser?.agency]);

  // If logged-in MDT user is deleted, deactivated, or is an admin account, sign out of MDT gracefully
  useEffect(() => {
    if (
      isCloudReady &&
      authCoreReady &&
      currentUserId &&
      (!currentUser || !currentUser.active || currentUser.agency === 'admin')
    ) {
      setCurrentUserId(null);
      setCommandMode(false);
      setHealthCommandMode(false);
    }
  }, [isCloudReady, authCoreReady, currentUserId, currentUser]);

  // Auto-lock Hacker PC Terminal session whenever phonesHacked is disabled
  useEffect(() => {
    if (!db.settings.phonesHacked && cyberSession) {
      setCyberSession(null);
    }
  }, [db.settings.phonesHacked, cyberSession]);

  // If logged-in Smartphone citizen/admin is deleted remotely, clear phoneSession
  useEffect(() => {
    if (!isCloudReady || !authCoreReady || !phoneSession) return;
    if (phoneSession.kind === 'citizen' && !currentPhoneCitizen) {
      setPhoneSession(null);
      setActivePhoneApp('home');
    } else if (phoneSession.kind === 'admin' && !phoneAdminAccount) {
      setPhoneSession(null);
      setActivePhoneApp('home');
    }
  }, [isCloudReady, authCoreReady, phoneSession, currentPhoneCitizen, phoneAdminAccount]);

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

  // Real-time Delta-Gated iOS Notifications Engine (never replays historical snapshot)
  useEffect(() => {
    const sessionKey =
      phoneSession?.kind === 'admin'
        ? `admin:${phoneAdminAccount?.id ?? 'acc-admin'}`
        : phoneSession?.kind === 'citizen' && currentPhoneCitizen
          ? `citizen:${currentPhoneCitizen.id}`
          : null;

    if (!isCloudReady || !sessionKey) {
      notificationsHydratedRef.current = null;
      prevNotifSnapshotRef.current = null;
      return;
    }

    const myCitId = phoneSession?.kind === 'citizen' ? currentPhoneCitizen?.id ?? '' : '';
    const myGroupIds = new Set(
      myCitId
        ? db.chatGroups.filter((g) => g.memberIds.includes(myCitId)).map((g) => g.id)
        : []
    );
    const myGangIds = new Set(
      myCitId
        ? db.gangMembers.filter((m) => m.citizenId === myCitId).map((m) => m.gangId)
        : []
    );
    const isAdminSess = phoneSession?.kind === 'admin';
    const isPoliceCit = Boolean(
      myCitId &&
        (db.policeRoster.some((o) => o.citizenId === myCitId) ||
          db.accounts.some((a) => a.citizenId === myCitId && a.agency === 'police' && a.active))
    );
    const isHealthCit = Boolean(
      myCitId &&
        (db.healthRoster.some((o) => o.citizenId === myCitId) ||
          db.accounts.some((a) => a.citizenId === myCitId && a.agency === 'health' && a.active))
    );
    const isJusticeCit = Boolean(
      myCitId &&
        db.accounts.some((a) => a.citizenId === myCitId && a.agency === 'justice' && a.active)
    );
    const viewerLang: PhoneLanguage = isAdminSess
      ? db.settings.adminPhoneLanguage ?? 'ar'
      : currentPhoneCitizen?.phoneLanguage ?? 'ar';
    const isEn = viewerLang === 'en';

    const myOwnerId = isAdminSess ? phoneAdminAccount?.id ?? 'acc-admin' : myCitId;
    const curMsgIds = new Set(db.messages.map((m) => m.id));
    const curGroupMsgIds = new Set(db.chatGroupMessages.map((m) => m.id));
    const curTxIds = new Set(db.bankTransactions.map((t) => t.id));
    const curLiveIds = new Set(
      db.tikbookLiveStreams.filter((s) => s.status === 'live').map((s) => s.id)
    );
    const curPkInviteReceivedIds = new Set(
      db.tikbookLiveStreams
        .filter(
          (s) =>
            s.status === 'live' &&
            ((s.pkInviteStatus === 'received' &&
              Boolean(s.pkInviteFromStreamId) &&
              s.broadcasterOwnerId === myOwnerId) ||
              (s.pkInviteStatus === 'sent' && s.pkInviteTargetOwnerId === myOwnerId))
        )
        .map((s) => `${s.id}:${s.pkInviteFromStreamId || s.broadcasterOwnerId}:${s.pkInviteTargetOwnerId ?? ''}`)
    );
    const curAnnIds = new Set(db.ministryAnnouncements.map((a) => a.id));
    const curGangAnnIds = new Set(db.gangAnnouncements.map((a) => a.id));
    const curRepStatusMap = new Map(db.emergencyReports.map((r) => [r.id, r.status]));
    const curCityBillIds = new Set(db.cityBills.map((b) => b.id));
    const curJobAppStatusMap = new Map(db.jobApplications.map((a) => [a.id, a.status]));
    const curRideStatusMap = new Map(db.rideRequests.map((r) => [r.id, r.status]));
    const curTaxiDriverStatusMap = new Map(
      db.taxiDriverApplications.map((a) => [a.id, a.status])
    );
    const curMarketBidderMap = new Map(
      db.marketListings.map((l) => [l.id, l.highestBidderId ?? ''])
    );

    if (notificationsHydratedRef.current !== sessionKey || !prevNotifSnapshotRef.current) {
      notificationsHydratedRef.current = sessionKey;
      prevNotifSnapshotRef.current = {
        msgIds: curMsgIds,
        groupMsgIds: curGroupMsgIds,
        txIds: curTxIds,
        liveIds: curLiveIds,
        pkInviteReceivedIds: curPkInviteReceivedIds,
        annIds: curAnnIds,
        gangAnnIds: curGangAnnIds,
        repStatusMap: curRepStatusMap,
        cityBillIds: curCityBillIds,
        jobAppStatusMap: curJobAppStatusMap,
        rideStatusMap: curRideStatusMap,
        taxiDriverStatusMap: curTaxiDriverStatusMap,
        marketBidderMap: curMarketBidderMap,
      };
      return;
    }

    const prev = prevNotifSnapshotRef.current;

    if (myCitId) {
      for (const msg of db.messages) {
        if (!prev.msgIds.has(msg.id) && msg.receiverId === myCitId && msg.senderId !== myCitId) {
          const title = isEn ? `Message from ${msg.senderName}` : `رسالة جديدة من ${msg.senderName}`;
          pushPhoneNotification({
            appId: 'messages',
            title,
            body: msg.text,
            accent: 'emerald',
          });
          showBrowserNotification({
            title,
            body: msg.text,
            tag: `msg-${msg.senderId}`,
            onClick: () => {
              setDeviceMode('phone');
              if (!isPhoneHackedActiveForCitizen && !isPhoneCitizenCurrentlyJailed) {
                setActivePhoneApp('messages');
              }
            },
          });
        }
      }

      for (const gmsg of db.chatGroupMessages) {
        if (
          !prev.groupMsgIds.has(gmsg.id) &&
          gmsg.senderId !== myCitId &&
          myGroupIds.has(gmsg.groupId)
        ) {
          const grp = db.chatGroups.find((g) => g.id === gmsg.groupId);
          const title = grp ? `${grp.name} · ${gmsg.senderName}` : gmsg.senderName;
          pushPhoneNotification({
            appId: 'messages',
            title,
            body: gmsg.text,
            accent: 'emerald',
          });
          showBrowserNotification({
            title,
            body: gmsg.text,
            tag: `gmsg-${gmsg.groupId}`,
            onClick: () => {
              setDeviceMode('phone');
              if (!isPhoneHackedActiveForCitizen && !isPhoneCitizenCurrentlyJailed) {
                setActivePhoneApp('messages');
              }
            },
          });
        }
      }

      for (const tx of db.bankTransactions) {
        if (!prev.txIds.has(tx.id) && tx.toCitizenId === myCitId) {
          pushPhoneNotification({
            appId: 'bank',
            title: isEn
              ? `Bank Deposit: +$${tx.amount.toLocaleString('en-US')}`
              : `إيداع بنكي جديد: +$${tx.amount.toLocaleString('en-US')}`,
            body: `${tx.fromName} — ${tx.reason}`,
            accent: 'emerald',
          });
        }
      }

      for (const rep of db.emergencyReports) {
        if (rep.reporterCitizenId === myCitId) {
          const oldStatus = prev.repStatusMap.get(rep.id);
          if (oldStatus && oldStatus !== rep.status) {
            pushPhoneNotification({
              appId: 'reports',
              title: isEn ? `911 Report Update` : `تحديث بلاغ الطوارئ 911`,
              body: `${rep.title} ← ${rep.status}`,
              accent: 'rose',
            });
          }
        }
      }

      for (const ga of db.gangAnnouncements) {
        if (!prev.gangAnnIds.has(ga.id) && myGangIds.has(ga.gangId) && ga.authorCitizenId !== myCitId) {
          pushPhoneNotification({
            appId: 'gang_tablet',
            title: isEn ? `Gang Alert: ${ga.title}` : `تعميم عصابة: ${ga.title}`,
            body: ga.content,
            accent: 'purple',
          });
        }
      }

      for (const bill of db.cityBills) {
        if (!prev.cityBillIds.has(bill.id) && bill.citizenId === myCitId && bill.status === 'unpaid') {
          pushPhoneNotification({
            appId: 'bills',
            title: isEn
              ? `New Bill: $${bill.amount.toLocaleString('en-US')}`
              : `فاتورة جديدة: $${bill.amount.toLocaleString('en-US')}`,
            body: `${bill.issuerName} — ${bill.reason}`,
            accent: 'rose',
          });
        }
      }

      for (const app of db.jobApplications) {
        if (app.citizenId === myCitId) {
          const oldSt = prev.jobAppStatusMap.get(app.id);
          if (oldSt && oldSt !== app.status && (app.status === 'accepted' || app.status === 'rejected')) {
            pushPhoneNotification({
              appId: 'jobs_center',
              title: isEn
                ? `Job Application ${app.status === 'accepted' ? 'Accepted' : 'Rejected'}`
                : `تم ${app.status === 'accepted' ? 'قبول' : 'رفض'} طلب التوظيف`,
              body: `${app.jobName}${app.adminNote ? ` — ${app.adminNote}` : ''}`,
              accent: app.status === 'accepted' ? 'emerald' : 'rose',
            });
          }
        }
      }

      for (const ride of db.rideRequests) {
        if (ride.passengerId === myCitId || ride.driverId === myCitId) {
          const oldSt = prev.rideStatusMap.get(ride.id);
          if (oldSt && oldSt !== ride.status) {
            pushPhoneNotification({
              appId: ride.driverId === myCitId && ride.passengerId !== myCitId ? 'taxi_driver' : 'rides',
              title: isEn ? 'Ride Status Updated' : 'تحديث حالة رحلة التوصيل',
              body: `${ride.pickupLocation} ← ${ride.destination} (${ride.status})`,
              accent: 'amber',
            });
          }
        }
      }

      for (const tdApp of db.taxiDriverApplications) {
        if (tdApp.citizenId === myCitId) {
          const oldTdSt = prev.taxiDriverStatusMap.get(tdApp.id);
          if (oldTdSt && oldTdSt !== tdApp.status) {
            if (tdApp.status === 'approved') {
              pushPhoneNotification({
                appId: 'taxi_driver',
                title: isEn ? 'Taxi Driver Approved' : 'تم اعتمادك كسائق تاكسي!',
                body: isEn
                  ? 'You can now open Taxi Drivers app and accept fares.'
                  : 'يمكنك الآن فتح تطبيق سائقي التاكسي وقبول طلبات الركاب.',
                accent: 'emerald',
              });
            } else if (tdApp.status === 'rejected' || tdApp.status === 'revoked') {
              pushPhoneNotification({
                appId: 'taxi_driver',
                title: isEn
                  ? tdApp.status === 'revoked'
                    ? 'Driver Access Revoked'
                    : 'Driver Application Rejected'
                  : tdApp.status === 'revoked'
                    ? 'تم سحب صلاحية سائق التاكسي'
                    : 'تم رفض طلب الانضمام كسائق',
                body: tdApp.adminNote || (isEn ? 'Contact city administration for details.' : 'راجع تطبيق سائقي التاكسي للتفاصيل.'),
                accent: 'rose',
              });
            }
          }
        }
      }

      for (const listing of db.marketListings) {
        const prevTop = prev.marketBidderMap.get(listing.id);
        const curTop = listing.highestBidderId ?? '';
        if (
          listing.status === 'active' &&
          prevTop === myCitId &&
          curTop !== myCitId &&
          curTop !== ''
        ) {
          pushPhoneNotification({
            appId: 'market',
            title: isEn ? `Outbid on ${listing.title}` : `تمت المزايدة عليك في ${listing.title}`,
            body: isEn
              ? `New highest bid: $${listing.currentBid.toLocaleString('en-US')}`
              : `تم رد عربونك · أعلى مزايدة الآن $${listing.currentBid.toLocaleString('en-US')}`,
            accent: 'amber',
          });
        }
      }
    }

    for (const st of db.tikbookLiveStreams) {
      if (
        st.status === 'live' &&
        !prev.liveIds.has(st.id) &&
        st.broadcasterOwnerId !== myOwnerId
      ) {
        const title = isEn ? `${st.broadcasterName} is Live!` : `${st.broadcasterName} بدأ بثاً مباشراً`;
        const browserBody = isEn
          ? `Check the phone site — a live stream just started: ${st.title}`
          : `قم بالاطلاع على موقع الهاتف، يوجد بث بدأ الآن! (${st.title})`;
        pushPhoneNotification({
          appId: 'tikbook',
          title,
          body: st.title,
          accent: 'rose',
        });
          showBrowserNotification({
            title,
            body: browserBody,
            tag: `live-${st.id}`,
            onClick: () => {
              setDeviceMode('phone');
              if (!isPhoneHackedActiveForCitizen && !isPhoneCitizenCurrentlyJailed) {
                setActivePhoneApp('tikbook');
              }
            },
          });
        }

      const isDirectReceivedInvite =
        st.status === 'live' &&
        st.pkInviteStatus === 'received' &&
        Boolean(st.pkInviteFromStreamId) &&
        st.broadcasterOwnerId === myOwnerId;
      const isChatTargetInvite =
        st.status === 'live' &&
        st.pkInviteStatus === 'sent' &&
        st.pkInviteTargetOwnerId === myOwnerId;
      const pkInviteKey = `${st.id}:${st.pkInviteFromStreamId || st.broadcasterOwnerId}:${st.pkInviteTargetOwnerId ?? ''}`;
      if ((isDirectReceivedInvite || isChatTargetInvite) && !prev.pkInviteReceivedIds.has(pkInviteKey)) {
        const inviterName = isDirectReceivedInvite
          ? st.pkInviteFromName ?? 'مذيع'
          : st.broadcasterName;
        const inviteTitle = isEn ? 'Live PK Battle Challenge!' : 'دعوة جولة تحدي مباشرة!';
        const inviteBody = isEn
          ? `${inviterName} challenged you to a PK battle.`
          : `${inviterName} دعاك إلى جولة تحدي الآن!`;
        pushPhoneNotification({
          appId: 'tikbook',
          title: inviteTitle,
          body: inviteBody,
          accent: 'amber',
        });
        showBrowserNotification({
          title: inviteTitle,
          body: inviteBody,
          tag: `pk-invite-${st.id}`,
          onClick: () => {
            setDeviceMode('phone');
            if (!isPhoneHackedActiveForCitizen && !isPhoneCitizenCurrentlyJailed) {
              setActivePhoneApp('tikbook');
            }
          },
        });
      }
    }

    for (const ann of db.ministryAnnouncements) {
      if (!prev.annIds.has(ann.id)) {
        const canSee =
          isAdminSess ||
          ann.audience === 'public' ||
          (ann.audience === 'internal' &&
            ((ann.agency === 'police' && isPoliceCit) ||
              (ann.agency === 'health' && isHealthCit) ||
              (ann.agency === 'justice' && isJusticeCit)));
        if (canSee) {
          pushPhoneNotification({
            appId: 'ministry_bulletins',
            title: isEn ? `Ministry Bulletin: ${ann.title}` : `تعميم وزاري: ${ann.title}`,
            body: ann.content,
            accent: 'amber',
          });
        }
      }
    }

    prevNotifSnapshotRef.current = {
      msgIds: curMsgIds,
      groupMsgIds: curGroupMsgIds,
      txIds: curTxIds,
      liveIds: curLiveIds,
      pkInviteReceivedIds: curPkInviteReceivedIds,
      annIds: curAnnIds,
      gangAnnIds: curGangAnnIds,
      repStatusMap: curRepStatusMap,
      cityBillIds: curCityBillIds,
      jobAppStatusMap: curJobAppStatusMap,
      rideStatusMap: curRideStatusMap,
      taxiDriverStatusMap: curTaxiDriverStatusMap,
      marketBidderMap: curMarketBidderMap,
    };
  }, [
    isCloudReady,
    phoneSession,
    currentPhoneCitizen,
    phoneAdminAccount,
    db.messages,
    db.chatGroups,
    db.chatGroupMessages,
    db.bankTransactions,
    db.tikbookLiveStreams,
    db.ministryAnnouncements,
    db.gangAnnouncements,
    db.gangMembers,
    db.emergencyReports,
    db.cityBills,
    db.jobApplications,
    db.rideRequests,
    db.taxiDriverApplications,
    db.marketListings,
    db.policeRoster,
    db.healthRoster,
    db.accounts,
    db.settings.adminPhoneLanguage,
  ]);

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

  // Derived capability flags (MDT strictly serves Police, Justice, and Health — never Admin)
  const isPolice = currentUser?.agency === 'police';
  const isJustice = currentUser?.agency === 'justice';
  const isHealth = currentUser?.agency === 'health';

  const canManageCitizens =
    Boolean(currentUser?.canManageCitizens) ||
    (isJustice &&
      (judgePerms.manageCitizens ||
        Boolean(db.settings.citizenCreateAgencies?.includes('justice')))) ||
    (isPolice && Boolean(db.settings.citizenCreateAgencies?.includes('police'))) ||
    (isHealth && Boolean(db.settings.citizenCreateAgencies?.includes('health')));
  const canManageAssets = isJustice;
  const canIssueCitations = isPolice || (isJustice && judgePerms.manageVerdicts);
  const canManageVerdicts = isJustice && judgePerms.manageVerdicts;
  const canManageWarrants = isJustice && judgePerms.manageWarrants;
  const canIssuePoliceWarrant = isPolice;
  const canDeleteRecords = isJustice && judgePerms.deleteRecords;
  const canManageRoster = isPolice && commandMode;
  const canManageHealthRoster = isHealth && healthCommandMode;
  const canManageHealthReports = isHealth;

  const makeLog = (
    action: string,
    details: string,
    actor?: UserAccount | null
  ): OperationLog => {
    const fallbackActor =
      deviceMode === 'phone' && phoneSession?.kind === 'admin'
        ? phoneAdminAccount ?? currentUser
        : currentUser;
    const logActor = actor ?? fallbackActor;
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
    setIsPhoneLocked(Boolean(citizen.phoneSetupCompleted && citizen.phonePin));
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
    setIsPhoneLocked(false);
    setActivePhoneApp('home');
    addToast('success', `أهلاً بك، ${account.fullName}`);
    return null;
  };

  const handlePhoneLogout = () => {
    setPhoneSession(null);
    setActivePhoneApp('home');
    setIsPhoneLocked(true);
    setPhoneNotifications([]);
    setActiveBannerNotif(null);
    notificationsHydratedRef.current = null;
    prevNotifSnapshotRef.current = null;
  };

  const handlePhonePinUnlock = async () => {
    if (phoneSession?.kind === 'citizen') {
      const citizenId = phoneSession.citizenId;
      const freshResult = await Promise.race([
        fetchCitizenByIdFresh(citizenId).catch(() => null),
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1500)),
      ]);
      if (freshResult?.citizen) {
        const freshCitizen = freshResult.citizen;
        mutateDb((prev) => ({
          ...prev,
          citizens: mergeDocsById(prev.citizens, [freshCitizen]),
        }));
        setJailClockNow(Date.now());
      }
    }
    setIsPhoneLocked(false);
  };

  const handleCompletePhoneSetup = async (prefs: {
    phonePin: string;
    phoneTheme: PhoneThemeMode;
    phoneLanguage: PhoneLanguage;
  }) => {
    if (!currentPhoneCitizen) return;
    await fsUpdateCitizen(currentPhoneCitizen.id, {
      phonePin: prefs.phonePin,
      phoneTheme: 'dark',
      phoneLanguage: prefs.phoneLanguage,
      phoneSetupCompleted: true,
    });
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) =>
        c.id === currentPhoneCitizen.id
          ? {
              ...c,
              phonePin: prefs.phonePin,
              phoneTheme: 'dark',
              phoneLanguage: prefs.phoneLanguage,
              phoneSetupCompleted: true,
            }
          : c
      ),
    }));
    setIsPhoneLocked(false);
    addToast('success', prefs.phoneLanguage === 'en' ? 'iPhone setup complete!' : 'تم إعداد هاتفك وحفظ رمز الأمان بنجاح!');
  };

  const handleUpdatePhonePreferences = async (prefs: {
    phonePin?: string;
    phoneTheme?: PhoneThemeMode;
    phoneLanguage?: PhoneLanguage;
    soundNotificationsEnabled?: boolean;
  }) => {
    if (phoneSession?.kind === 'admin') {
      const nextSettings: SystemSettings = {
        ...db.settings,
        ...(prefs.phonePin !== undefined ? { adminPhonePin: prefs.phonePin } : {}),
        adminPhoneTheme: 'dark',
        ...(prefs.phoneLanguage !== undefined ? { adminPhoneLanguage: prefs.phoneLanguage } : {}),
        ...(prefs.soundNotificationsEnabled !== undefined
          ? { adminSoundNotificationsEnabled: prefs.soundNotificationsEnabled }
          : {}),
      };
      mutateDb((prev) => ({ ...prev, settings: nextSettings }));
      await fsUpdateSettings(nextSettings);
      addToast('success', 'تم تحديث إعدادات هاتف المسؤول.');
      return;
    }
    if (!currentPhoneCitizen) return;
    const citizenId = currentPhoneCitizen.id;
    const updates: Partial<Citizen> = {
      ...(prefs.phonePin !== undefined ? { phonePin: prefs.phonePin } : {}),
      phoneTheme: 'dark',
      ...(prefs.phoneLanguage !== undefined ? { phoneLanguage: prefs.phoneLanguage } : {}),
      ...(prefs.soundNotificationsEnabled !== undefined
        ? { soundNotificationsEnabled: prefs.soundNotificationsEnabled }
        : {}),
      phoneSetupCompleted: true,
    };
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) => (c.id === citizenId ? { ...c, ...updates } : c)),
    }));
    await fsUpdateCitizen(citizenId, updates);
    addToast('success', prefs.phoneLanguage === 'en' ? 'Settings updated.' : 'تم تحديث تفضيلات الهاتف بنجاح.');
  };

  const handleChangeCitizenPhonePassword = (newPassword: string): string | null => {
    if (!currentPhoneCitizen) return 'لا يوجد حساب مواطن نشط.';
    if (newPassword.trim().length < 4) return 'كلمة السر يجب أن تكون 4 أحرف على الأقل.';
    const cleanPass = newPassword.trim();
    const citizenId = currentPhoneCitizen.id;
    const syncedAccountIds = db.accounts
      .filter((a) => a.citizenId === citizenId)
      .map((a) => a.id);
    const log = makeLog(
      'تحديث كلمة السر الموحدة',
      `قام المواطن ${getCitizenFullName(currentPhoneCitizen)} بتحديث كلمة سره الشخصية الموحدة.`
    );
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) =>
        c.id === citizenId ? { ...c, password: cleanPass } : c
      ),
      accounts: prev.accounts.map((a) =>
        syncedAccountIds.includes(a.id) ? { ...a, password: cleanPass } : a
      ),
    }));
    runCloudOp(
      fsUpdateCitizen(
        citizenId,
        { password: cleanPass },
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
    const citizenId = currentPhoneCitizen.id;
    const baseApps: InstallableAppId[] = Array.isArray(currentPhoneCitizen.installedApps)
      ? [...currentPhoneCitizen.installedApps]
      : currentPhoneCitizen.mdtInstalled
        ? ['mdt']
        : [];
    if (!baseApps.includes(appId)) {
      const nextApps = [...baseApps, appId];
      mutateDb((prev) => ({
        ...prev,
        citizens: prev.citizens.map((c) =>
          c.id === citizenId
            ? {
                ...c,
                installedApps: nextApps,
                ...(appId === 'mdt' ? { mdtInstalled: true } : {}),
              }
            : c
        ),
      }));
      runCloudOp(
        fsUpdateCitizen(citizenId, {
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
      gang_tablet: 'تابلت العصابات',
      investments: 'الاستثمار',
      market: 'السوق والمزادات',
      bills: 'الفواتير والغرامات',
      jobs_center: 'مركز التوظيف',
      rides: 'طلب التاكسي',
      taxi_driver: 'سائقي التاكسي',
      notes: 'الملاحظات',
    };
    addToast('success', `تم تحميل وتثبيت تطبيق ${labelMap[appId]} في هاتفك!`);
  };

  const handleUninstallPhoneApp = (appId: InstallableAppId) => {
    if (phoneSession?.kind === 'admin' || !currentPhoneCitizen) return;
    const citizenId = currentPhoneCitizen.id;
    const baseApps: InstallableAppId[] = Array.isArray(currentPhoneCitizen.installedApps)
      ? [...currentPhoneCitizen.installedApps]
      : currentPhoneCitizen.mdtInstalled
        ? ['mdt']
        : [];
    const nextApps = baseApps.filter((id) => id !== appId);
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) =>
        c.id === citizenId
          ? {
              ...c,
              installedApps: nextApps,
              ...(appId === 'mdt' ? { mdtInstalled: false } : {}),
            }
          : c
      ),
    }));
    runCloudOp(
      fsUpdateCitizen(citizenId, {
        installedApps: nextApps,
        ...(appId === 'mdt' ? { mdtInstalled: false } : {}),
      }),
      'تعذر إزالة التطبيق في السحابة.'
    );
    if (activePhoneApp === appId) {
      setActivePhoneApp('home');
    }
    addToast('info', 'تمت إزالة التطبيق من الشاشة الرئيسية (يمكنك إعادة تثبيته من المتجر).');
  };

  const handleSavePhoneAvatar = (avatarUrl: string) => {
    const cleanUrl = avatarUrl.trim();
    if (phoneSession?.kind === 'admin') {
      const nextSettings: SystemSettings = { ...db.settings, adminAvatarUrl: cleanUrl };
      mutateDb((prev) => ({ ...prev, settings: nextSettings }));
      runCloudOp(fsUpdateSettings(nextSettings), 'تعذر تحديث الصورة الشخصية في السحابة.');
      addToast('success', 'تم تحديث الصورة الشخصية للمسؤول بنجاح.');
      return;
    }
    if (!currentPhoneCitizen) return;
    const citizenId = currentPhoneCitizen.id;
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) =>
        c.id === citizenId ? { ...c, avatarUrl: cleanUrl } : c
      ),
    }));
    runCloudOp(
      fsUpdateCitizen(citizenId, { avatarUrl: cleanUrl }),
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
      mutateDb((prev) => ({ ...prev, settings: nextSettings }));
      runCloudOp(fsUpdateSettings(nextSettings), 'تعذر تحديث المظهر في السحابة.');
      addToast('success', 'تم تطبيق المظهر الجديد على هاتفك.');
      return;
    }
    if (!currentPhoneCitizen) return;
    const citizenId = currentPhoneCitizen.id;
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) =>
        c.id === citizenId ? { ...c, wallpaperId } : c
      ),
    }));
    runCloudOp(
      fsUpdateCitizen(citizenId, { wallpaperId }),
      'تعذر حفظ المظهر في السحابة.'
    );
    addToast('success', 'تم تطبيق المظهر الجديد على هاتفك.');
  };

  const handleSavePhoneTimeFormat = (format: PhoneTimeFormat) => {
    setPhoneTimeFormat(format);
    savePhoneTimeFormat(format);
    const isEn =
      phoneSession?.kind === 'admin'
        ? db.settings.adminPhoneLanguage === 'en'
        : currentPhoneCitizen?.phoneLanguage === 'en';
    addToast(
      'success',
      isEn
        ? `Clock set to ${format === '12h' ? '12-hour' : '24-hour'} format.`
        : `تم ضبط الساعة على نظام ${format === '12h' ? '12 ساعة' : '24 ساعة'}.`
    );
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
      mutateDb((prev) => ({
        ...prev,
        [col]: [newProfile, ...prev[col]],
      }));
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
    mutateDb((prev) => ({
      ...prev,
      [col]: prev[col].map((p) => (p.id === updatedProfile.id ? updatedProfile : p)),
    }));
    runCloudOp(fsSaveSocialProfile(col, updatedProfile, false), 'تعذر تحديث الملف الشخصي.');
    addToast('success', 'تم تحديث بيانات حسابك بنجاح.');
    return null;
  };

  const handleCreateTweet = (
    authorId: string,
    content: string,
    imageUrl?: string
  ): string | null => {
    const restrictedErr = getCitizenRestrictionError();
    if (restrictedErr) {
      addToast('error', restrictedErr);
      return restrictedErr;
    }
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
    mutateDb((prev) => ({ ...prev, tweets: [tweet, ...prev.tweets] }));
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
    const commentIds = db.tweetComments.filter((c) => c.targetId === tweetId).map((c) => c.id);
    mutateDb((prev) => ({
      ...prev,
      tweets: prev.tweets.filter((t) => t.id !== tweetId),
      tweetLikes: prev.tweetLikes.filter((l) => l.targetId !== tweetId),
      tweetComments: prev.tweetComments.filter((c) => c.targetId !== tweetId),
    }));
    runCloudOp(fsDeleteTweet(tweetId, likeIds, commentIds), 'تعذر حذف التغريدة.');
    addToast('warning', 'تم حذف التغريدة.');
  };

  const handleToggleTweetLike = (tweetId: string, userId: string) => {
    const likeId = `${tweetId}__${userId}`;
    const existing = db.tweetLikes.some(
      (l) => l.targetId === tweetId && l.userId === userId
    );
    const likeDoc = {
      id: likeId,
      targetId: tweetId,
      userId,
      createdAt: new Date().toISOString(),
    };
    mutateDb((prev) => ({
      ...prev,
      tweetLikes: existing
        ? prev.tweetLikes.filter((l) => !(l.targetId === tweetId && l.userId === userId))
        : [likeDoc, ...prev.tweetLikes],
    }));
    runCloudOp(
      fsToggleSocialLike('tweetLikes', likeDoc, existing),
      'تعذر تحديث الإعجاب.'
    );
  };

  const handleCreateTweetComment = (
    tweetId: string,
    authorProfileId: string,
    content: string
  ): string | null => {
    const identity = getPhoneSocialIdentity();
    if (!identity) return 'يجب تسجيل الدخول أولاً.';
    const author = db.taghreedaProfiles.find((p) => p.id === authorProfileId);
    if (!author || author.ownerId !== identity.ownerId) {
      return 'حساب التعليق غير صالح.';
    }
    const clean = content.trim();
    if (!clean) return 'اكتب نص التعليق أولاً.';
    const comment: SocialComment = {
      id: generateId('twc'),
      targetId: tweetId,
      authorProfileId,
      content: clean.slice(0, 280),
      createdAt: new Date().toISOString(),
    };
    mutateDb((prev) => ({ ...prev, tweetComments: [...prev.tweetComments, comment] }));
    runCloudOp(fsCreateSocialComment('tweetComments', comment), 'تعذر نشر التعليق في السحابة.');
    return null;
  };

  const handleDeleteTweetComment = (commentId: string) => {
    const identity = getPhoneSocialIdentity();
    const comment = db.tweetComments.find((c) => c.id === commentId);
    if (!comment) return;
    const tweet = db.tweets.find((t) => t.id === comment.targetId);
    const commentAuthor = db.taghreedaProfiles.find((p) => p.id === comment.authorProfileId);
    const tweetAuthor = tweet ? db.taghreedaProfiles.find((p) => p.id === tweet.authorId) : null;
    const canDelete =
      phoneSession?.kind === 'admin' ||
      (identity && commentAuthor?.ownerId === identity.ownerId) ||
      (identity && tweetAuthor?.ownerId === identity.ownerId);
    if (!canDelete) return;
    mutateDb((prev) => ({
      ...prev,
      tweetComments: prev.tweetComments.filter((c) => c.id !== commentId),
    }));
    runCloudOp(fsDeleteSocialComment('tweetComments', commentId), 'تعذر حذف التعليق.');
  };

  const handleToggleTaghreedaFollow = (followerId: string, targetId: string) => {
    if (followerId === targetId) return;
    const followId = `${followerId}__${targetId}`;
    const existing = db.taghreedaFollows.some(
      (f) => f.followerId === followerId && f.targetId === targetId
    );
    const followDoc = {
      id: followId,
      followerId,
      targetId,
      createdAt: new Date().toISOString(),
    };
    mutateDb((prev) => ({
      ...prev,
      taghreedaFollows: existing
        ? prev.taghreedaFollows.filter(
            (f) => !(f.followerId === followerId && f.targetId === targetId)
          )
        : [followDoc, ...prev.taghreedaFollows],
    }));
    runCloudOp(
      fsToggleSocialFollow('taghreedaFollows', followDoc, existing),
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
    const restrictedErr = getCitizenRestrictionError();
    if (restrictedErr) {
      addToast('error', restrictedErr);
      return restrictedErr;
    }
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
        mutateDb((prev) => ({
          ...prev,
          tikbookVideos: [video, ...prev.tikbookVideos],
        }));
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
      mutateDb((prev) => ({
        ...prev,
        tikbookVideos: [video, ...prev.tikbookVideos],
      }));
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
    const commentIds = db.tikbookComments
      .filter((c) => c.targetId === videoId)
      .map((c) => c.id);
    const commentLikeIds = db.tikbookCommentLikes
      .filter((l) => commentIds.includes(l.targetId))
      .map((l) => l.id);
    mutateDb((prev) => ({
      ...prev,
      tikbookVideos: prev.tikbookVideos.filter((v) => v.id !== videoId),
      tikbookLikes: prev.tikbookLikes.filter((l) => l.targetId !== videoId),
      tikbookComments: prev.tikbookComments.filter((c) => c.targetId !== videoId),
      tikbookCommentLikes: prev.tikbookCommentLikes.filter((l) => !commentIds.includes(l.targetId)),
    }));
    runCloudOp(
      fsDeleteTikbookVideo(videoId, likeIds, target.videoUrl, commentIds, commentLikeIds),
      'تعذر حذف المقطع.'
    );
    addToast('warning', 'تم حذف مقطع الفيديو.');
  };

  const handleToggleTikbookLike = (videoId: string, userId: string) => {
    const likeId = `${videoId}__${userId}`;
    const existing = db.tikbookLikes.some(
      (l) => l.targetId === videoId && l.userId === userId
    );
    const likeDoc = {
      id: likeId,
      targetId: videoId,
      userId,
      createdAt: new Date().toISOString(),
    };
    mutateDb((prev) => ({
      ...prev,
      tikbookLikes: existing
        ? prev.tikbookLikes.filter((l) => !(l.targetId === videoId && l.userId === userId))
        : [likeDoc, ...prev.tikbookLikes],
    }));
    runCloudOp(
      fsToggleSocialLike('tikbookLikes', likeDoc, existing),
      'تعذر تحديث الإعجاب.'
    );
  };

  const handleCreateTikbookComment = (
    videoId: string,
    authorProfileId: string,
    content: string
  ): string | null => {
    const identity = getPhoneSocialIdentity();
    if (!identity) return 'يجب تسجيل الدخول أولاً.';
    const author = db.tikbookProfiles.find((p) => p.id === authorProfileId);
    const isAdminActor =
      phoneSession?.kind === 'admin' &&
      authorProfileId === (phoneAdminAccount?.id ?? 'acc-admin');
    if (!isAdminActor && (!author || author.ownerId !== identity.ownerId)) {
      return 'حساب التعليق غير صالح.';
    }
    const clean = content.trim();
    if (!clean) return 'اكتب نص التعليق أولاً.';
    const comment: SocialComment = {
      id: generateId('tkc'),
      targetId: videoId,
      authorProfileId,
      content: clean.slice(0, 280),
      createdAt: new Date().toISOString(),
    };
    mutateDb((prev) => ({ ...prev, tikbookComments: [...prev.tikbookComments, comment] }));
    runCloudOp(fsCreateSocialComment('tikbookComments', comment), 'تعذر نشر التعليق في السحابة.');
    return null;
  };

  const handleDeleteTikbookComment = (commentId: string) => {
    const identity = getPhoneSocialIdentity();
    const comment = db.tikbookComments.find((c) => c.id === commentId);
    if (!comment) return;
    const video = db.tikbookVideos.find((v) => v.id === comment.targetId);
    const commentAuthor = db.tikbookProfiles.find((p) => p.id === comment.authorProfileId);
    const videoAuthor = video ? db.tikbookProfiles.find((p) => p.id === video.authorId) : null;
    const canDelete =
      phoneSession?.kind === 'admin' ||
      (identity && commentAuthor?.ownerId === identity.ownerId) ||
      (identity && videoAuthor?.ownerId === identity.ownerId);
    if (!canDelete) return;
    const commentLikeIds = db.tikbookCommentLikes
      .filter((l) => l.targetId === commentId)
      .map((l) => l.id);
    mutateDb((prev) => ({
      ...prev,
      tikbookComments: prev.tikbookComments.filter((c) => c.id !== commentId),
      tikbookCommentLikes: prev.tikbookCommentLikes.filter((l) => l.targetId !== commentId),
    }));
    runCloudOp(
      fsDeleteSocialComment('tikbookComments', commentId, commentLikeIds),
      'تعذر حذف التعليق.'
    );
  };

  const handleToggleTikbookCommentLike = (commentId: string, userId: string) => {
    const likeId = `${commentId}__${userId}`;
    const existing = db.tikbookCommentLikes.some(
      (l) => l.targetId === commentId && l.userId === userId
    );
    const likeDoc = {
      id: likeId,
      targetId: commentId,
      userId,
      createdAt: new Date().toISOString(),
    };
    mutateDb((prev) => ({
      ...prev,
      tikbookCommentLikes: existing
        ? prev.tikbookCommentLikes.filter(
            (l) => !(l.targetId === commentId && l.userId === userId)
          )
        : [likeDoc, ...prev.tikbookCommentLikes],
    }));
    runCloudOp(
      fsToggleSocialLike('tikbookCommentLikes', likeDoc, existing),
      'تعذر تحديث الإعجاب بالتعليق.'
    );
  };

  const handleToggleTikbookFollow = (followerId: string, targetId: string) => {
    if (followerId === targetId) return;
    const followId = `${followerId}__${targetId}`;
    const existing = db.tikbookFollows.some(
      (f) => f.followerId === followerId && f.targetId === targetId
    );
    const followDoc = {
      id: followId,
      followerId,
      targetId,
      createdAt: new Date().toISOString(),
    };
    mutateDb((prev) => ({
      ...prev,
      tikbookFollows: existing
        ? prev.tikbookFollows.filter(
            (f) => !(f.followerId === followerId && f.targetId === targetId)
          )
        : [followDoc, ...prev.tikbookFollows],
    }));
    runCloudOp(
      fsToggleSocialFollow('tikbookFollows', followDoc, existing),
      'تعذر تحديث المتابعة.'
    );
  };

  const handleAdminVerifySocialProfile = (
    platform: 'taghreeda' | 'tikbook',
    profileId: string,
    verified: boolean
  ) => {
    if (phoneSession?.kind !== 'admin') return;
    const col = platform === 'taghreeda' ? 'taghreedaProfiles' : 'tikbookProfiles';
    const profiles =
      platform === 'taghreeda' ? db.taghreedaProfiles : db.tikbookProfiles;
    const target = profiles.find((p) => p.id === profileId);
    const log = makeLog(
      verified ? 'توثيق حساب اجتماعي' : 'إلغاء توثيق حساب اجتماعي',
      `${platform === 'taghreeda' ? 'تغريدة' : 'التيك بوك'}: @${target?.username ?? profileId}`,
      phoneAdminAccount
    );
    mutateDb((prev) => ({
      ...prev,
      [col]: prev[col].map((p) => (p.id === profileId ? { ...p, verified } : p)),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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

  // ==================== TIKBOOK LIVE STREAMS & SUPPORT LEDGER ====================

  const handleStartLiveStream = async (payload: {
    profile: SocialProfile;
    title: string;
    characterId: TikbookLiveCharacterId;
    backdropId: TikbookLiveBackdropId;
  }): Promise<{ stream?: TikbookLiveStream; error?: string }> => {
    const identity = getPhoneSocialIdentity();
    if (!identity) return { error: 'يجب تسجيل الدخول أولاً.' };
    if (payload.profile.ownerId !== identity.ownerId) {
      return { error: 'قناة التيك بوك غير صالحة.' };
    }
    const existingActiveStream = filterActiveTikbookStreams(db.tikbookLiveStreams).find(
      (s) => s.broadcasterOwnerId === identity.ownerId
    );
    if (existingActiveStream) {
      const warnMsg =
        'لديك بث مباشر نشط بالفعل، لا يمكنك فتح أكثر من بث في نفس الوقت.';
      addToast('warning', warnMsg);
      return { stream: existingActiveStream, error: warnMsg };
    }
    const activeBan = db.tikbookLiveBans.find((b) => b.ownerId === identity.ownerId);
    if (activeBan) {
      return { error: `تم حظر حسابك من البث المباشر: ${activeBan.reason}` };
    }
    const cleanTitle = payload.title.trim();
    if (!cleanTitle) return { error: 'يرجى كتابة عنوان البث.' };

    const nowIso = new Date().toISOString();
    const stream: TikbookLiveStream = {
      id: generateId('live'),
      broadcasterProfileId: payload.profile.id,
      broadcasterOwnerId: identity.ownerId,
      broadcasterOwnerType: identity.ownerType,
      broadcasterName: payload.profile.displayName,
      broadcasterUsername: payload.profile.username,
      broadcasterNationalId: identity.nationalId,
      title: cleanTitle.slice(0, 120),
      characterId: payload.characterId,
      backdropId: payload.backdropId,
      status: 'live',
      currentSpeech: '',
      currentSpeechAt: '',
      likesCount: 0,
      giftsCount: 0,
      totalGiftsValue: 0,
      startedAt: nowIso,
    };
    try {
      await fsStartTikbookLiveStream(stream);
      mutateDb((prev) => ({
        ...prev,
        tikbookLiveStreams: mergeDocsById(prev.tikbookLiveStreams, [stream]),
      }));
      addToast('success', 'تم بدء البث المباشر بنجاح!');
      return { stream };
    } catch {
      return { error: 'تعذر بدء البث المباشر في السحابة.' };
    }
  };

  const getPkPartnerStreamId = (s: TikbookLiveStream): string | undefined => {
    if (!s.pkHostStreamId || !s.pkOpponentStreamId) return undefined;
    const candidateId = s.id === s.pkHostStreamId ? s.pkOpponentStreamId : s.pkHostStreamId;
    if (!candidateId || candidateId === s.id || candidateId.startsWith('pk-chat-')) return undefined;
    const partner = db.tikbookLiveStreams.find((st) => st.id === candidateId);
    return partner && partner.status === 'live' ? candidateId : undefined;
  };

  const buildLiveEndPkCleanup = (stream: TikbookLiveStream) => {
    const partnerStreamId = stream.pkActive ? getPkPartnerStreamId(stream) : undefined;
    const h = stream.pkHostScore ?? 0;
    const o = stream.pkOpponentScore ?? 0;
    const winner: 'host' | 'opponent' | 'draw' | undefined = partnerStreamId
      ? h > o
        ? 'host'
        : o > h
          ? 'opponent'
          : 'draw'
      : undefined;
    const clearTargetStreamId =
      stream.pkInviteStatus === 'sent' && stream.pkInviteTargetStreamId
        ? stream.pkInviteTargetStreamId
        : undefined;
    const clearFromStreamId =
      stream.pkInviteStatus === 'received' && stream.pkInviteFromStreamId
        ? stream.pkInviteFromStreamId
        : undefined;
    if (!partnerStreamId && !clearTargetStreamId && !clearFromStreamId) return undefined;
    return { partnerStreamId, winner, clearTargetStreamId, clearFromStreamId };
  };

  const applyLocalEndLiveStream = (
    streamId: string,
    reason: 'owner_ended' | 'admin_stopped',
    endedAt: string,
    sysMsg: TikbookLiveMessage,
    pkCleanup?: {
      partnerStreamId?: string;
      winner?: 'host' | 'opponent' | 'draw';
      clearTargetStreamId?: string;
      clearFromStreamId?: string;
    },
    log?: OperationLog
  ) => {
    markLiveStreamTombstoned(streamId, reason, endedAt);
    mutateDb((prev) => ({
      ...prev,
      tikbookLiveStreams: prev.tikbookLiveStreams.map((s) => {
        if (s.id === streamId) {
          return {
            ...s,
            status: 'ended' as const,
            endedAt,
            endedReason: reason,
            pkActive: false,
            pkInviteStatus: 'none' as const,
          };
        }
        if (pkCleanup?.partnerStreamId && s.id === pkCleanup.partnerStreamId) {
          return {
            ...s,
            pkActive: false,
            pkWinner: pkCleanup.winner,
            pkEndsAt: endedAt,
            pkInviteStatus: 'none' as const,
          };
        }
        if (
          (pkCleanup?.clearTargetStreamId && s.id === pkCleanup.clearTargetStreamId) ||
          (pkCleanup?.clearFromStreamId && s.id === pkCleanup.clearFromStreamId)
        ) {
          return {
            ...s,
            pkInviteStatus: 'none' as const,
          };
        }
        return s;
      }),
      tikbookLiveMessages: [sysMsg, ...prev.tikbookLiveMessages].slice(0, 60),
      ...(log ? { logs: [log, ...prev.logs].slice(0, 250) } : {}),
    }));
  };

  const handleEndLiveStream = (streamId: string) => {
    const identity = getPhoneSocialIdentity();
    const stream = db.tikbookLiveStreams.find((s) => s.id === streamId);
    if (!stream || stream.status === 'ended') return;
    if (
      phoneSession?.kind !== 'admin' &&
      (!identity || stream.broadcasterOwnerId !== identity.ownerId)
    ) {
      return;
    }
    const nowIso = new Date().toISOString();
    const pkCleanup = buildLiveEndPkCleanup(stream);
    const sysMsg: TikbookLiveMessage = {
      id: generateId('lmsg'),
      streamId,
      senderOwnerId: identity?.ownerId ?? 'system',
      senderName: stream.broadcasterName,
      senderNationalId: stream.broadcasterNationalId,
      kind: 'system',
      text: 'أنهى المذيع البث المباشر.',
      createdAt: nowIso,
    };

    // Optimistic local end + tombstone so UI closes immediately even if quota exhausted
    applyLocalEndLiveStream(streamId, 'owner_ended', nowIso, sysMsg, pkCleanup);

    fsEndTikbookLiveStream(
      streamId,
      'owner_ended',
      nowIso,
      sysMsg,
      undefined,
      pkCleanup
    ).catch((err) => {
      if (isFirestoreQuotaError(err) || isFirestoreOfflineError(err)) {
        enqueuePendingCleanup({
          kind: 'end_live_stream',
          streamId,
          reason: 'owner_ended',
          endedAt: nowIso,
          sysMsg,
          pkCleanup,
        });
        return;
      }
      console.error('[handleEndLiveStream]', err);
      addToast('error', 'تعذر إنهاء البث المباشر في السحابة.');
    });
  };

  const handleSendLiveSpeech = async (streamId: string, text: string): Promise<string | null> => {
    const identity = getPhoneSocialIdentity();
    if (!identity) return 'يجب تسجيل الدخول أولاً.';
    const stream = db.tikbookLiveStreams.find((s) => s.id === streamId);
    if (!stream || stream.status !== 'live') return 'البث غير نشط حالياً.';
    const isHostSpeaker = stream.broadcasterOwnerId === identity.ownerId;
    const isOpponentSpeaker = Boolean(
      stream.pkActive && stream.pkOpponentOwnerId === identity.ownerId
    );
    if (!isHostSpeaker && !isOpponentSpeaker) {
      return 'فقط المذيع أو الضيف المشارك في الجولة يمكنه التحدث فوق شخصيته.';
    }
    const speakerSide: 'host' | 'opponent' = isOpponentSpeaker ? 'opponent' : 'host';
    const cooldownKey = `${streamId}__${identity.ownerId}`;
    const now = Date.now();
    const lastSent = lastSpeechSentAtRef.current[cooldownKey] ?? 0;
    if (now - lastSent < 4000) {
      const waitSec = Math.ceil((4000 - (now - lastSent)) / 1000);
      return `يرجى الانتظار ${waitSec} ثوانٍ قبل إرسال حديث جديد.`;
    }
    const cleanText = text.trim().slice(0, 140);
    if (!cleanText) return 'اكتب نص الحديث أولاً.';

    lastSpeechSentAtRef.current[cooldownKey] = now;
    const speakerProfile = db.tikbookProfiles.find((p) => p.ownerId === identity.ownerId);
    const speakerName = isOpponentSpeaker
      ? stream.pkOpponentName ||
        speakerProfile?.displayName ||
        (currentPhoneCitizen ? getCitizenFullName(currentPhoneCitizen) : phoneAdminAccount?.fullName ?? 'الضيف')
      : stream.broadcasterName;
    const speechIso = new Date(now).toISOString();
    const speechLog: TikbookLiveSpeechLog = {
      id: generateId('lslog'),
      streamId: stream.id,
      streamTitle: stream.title,
      broadcasterOwnerId: identity.ownerId,
      broadcasterName: speakerName,
      broadcasterNationalId: identity.nationalId,
      text: cleanText,
      createdAt: speechIso,
    };
    try {
      await fsSendTikbookLiveSpeech(streamId, cleanText, speechLog, speakerSide);
      mutateDb((prev) => ({
        ...prev,
        tikbookLiveStreams: prev.tikbookLiveStreams.map((s) =>
          s.id === streamId
            ? speakerSide === 'opponent'
              ? { ...s, pkOpponentSpeech: cleanText, pkOpponentSpeechAt: speechIso }
              : { ...s, currentSpeech: cleanText, currentSpeechAt: speechIso }
            : s
        ),
        tikbookLiveSpeechLogs: [speechLog, ...prev.tikbookLiveSpeechLogs].slice(0, 100),
      }));
      return null;
    } catch {
      return 'تعذر إرسال حديث الشخصية إلى السحابة.';
    }
  };

  const handleSendLiveChatMessage = async (
    streamId: string,
    text: string
  ): Promise<string | null> => {
    const identity = getPhoneSocialIdentity();
    if (!identity) return 'يجب تسجيل الدخول أولاً.';
    const stream = db.tikbookLiveStreams.find((s) => s.id === streamId);
    if (!stream || stream.status !== 'live') return 'البث قد انتهى.';
    const cleanText = text.trim().slice(0, 160);
    if (!cleanText) return 'اكتب رسالة أولاً.';

    const senderProfile = db.tikbookProfiles.find((p) => p.ownerId === identity.ownerId);
    const senderName =
      senderProfile?.displayName ??
      (currentPhoneCitizen
        ? getCitizenFullName(currentPhoneCitizen)
        : phoneAdminAccount?.fullName ?? 'المشاهد');

    const msg: TikbookLiveMessage = {
      id: generateId('lmsg'),
      streamId,
      senderOwnerId: identity.ownerId,
      senderName,
      senderNationalId: identity.nationalId,
      kind: 'chat',
      text: cleanText,
      createdAt: new Date().toISOString(),
    };
    try {
      await fsSendTikbookLiveChatMessage(msg);
      mutateDb((prev) => ({
        ...prev,
        tikbookLiveMessages: mergeDocsById(prev.tikbookLiveMessages, [msg]),
      }));
      return null;
    } catch {
      return 'تعذر إرسال الرسالة في البث.';
    }
  };

  const handleTapLiveLike = (
    streamId: string,
    delta: number,
    pkTargetSide?: 'host' | 'opponent'
  ) => {
    if (delta <= 0) return;
    const stream = db.tikbookLiveStreams.find((s) => s.id === streamId);
    if (!stream || stream.status !== 'live') return;
    const isPk = Boolean(stream.pkActive && pkTargetSide);
    const mult = stream.pkMultiplier === 2 || stream.pkMultiplier === 3 || stream.pkMultiplier === 5
      ? stream.pkMultiplier
      : 1;
    const partnerStreamId = isPk ? getPkPartnerStreamId(stream) : undefined;
    const scoreDelta = delta * mult;
    mutateDb((prev) => ({
      ...prev,
      tikbookLiveStreams: prev.tikbookLiveStreams.map((s) => {
        if (s.id !== streamId && s.id !== partnerStreamId) return s;
        return {
          ...s,
          likesCount: s.id === streamId ? (s.likesCount ?? 0) + delta : s.likesCount,
          ...(isPk && pkTargetSide === 'host'
            ? { pkHostScore: (s.pkHostScore ?? 0) + scoreDelta }
            : {}),
          ...(isPk && pkTargetSide === 'opponent'
            ? { pkOpponentScore: (s.pkOpponentScore ?? 0) + scoreDelta }
            : {}),
        };
      }),
    }));
    fsIncrementTikbookLiveLikes(
      streamId,
      delta,
      isPk ? pkTargetSide : undefined,
      isPk ? mult : undefined,
      partnerStreamId
    ).catch((err) => {
      if (!isFirestoreQuotaError(err) && !isFirestoreOfflineError(err)) {
        console.error('[handleTapLiveLike]', err);
      }
    });
  };

  const handleSendLiveGift = async (
    streamId: string,
    giftId: TikbookLiveGiftId,
    pkTargetSide?: 'host' | 'opponent'
  ): Promise<string | null> => {
    if (!currentPhoneCitizen) {
      return 'إرسال الهدايا متاح من حسابات المواطنين المرتبطة بالبنك الوطني.';
    }
    const stream = db.tikbookLiveStreams.find((s) => s.id === streamId);
    if (!stream || stream.status !== 'live') return 'البث غير نشط حالياً.';
    const gift = TIKBOOK_LIVE_GIFTS.find((g) => g.id === giftId);
    if (!gift) return 'الهدية المحددة غير صالحة.';
    const balance = currentPhoneCitizen.balance ?? 0;
    if (balance < gift.price) {
      return `رصيدك البنكي (${balance}$) غير كافٍ لإرسال ${gift.name}.`;
    }

    const isPk = Boolean(stream.pkActive && pkTargetSide);
    const resolvedSide: 'host' | 'opponent' = pkTargetSide === 'opponent' ? 'opponent' : 'host';
    const recipientOwnerId = isPk
      ? resolvedSide === 'opponent'
        ? stream.pkOpponentOwnerId || ''
        : stream.pkHostOwnerId || stream.broadcasterOwnerId
      : stream.broadcasterOwnerId;

    if (!recipientOwnerId || recipientOwnerId === currentPhoneCitizen.id) {
      return 'لا يمكنك إرسال هدية دعم مالية لنفسك.';
    }
    if (!isPk && stream.broadcasterOwnerId === currentPhoneCitizen.id) {
      return 'لا يمكنك إرسال هدية لنفسك داخل بثك المباشر.';
    }

    const supporterName = getCitizenFullName(currentPhoneCitizen);
    const nowIso = new Date().toISOString();
    const recipientCitizen = db.citizens.find((c) => c.id === recipientOwnerId) ?? null;

    const mult =
      stream.pkMultiplier === 2 || stream.pkMultiplier === 3 || stream.pkMultiplier === 5
        ? stream.pkMultiplier
        : 1;
    const pkPointsDelta = isPk ? gift.price * mult : undefined;
    const partnerStreamId = isPk ? getPkPartnerStreamId(stream) : undefined;
    const supportedLabel = isPk
      ? resolvedSide === 'host'
        ? stream.pkHostName || stream.broadcasterName
        : stream.pkOpponentName || (recipientCitizen ? getCitizenFullName(recipientCitizen) : 'المنافس')
      : stream.broadcasterName;
    const recipientNationalId = recipientCitizen?.nationalId ?? stream.broadcasterNationalId;

    const liveMessage: TikbookLiveMessage = {
      id: generateId('lmsg'),
      streamId: stream.id,
      senderOwnerId: currentPhoneCitizen.id,
      senderName: supporterName,
      senderNationalId: currentPhoneCitizen.nationalId,
      kind: 'gift',
      text: isPk
        ? `أرسل هدية ${gift.name} (${gift.price}$) ← ${supportedLabel} (+${pkPointsDelta} نقطة)`
        : `أرسل هدية ${gift.name} (${gift.price}$)`,
      giftId: gift.id,
      giftName: gift.name,
      giftAmount: gift.price,
      createdAt: nowIso,
    };

    const giftRecord: TikbookLiveGiftRecord = {
      id: generateId('lgift'),
      streamId: stream.id,
      streamTitle: stream.title,
      supporterCitizenId: currentPhoneCitizen.id,
      supporterName,
      supporterNationalId: currentPhoneCitizen.nationalId,
      broadcasterOwnerId: recipientOwnerId,
      broadcasterName: supportedLabel,
      broadcasterNationalId: recipientNationalId,
      giftId: gift.id,
      giftName: gift.name,
      amount: gift.price,
      createdAt: nowIso,
    };

    const bankTx: BankTransaction | null = recipientCitizen
      ? {
          id: generateId('tx'),
          fromCitizenId: currentPhoneCitizen.id,
          fromName: supporterName,
          fromNationalId: currentPhoneCitizen.nationalId,
          toCitizenId: recipientCitizen.id,
          toName: getCitizenFullName(recipientCitizen),
          toNationalId: recipientCitizen.nationalId,
          amount: gift.price,
          reason: `هدية بث تيك بوك (${gift.name}) — ${supportedLabel}`,
          type: 'transfer',
          createdAt: nowIso,
        }
      : null;

    try {
      await fsSendTikbookLiveGift({
        streamId: stream.id,
        pkPartnerStreamId: partnerStreamId,
        supporterCitizenId: currentPhoneCitizen.id,
        broadcasterCitizenId: recipientCitizen?.id ?? null,
        giftAmount: gift.price,
        liveMessage,
        giftRecord,
        bankTx,
        pkTargetSide: isPk ? resolvedSide : undefined,
        pkPointsDelta,
      });
      const supporterId = currentPhoneCitizen.id;
      const recipientId = recipientCitizen?.id ?? null;
      mutateDb((prev) => ({
        ...prev,
        citizens: prev.citizens.map((c) => {
          if (c.id === supporterId) {
            return { ...c, balance: Math.max(0, (c.balance ?? 0) - gift.price) };
          }
          if (recipientId && c.id === recipientId) {
            return { ...c, balance: (c.balance ?? 0) + gift.price };
          }
          return c;
        }),
        tikbookLiveStreams: prev.tikbookLiveStreams.map((s) => {
          if (s.id !== stream.id && s.id !== partnerStreamId) return s;
          return {
            ...s,
            ...(s.id === stream.id
              ? {
                  giftsCount: (s.giftsCount ?? 0) + 1,
                  totalGiftsValue: (s.totalGiftsValue ?? 0) + gift.price,
                }
              : {}),
            ...(isPk && pkPointsDelta
              ? resolvedSide === 'host'
                ? { pkHostScore: (s.pkHostScore ?? 0) + pkPointsDelta }
                : { pkOpponentScore: (s.pkOpponentScore ?? 0) + pkPointsDelta }
              : {}),
          };
        }),
        tikbookLiveMessages: mergeDocsById(prev.tikbookLiveMessages, [liveMessage]),
        tikbookLiveGiftRecords: [giftRecord, ...prev.tikbookLiveGiftRecords],
        bankTransactions: bankTx ? [bankTx, ...prev.bankTransactions] : prev.bankTransactions,
      }));
      addToast(
        'success',
        `تم إرسال ${gift.emoji} ${gift.name} لدعم ${isPk ? supportedLabel : stream.broadcasterName}!`
      );
      return null;
    } catch {
      return 'تعذر إتمام إرسال الهدية في السحابة.';
    }
  };

  const handleSendLivePkInvite = async (
    streamId: string,
    payload: {
      targetOwnerId: string;
      targetName: string;
      targetCharacterId: TikbookLiveCharacterId;
      targetStreamId?: string;
      durationSec: 60 | 180 | 300 | 600;
    }
  ): Promise<string | null> => {
    const cleanStreamId = (streamId ?? '').trim();
    const cleanTargetOwnerId = (payload.targetOwnerId ?? '').trim();
    if (!cleanStreamId || cleanStreamId.includes('/')) {
      return 'معرّف البث المباشر غير صالح.';
    }
    const identity = getPhoneSocialIdentity();
    if (!identity || !identity.ownerId.trim()) return 'يجب تسجيل الدخول أولاً.';
    const stream = db.tikbookLiveStreams.find((s) => s.id === cleanStreamId);
    if (!stream || stream.status !== 'live') return 'بثك المباشر غير نشط حالياً.';
    if (stream.broadcasterOwnerId !== identity.ownerId) {
      return 'فقط صاحب البث يمكنه إرسال دعوة جولة.';
    }
    if (stream.pkActive) return 'توجد جولة تحدي نشطة حالياً في هذا البث.';
    if (!cleanTargetOwnerId || cleanTargetOwnerId === identity.ownerId.trim()) {
      return 'لا يمكنك إرسال دعوة جولة لنفسك؛ اختر شخصاً حقيقياً آخر.';
    }

    const cleanTargetStreamId = (payload.targetStreamId ?? '').trim();
    const resolvedTargetStream =
      cleanTargetStreamId && !cleanTargetStreamId.startsWith('pk-chat-')
        ? db.tikbookLiveStreams.find((s) => s.id === cleanTargetStreamId && s.status === 'live')
        : db.tikbookLiveStreams.find(
            (s) => s.status === 'live' && s.broadcasterOwnerId === cleanTargetOwnerId
          );

    if (
      resolvedTargetStream &&
      (resolvedTargetStream.pkActive ||
        resolvedTargetStream.pkInviteStatus === 'received' ||
        resolvedTargetStream.pkInviteStatus === 'sent')
    ) {
      return 'هذا المذيع مشغول حالياً بجولة أو دعوة تحدي أخرى.';
    }

    const safeTargetStreamId = (
      resolvedTargetStream?.id?.trim() ||
      (cleanTargetStreamId && !cleanTargetStreamId.includes('/') ? cleanTargetStreamId : '') ||
      `pk-chat-${cleanStreamId}-${cleanTargetOwnerId}`
    )
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 64);
    const targetHasLiveStream = Boolean(resolvedTargetStream?.id?.trim());

    try {
      await fsSendTikbookPkInvite({
        fromStreamId: stream.id,
        fromOwnerId: stream.broadcasterOwnerId,
        fromName: stream.broadcasterName,
        fromCharacterId: stream.characterId,
        targetStreamId: safeTargetStreamId,
        targetHasLiveStream,
        targetOwnerId: cleanTargetOwnerId,
        targetName: resolvedTargetStream?.broadcasterName ?? payload.targetName,
        targetCharacterId: resolvedTargetStream?.characterId ?? payload.targetCharacterId,
        durationSec: payload.durationSec,
      });
      const resolvedTargetName = resolvedTargetStream?.broadcasterName ?? payload.targetName;
      const resolvedTargetChar = resolvedTargetStream?.characterId ?? payload.targetCharacterId;
      mutateDb((prev) => ({
        ...prev,
        tikbookLiveStreams: prev.tikbookLiveStreams.map((s) => {
          if (s.id === stream.id) {
            return {
              ...s,
              pkInviteStatus: 'sent',
              pkInviteTargetStreamId: safeTargetStreamId,
              pkInviteTargetOwnerId: cleanTargetOwnerId,
              pkInviteTargetName: resolvedTargetName,
              pkInviteTargetCharacterId: resolvedTargetChar,
              pkDurationSec: payload.durationSec,
              pkWinner: '',
            };
          }
          if (targetHasLiveStream && s.id === safeTargetStreamId) {
            return {
              ...s,
              pkInviteStatus: 'received',
              pkInviteFromStreamId: stream.id,
              pkInviteFromOwnerId: stream.broadcasterOwnerId,
              pkInviteFromName: stream.broadcasterName,
              pkInviteFromCharacterId: stream.characterId,
              pkDurationSec: payload.durationSec,
              pkWinner: '',
            };
          }
          return s;
        }),
      }));
      addToast(
        'success',
        `تم إرسال دعوة جولة التحدي إلى ${resolvedTargetName}!`
      );
      return null;
    } catch (err) {
      console.error('[handleSendLivePkInvite] Failed to send PK invite', {
        functionName: 'handleSendLivePkInvite',
        streamId: cleanStreamId,
        targetStreamId: safeTargetStreamId,
        targetHasLiveStream,
        targetOwnerId: cleanTargetOwnerId,
        err,
      });
      const msg = err instanceof Error ? err.message : '';
      return msg && !msg.startsWith('{') ? msg : 'تعذر إرسال دعوة الجولة عبر السحابة.';
    }
  };

  const handleCancelLivePkInvite = async (streamId: string) => {
    const identity = getPhoneSocialIdentity();
    const stream = db.tikbookLiveStreams.find((s) => s.id === streamId);
    if (!stream || !identity || stream.broadcasterOwnerId !== identity.ownerId) return;
    const targetStreamId = stream.pkInviteTargetStreamId || '';
    mutateDb((prev) => ({
      ...prev,
      tikbookLiveStreams: prev.tikbookLiveStreams.map((s) => {
        if (s.id === stream.id) {
          return {
            ...s,
            pkInviteStatus: 'none',
            pkInviteTargetStreamId: '',
            pkInviteTargetOwnerId: '',
            pkInviteTargetName: '',
          };
        }
        if (targetStreamId && s.id === targetStreamId) {
          return {
            ...s,
            pkInviteStatus: 'none',
            pkInviteFromStreamId: '',
            pkInviteFromOwnerId: '',
            pkInviteFromName: '',
          };
        }
        return s;
      }),
    }));
    runCloudOp(
      fsCancelTikbookPkInvite({
        fromStreamId: stream.id,
        targetStreamId,
      }),
      'تعذر إلغاء دعوة التحدي.'
    );
  };

  const handleRespondLivePkInvite = async (
    streamId: string,
    accept: boolean,
    setupOptions?: {
      characterId?: TikbookLiveCharacterId;
      backdropId?: TikbookLiveBackdropId;
    }
  ): Promise<{ error?: string; hostStreamId?: string }> => {
    const cleanStreamId = (streamId ?? '').trim();
    if (!cleanStreamId || cleanStreamId.includes('/')) {
      return { error: 'معرّف البث الخاص بالدعوة غير صالح أو فارغ.' };
    }

    const identity = getPhoneSocialIdentity();
    if (!identity || !identity.ownerId.trim()) {
      return { error: 'يجب تسجيل الدخول أولاً.' };
    }

    const refStream = db.tikbookLiveStreams.find((s) => s.id === cleanStreamId);
    if (!refStream || refStream.status !== 'live') {
      return { error: 'لم تعد الدعوة أو البث متاحاً.' };
    }

    let hostStream: TikbookLiveStream | undefined;
    let opponentStream: TikbookLiveStream | undefined;

    if (
      refStream.pkInviteStatus === 'received' &&
      refStream.broadcasterOwnerId === identity.ownerId &&
      refStream.pkInviteFromStreamId?.trim() &&
      refStream.pkInviteFromOwnerId?.trim()
    ) {
      opponentStream = refStream;
      hostStream = db.tikbookLiveStreams.find(
        (s) => s.id === refStream.pkInviteFromStreamId?.trim()
      );
    } else if (
      refStream.pkInviteStatus === 'sent' &&
      refStream.pkInviteTargetOwnerId?.trim() === identity.ownerId.trim()
    ) {
      hostStream = refStream;
      opponentStream = db.tikbookLiveStreams.find(
        (s) =>
          s.status === 'live' &&
          s.id !== hostStream?.id &&
          s.broadcasterOwnerId === identity.ownerId
      );
    } else {
      return { error: 'لا توجد دعوة جولة نشطة موجهة لك حالياً.' };
    }

    if (!hostStream || hostStream.status !== 'live' || !hostStream.id.trim()) {
      const cleanupFromId =
        opponentStream?.pkInviteFromStreamId?.trim() || hostStream?.id?.trim() || '';
      if (cleanupFromId) {
        await fsCancelTikbookPkInvite({
          fromStreamId: cleanupFromId,
          targetStreamId: opponentStream?.id ?? '',
        }).catch(() => {});
      }
      return accept ? { error: 'البث المرسل للدعوة قد انتهى ولم يعد متاحاً.' } : {};
    }

    if (!hostStream.broadcasterOwnerId?.trim() || hostStream.broadcasterOwnerId === identity.ownerId) {
      return { error: 'بيانات المضيف غير صالحة لهذه الجولة.' };
    }

    const liveOpponentStream =
      opponentStream && opponentStream.status === 'live' ? opponentStream : undefined;
    const hasLiveOpponentStream = Boolean(liveOpponentStream?.id?.trim());
    const resolvedOpponentStreamId = (
      liveOpponentStream?.id?.trim() ||
      (hostStream.pkInviteTargetStreamId?.trim() &&
      hostStream.pkInviteTargetStreamId.trim() !== hostStream.id
        ? hostStream.pkInviteTargetStreamId.trim()
        : `pk-chat-${hostStream.id}-${identity.ownerId}`)
    )
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 64);

    const myDisplayName =
      db.tikbookProfiles.find((p) => p.ownerId === identity.ownerId)?.displayName ||
      liveOpponentStream?.broadcasterName ||
      hostStream.pkInviteTargetName ||
      (identity.ownerType === 'citizen' && currentPhoneCitizen
        ? `${currentPhoneCitizen.firstName} ${currentPhoneCitizen.secondName}`.trim()
        : phoneAdminAccount?.fullName) ||
      'مشارك';
    const myCharId: TikbookLiveCharacterId =
      setupOptions?.characterId ||
      liveOpponentStream?.characterId ||
      hostStream.pkInviteTargetCharacterId ||
      'suit';
    const myBackdropId: TikbookLiveBackdropId =
      setupOptions?.backdropId ||
      liveOpponentStream?.backdropId ||
      hostStream.backdropId ||
      'arena';

    const rawDuration = liveOpponentStream?.pkDurationSec ?? hostStream.pkDurationSec ?? 180;
    const safeDur = Math.max(60, Math.min(600, Math.round(rawDuration)));
    const durationMinutes = Math.max(1, Math.round(safeDur / 60));
    const nowMs = Date.now();
    const startedAt = new Date(nowMs).toISOString();
    const endsAt = new Date(nowMs + safeDur * 1000).toISOString();
    const matchId = generateId('pk');

    const hostSysMsg: TikbookLiveMessage = accept
      ? {
          id: generateId('lmsg'),
          streamId: hostStream.id,
          senderOwnerId: hostStream.broadcasterOwnerId,
          senderName: hostStream.broadcasterName,
          senderNationalId: hostStream.broadcasterNationalId,
          kind: 'system',
          text: `قبل ${myDisplayName} التحدي! بدأت الجولة المباشرة لمدة ${durationMinutes} دقيقة.`,
          createdAt: startedAt,
        }
      : {
          id: generateId('lmsg'),
          streamId: hostStream.id,
          senderOwnerId: identity.ownerId,
          senderName: myDisplayName,
          senderNationalId: identity.nationalId,
          kind: 'system',
          text: `اعتذر ${myDisplayName} عن قبول جولة التحدي.`,
          createdAt: startedAt,
        };

    const opponentSysMsg: TikbookLiveMessage | undefined =
      accept && liveOpponentStream
        ? {
            id: generateId('lmsg'),
            streamId: liveOpponentStream.id,
            senderOwnerId: liveOpponentStream.broadcasterOwnerId,
            senderName: liveOpponentStream.broadcasterName,
            senderNationalId: liveOpponentStream.broadcasterNationalId,
            kind: 'system',
            text: `تم دمج البث والانتقال إلى جولة التحدي المباشرة مع ${hostStream.broadcasterName}!`,
            createdAt: startedAt,
          }
        : undefined;

    try {
      await fsRespondTikbookPkInvite({
        accept,
        matchId,
        hostStreamId: hostStream.id,
        hostOwnerId: hostStream.broadcasterOwnerId,
        hostName: hostStream.broadcasterName,
        hostCharacterId: hostStream.characterId,
        opponentStreamId: resolvedOpponentStreamId,
        hasLiveOpponentStream,
        opponentOwnerId: identity.ownerId,
        opponentName: myDisplayName,
        opponentCharacterId: myCharId,
        opponentBackdropId: myBackdropId,
        durationSec: safeDur,
        startedAt,
        endsAt,
        hostSysMsg,
        ...(opponentSysMsg ? { opponentSysMsg } : {}),
      });
      if (accept && liveOpponentStream) {
        const viewersToMove = db.tikbookLiveViewers.filter(
          (v) => v.streamId === liveOpponentStream.id
        );
        fsMigrateTikbookLiveViewers(liveOpponentStream.id, hostStream.id, viewersToMove).catch(
          () => {}
        );
      }
      mutateDb((prev) => ({
        ...prev,
        tikbookLiveStreams: prev.tikbookLiveStreams.map((s) => {
          if (s.id === hostStream!.id) {
            if (!accept) {
              return {
                ...s,
                pkInviteStatus: 'none',
                pkInviteTargetStreamId: '',
                pkInviteTargetOwnerId: '',
                pkInviteTargetName: '',
              };
            }
            return {
              ...s,
              pkActive: true,
              pkMatchId: matchId,
              pkHostStreamId: hostStream!.id,
              pkHostOwnerId: hostStream!.broadcasterOwnerId,
              pkHostName: hostStream!.broadcasterName,
              pkHostCharacterId: hostStream!.characterId,
              pkOpponentStreamId: resolvedOpponentStreamId,
              pkOpponentOwnerId: identity.ownerId,
              pkOpponentName: myDisplayName,
              pkOpponentCharacterId: myCharId,
              pkOpponentBackdropId: myBackdropId,
              pkOpponentSpeech: '',
              pkOpponentSpeechAt: '',
              pkHostScore: 0,
              pkOpponentScore: 0,
              pkMultiplier: 1,
              pkDurationSec: safeDur,
              pkStartedAt: startedAt,
              pkEndsAt: endsAt,
              pkWinner: '',
              pkInviteStatus: 'none',
              pkInviteFromStreamId: '',
              pkInviteFromOwnerId: '',
              pkInviteFromName: '',
              pkInviteTargetStreamId: '',
              pkInviteTargetOwnerId: '',
              pkInviteTargetName: '',
            };
          }
          if (liveOpponentStream && s.id === liveOpponentStream.id) {
            if (!accept) {
              return {
                ...s,
                pkInviteStatus: 'none',
                pkInviteFromStreamId: '',
                pkInviteFromOwnerId: '',
                pkInviteFromName: '',
              };
            }
            return {
              ...s,
              status: 'ended',
              endedReason: 'pk_merged',
              endedAt: startedAt,
              pkRedirectStreamId: hostStream!.id,
              pkActive: false,
              pkInviteStatus: 'none',
              pkInviteFromStreamId: '',
              pkInviteFromOwnerId: '',
              pkInviteFromName: '',
              pkInviteTargetStreamId: '',
              pkInviteTargetOwnerId: '',
              pkInviteTargetName: '',
            };
          }
          return s;
        }),
        tikbookLiveMessages: mergeDocsById(
          prev.tikbookLiveMessages,
          [hostSysMsg, ...(opponentSysMsg ? [opponentSysMsg] : [])]
        ),
        ...(accept && liveOpponentStream
          ? {
              tikbookLiveViewers: prev.tikbookLiveViewers.map((v) =>
                v.streamId === liveOpponentStream.id
                  ? { ...v, id: `${hostStream!.id}__${v.viewerOwnerId}`, streamId: hostStream!.id }
                  : v
              ),
            }
          : {}),
      }));
      if (accept) {
        addToast('success', `بدأت الجولة المباشرة مع ${hostStream.broadcasterName}!`);
        return { hostStreamId: hostStream.id };
      }
      addToast('info', 'تم رفض دعوة التحدي.');
      return {};
    } catch (err) {
      console.error('[handleRespondLivePkInvite] Failed responding to PK invite', {
        functionName: 'handleRespondLivePkInvite',
        streamId: cleanStreamId,
        accept,
        hostStreamId: hostStream.id,
        opponentStreamId: resolvedOpponentStreamId,
        hasLiveOpponentStream,
        opponentOwnerId: identity.ownerId,
        err,
      });
      const msg = err instanceof Error ? err.message : '';
      return {
        error:
          msg && !msg.startsWith('{')
            ? msg
            : 'تعذر تنفيذ الرد على دعوة الجولة في قاعدة البيانات.',
      };
    }
  };

  const handleSetLivePkMultiplier = async (streamId: string, multiplier: 1 | 2 | 3 | 5) => {
    const identity = getPhoneSocialIdentity();
    const stream = db.tikbookLiveStreams.find((s) => s.id === streamId);
    if (!stream || !identity || stream.broadcasterOwnerId !== identity.ownerId || !stream.pkActive) {
      return;
    }
    const partnerStreamId = getPkPartnerStreamId(stream);
    mutateDb((prev) => ({
      ...prev,
      tikbookLiveStreams: prev.tikbookLiveStreams.map((s) =>
        s.id === streamId || (partnerStreamId && s.id === partnerStreamId)
          ? { ...s, pkMultiplier: multiplier }
          : s
      ),
    }));
    runCloudOp(
      fsSetTikbookPkMultiplier(streamId, multiplier, partnerStreamId),
      'تعذر تحديث مضاعف النقاط للجولة.'
    );
  };

  const handleEndLivePkBattle = async (
    streamId: string,
    winner: 'host' | 'opponent' | 'draw'
  ) => {
    const stream = db.tikbookLiveStreams.find((s) => s.id === streamId);
    if (!stream || !stream.pkActive) return;
    const hostDisplay = stream.pkHostName || stream.broadcasterName;
    const oppDisplay = stream.pkOpponentName || 'الخصم';
    const resultLabel =
      winner === 'host'
        ? `فاز ${hostDisplay} في جولة التحدي!`
        : winner === 'opponent'
          ? `فاز ${oppDisplay} في جولة التحدي!`
          : 'انتهت جولة التحدي بالتعادل!';
    const nowIso = new Date().toISOString();
    const sysMsg: TikbookLiveMessage = {
      id: generateId('lmsg'),
      streamId,
      senderOwnerId: stream.broadcasterOwnerId,
      senderName: stream.broadcasterName,
      senderNationalId: stream.broadcasterNationalId,
      kind: 'system',
      text: resultLabel,
      createdAt: nowIso,
    };
    const partnerStreamId = getPkPartnerStreamId(stream);
    const partnerSystemMsg: TikbookLiveMessage | undefined = partnerStreamId
      ? {
          id: generateId('lmsg'),
          streamId: partnerStreamId,
          senderOwnerId: stream.broadcasterOwnerId,
          senderName: stream.broadcasterName,
          senderNationalId: stream.broadcasterNationalId,
          kind: 'system',
          text: resultLabel,
          createdAt: nowIso,
        }
      : undefined;
    mutateDb((prev) => ({
      ...prev,
      tikbookLiveStreams: prev.tikbookLiveStreams.map((s) =>
        s.id === streamId || (partnerStreamId && s.id === partnerStreamId)
          ? { ...s, pkActive: false, pkWinner: winner, pkInviteStatus: 'none' }
          : s
      ),
      tikbookLiveMessages: mergeDocsById(
        prev.tikbookLiveMessages,
        [sysMsg, ...(partnerSystemMsg ? [partnerSystemMsg] : [])]
      ),
    }));
    runCloudOp(
      fsEndTikbookPkBattle({
        streamId,
        partnerStreamId,
        winner,
        systemMsg: sysMsg,
        partnerSystemMsg,
      }),
      'تعذر إنهاء جولة التحدي.'
    );
  };

  const handleClearLivePkResult = async (streamId: string) => {
    const stream = db.tikbookLiveStreams.find((s) => s.id === streamId);
    if (!stream || stream.pkActive) return;
    const partnerStreamId = getPkPartnerStreamId(stream);
    mutateDb((prev) => ({
      ...prev,
      tikbookLiveStreams: prev.tikbookLiveStreams.map((s) =>
        s.id === streamId || (partnerStreamId && s.id === partnerStreamId)
          ? {
              ...s,
              pkActive: false,
              pkMatchId: '',
              pkHostStreamId: '',
              pkHostOwnerId: '',
              pkHostName: '',
              pkOpponentStreamId: '',
              pkOpponentOwnerId: '',
              pkOpponentName: '',
              pkOpponentBackdropId: undefined,
              pkOpponentSpeech: '',
              pkOpponentSpeechAt: '',
              pkHostScore: 0,
              pkOpponentScore: 0,
              pkMultiplier: 1,
              pkWinner: '',
              pkInviteStatus: 'none',
            }
          : s
      ),
    }));
    await fsClearTikbookPkBattle(streamId, partnerStreamId).catch(() => {});
  };

  const handleSaveCitizenNote = async (note: CitizenNote) => {
    const isNew = !db.citizenNotes.some((n) => n.id === note.id);
    mutateDb((prev) => ({
      ...prev,
      citizenNotes: isNew
        ? [note, ...prev.citizenNotes]
        : prev.citizenNotes.map((n) => (n.id === note.id ? note : n)),
    }));
    await fsSaveCitizenNote(note, isNew);
  };

  const handleDeleteCitizenNote = async (noteId: string) => {
    mutateDb((prev) => ({
      ...prev,
      citizenNotes: prev.citizenNotes.filter((n) => n.id !== noteId),
    }));
    await fsDeleteCitizenNote(noteId);
    addToast('info', 'تم حذف الملاحظة.');
  };

  const handleJoinLiveStream = (streamId: string) => {
    const viewerOwnerId =
      phoneSession?.kind === 'admin'
        ? phoneAdminAccount?.id ?? 'acc-admin'
        : currentPhoneCitizen?.id ?? '';
    if (!viewerOwnerId) return;
    const stream = db.tikbookLiveStreams.find((s) => s.id === streamId);
    if (stream && stream.broadcasterOwnerId === viewerOwnerId) {
      return;
    }
    const viewerName =
      phoneSession?.kind === 'admin'
        ? phoneAdminAccount?.fullName ?? 'المسؤول العام'
        : getCitizenFullName(currentPhoneCitizen);
    const viewer: TikbookLiveViewer = {
      id: `${streamId}__${viewerOwnerId}`,
      streamId,
      viewerOwnerId,
      viewerName,
      lastSeenAt: new Date().toISOString(),
    };
    mutateDb((prev) => ({
      ...prev,
      tikbookLiveViewers: mergeDocsById(prev.tikbookLiveViewers, [viewer]),
    }));
    fsUpsertLiveViewer(viewer).catch(() => {});
  };

  const handleLeaveLiveStream = (streamId: string) => {
    const viewerOwnerId =
      phoneSession?.kind === 'admin'
        ? phoneAdminAccount?.id ?? 'acc-admin'
        : currentPhoneCitizen?.id ?? '';
    if (!viewerOwnerId) return;
    const viewerId = `${streamId}__${viewerOwnerId}`;
    mutateDb((prev) => ({
      ...prev,
      tikbookLiveViewers: prev.tikbookLiveViewers.filter((v) => v.id !== viewerId),
    }));
    fsRemoveLiveViewerStrict(viewerId).catch((err) => {
      if (isFirestoreQuotaError(err) || isFirestoreOfflineError(err)) {
        enqueuePendingCleanup({
          kind: 'remove_live_viewer',
          viewerId,
        });
      }
    });
  };

  const handleAdminStopLiveStream = (streamId: string) => {
    if (phoneSession?.kind !== 'admin') return;
    const stream = db.tikbookLiveStreams.find((s) => s.id === streamId);
    if (!stream || stream.status === 'ended') return;
    const nowIso = new Date().toISOString();
    const sysMsg: TikbookLiveMessage = {
      id: generateId('lmsg'),
      streamId,
      senderOwnerId: phoneAdminAccount?.id ?? 'acc-admin',
      senderName: 'إدارة النظام',
      senderNationalId: 'ADMIN',
      kind: 'system',
      text: 'تم إيقاف البث من قبل الإدارة لمخالفة الضوابط.',
      createdAt: nowIso,
    };
    const log = makeLog(
      'إيقاف بث تيك بوك إدارياً',
      `${stream.title} — المذيع: ${stream.broadcasterName} (#${stream.broadcasterNationalId})`,
      phoneAdminAccount
    );
    const pkCleanup = buildLiveEndPkCleanup(stream);
    applyLocalEndLiveStream(streamId, 'admin_stopped', nowIso, sysMsg, pkCleanup, log);
    addToast('warning', `تم إيقاف بث "${stream.title}" فورياً.`);
    fsEndTikbookLiveStream(
      streamId,
      'admin_stopped',
      nowIso,
      sysMsg,
      log,
      pkCleanup
    ).catch((err) => {
      if (isFirestoreQuotaError(err) || isFirestoreOfflineError(err)) {
        enqueuePendingCleanup({
          kind: 'end_live_stream',
          streamId,
          reason: 'admin_stopped',
          endedAt: nowIso,
          sysMsg,
          log,
          pkCleanup,
        });
        return;
      }
      console.error('[handleAdminStopLiveStream]', err);
      addToast('error', 'تعذر إيقاف البث من السحابة.');
    });
  };

  const handleToggleTikbookLiveBan = (
    payload: {
      ownerId: string;
      displayName: string;
      nationalId: string;
      reason: string;
    },
    banActive: boolean
  ) => {
    if (phoneSession?.kind !== 'admin') return;
    const actor = phoneAdminAccount;
    const ban: TikbookLiveBan = {
      id: payload.ownerId,
      ownerId: payload.ownerId,
      nationalId: payload.nationalId,
      displayName: payload.displayName,
      reason: payload.reason.trim() || 'مخالفة ضوابط البث العام',
      bannedBy: actor?.fullName ?? 'المسؤول العام',
      createdAt: new Date().toISOString(),
    };
    const log = makeLog(
      banActive ? 'حظر مذيع من البث المباشر' : 'فك حظر مذيع عن البث المباشر',
      `${payload.displayName} (#${payload.nationalId})${banActive ? ` — ${ban.reason}` : ''}`,
      actor
    );
    mutateDb((prev) => ({
      ...prev,
      tikbookLiveBans: banActive
        ? mergeDocsById(prev.tikbookLiveBans, [ban])
        : prev.tikbookLiveBans.filter((b) => b.id !== ban.id && b.ownerId !== ban.ownerId),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(
      fsSetTikbookLiveBan(ban, banActive, log),
      'تعذر تحديث حالة حظر البث المباشر.'
    );
    addToast(
      banActive ? 'warning' : 'success',
      banActive
        ? `تم حظر ${payload.displayName} من البث المباشر.`
        : `تم فك حظر البث المباشر عن ${payload.displayName}.`
    );
  };

  const handleOpenMdtTablet = () => {
    if (currentUser?.agency === 'health') {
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
    const restrictedErr = getCitizenRestrictionError();
    if (restrictedErr) {
      addToast('error', restrictedErr);
      return restrictedErr;
    }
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

    const senderId = currentPhoneCitizen.id;
    const recipientId = recipient.id;
    const senderNextBalance = senderBalance - amount;
    const recipientNextBalance = (recipient.balance ?? 0) + amount;
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) => {
        if (c.id === senderId) return { ...c, balance: senderNextBalance };
        if (c.id === recipientId) return { ...c, balance: recipientNextBalance };
        return c;
      }),
      bankTransactions: [tx, ...prev.bankTransactions],
    }));

    runCloudOp(
      fsBankTransfer(
        senderId,
        senderNextBalance,
        recipientId,
        recipientNextBalance,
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
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) => (c.id === citizenId ? { ...c, balance: newBalance } : c)),
      bankTransactions: tx ? [tx, ...prev.bankTransactions] : prev.bankTransactions,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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

    const balanceMap = new Map(updates.map((u) => [u.citizenId, u.nextBalance]));
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) =>
        balanceMap.has(c.id) ? { ...c, balance: balanceMap.get(c.id)! } : c
      ),
      bankTransactions: [...updates.map((u) => u.tx), ...prev.bankTransactions],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    const cleanPass = newPassword.trim();
    const syncedAccountIds = db.accounts
      .filter((a) => a.citizenId === citizenId)
      .map((a) => a.id);
    const log = makeLog(
      'تعيين كلمة السر الموحدة لمواطن',
      `${getCitizenFullName(target)} (${target.nationalId})`
    );
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) =>
        c.id === citizenId ? { ...c, password: cleanPass } : c
      ),
      accounts: prev.accounts.map((a) =>
        syncedAccountIds.includes(a.id) ? { ...a, password: cleanPass } : a
      ),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(
      fsUpdateCitizen(citizenId, { password: cleanPass }, log, syncedAccountIds),
      'تعذر تحديث كلمة السر الموحدة.'
    );
    addToast('success', `تم تحديث كلمة السر الموحدة للمواطن ${getCitizenFullName(target)}.`);
    return null;
  };

  const handleAdminUpdateCitizenPin = (citizenId: string, newPin: string): string | null => {
    if (phoneSession?.kind !== 'admin') {
      return 'تعديل رمز قفل الهاتف متاح حصراً للمسؤول العام.';
    }
    const target = db.citizens.find((c) => c.id === citizenId);
    if (!target) return 'المواطن غير موجود.';
    const clean = newPin.trim();
    if (!/^\d{4}$/.test(clean)) {
      return 'رمز PIN يجب أن يتكون من 4 أرقام.';
    }
    const log = makeLog(
      'تعديل رمز قفل هاتف مواطن (PIN)',
      `${getCitizenFullName(target)} (${target.nationalId})`,
      phoneAdminAccount
    );
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) =>
        c.id === citizenId ? { ...c, phonePin: clean, phoneSetupCompleted: true } : c
      ),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(
      fsUpdateCitizen(citizenId, { phonePin: clean, phoneSetupCompleted: true }, log),
      'تعذر تحديث رمز قفل الهاتف في السحابة.'
    );
    addToast('success', `تم تحديث رمز قفل الهاتف للمواطن ${getCitizenFullName(target)}.`);
    return null;
  };

  const handleMarkDirectMessagesRead = (messageIds: string[]) => {
    if (!currentPhoneCitizen || messageIds.length === 0) return;
    const readIso = new Date().toISOString();
    const idSet = new Set(messageIds);
    const readerId = currentPhoneCitizen.id;
    mutateDb((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        idSet.has(m.id) && m.receiverId === readerId ? { ...m, readAt: readIso } : m
      ),
    }));
    fsMarkDirectMessagesRead(
      messageIds,
      readerId,
      readIso
    ).catch(() => {});
  };

  const handleUpdateCityMapUrl = (url: string) => {
    const cleanUrl = url.trim();
    const nextSettings: SystemSettings = { ...db.settings, cityMapUrl: cleanUrl };
    const log = makeLog(
      'تحديث خريطة المدينة',
      cleanUrl ? 'تم اعتماد صورة خريطة جديدة' : 'تمت استعادة الخريطة الافتراضية'
    );
    mutateDb((prev) => ({
      ...prev,
      settings: nextSettings,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsUpdateSettings(nextSettings, log), 'تعذر حفظ صورة الخريطة في السحابة.');
    addToast('success', 'تم تحديث صورة خريطة المدينة بنجاح.');
  };

  const handleSaveMapPin = async (pin: MapPin, isNew: boolean) => {
    const log = makeLog(isNew ? 'إضافة معلم خريطة' : 'تعديل معلم خريطة', pin.name);
    try {
      await fsSaveMapPin(pin, isNew, log);
      mutateDb((prev) => ({
        ...prev,
        mapPins: isNew
          ? [pin, ...prev.mapPins]
          : prev.mapPins.map((p) => (p.id === pin.id ? pin : p)),
        logs: [log, ...prev.logs].slice(0, 250),
      }));
      addToast('success', isNew ? `تمت إضافة المعلم "${pin.name}".` : `تم تحديث "${pin.name}".`);
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operationType') || msg.includes('Missing or insufficient permissions')) {
        setFatalError(err instanceof Error ? err : new Error(msg));
        return;
      }
      addToast('error', 'تعذر حفظ معلم الخريطة في السحابة.');
      throw new Error('تعذر حفظ معلم الخريطة في السحابة.');
    }
  };

  const handleDeleteMapPin = (pinId: string) => {
    const target = db.mapPins.find((p) => p.id === pinId);
    const log = makeLog('حذف معلم خريطة', target?.name ?? pinId);
    mutateDb((prev) => ({
      ...prev,
      mapPins: prev.mapPins.filter((p) => p.id !== pinId),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsDeleteMapPin(pinId, log), 'تعذر حذف المعلم من السحابة.');
    addToast('warning', 'تم حذف معلم الخريطة.');
  };

  const handleCreateMinistryAnnouncement = async (payload: {
    agency: 'police' | 'health' | 'justice';
    audience: 'internal' | 'public';
    title: string;
    content: string;
    isUrgent: boolean;
    senderName: string;
    senderRank: string;
  }): Promise<string | null> => {
    const senderAgency =
      currentUser?.agency === 'health'
        ? 'health'
        : currentUser?.agency === 'police'
          ? 'police'
          : currentUser?.agency === 'justice'
            ? 'justice'
            : 'admin';
    const ann: MinistryAnnouncement = {
      id: generateId('mann'),
      agency: payload.agency,
      audience: payload.audience,
      title: payload.title.trim(),
      content: payload.content.trim(),
      isUrgent: payload.isUrgent,
      senderName: payload.senderName.trim() || currentUser?.fullName || 'القيادة',
      senderRank: payload.senderRank.trim() || currentRankName || 'مسؤول',
      senderAgency,
      createdAt: new Date().toISOString(),
    };
    const agencyLabel =
      ann.agency === 'police' ? 'الشرطة' : ann.agency === 'health' ? 'الصحة' : 'القضاء';
    const log = makeLog(
      `إصدار تعميم ${agencyLabel} (${ann.audience === 'public' ? 'عام' : 'داخلي'})`,
      ann.title
    );
    try {
      await fsCreateMinistryAnnouncement(ann, log);
      mutateDb((prev) => ({
        ...prev,
        ministryAnnouncements: [ann, ...prev.ministryAnnouncements],
        logs: [log, ...prev.logs].slice(0, 250),
      }));
      addToast('success', 'تم نشر التعميم الوزاري بنجاح.');
      return null;
    } catch {
      return 'تعذر نشر التعميم في السحابة.';
    }
  };

  const handleDeleteMinistryAnnouncement = (annId: string) => {
    const target = db.ministryAnnouncements.find((a) => a.id === annId);
    const log = makeLog('حذف تعميم وزاري', target?.title ?? annId);
    mutateDb((prev) => ({
      ...prev,
      ministryAnnouncements: prev.ministryAnnouncements.filter((a) => a.id !== annId),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsDeleteMinistryAnnouncement(annId, log), 'تعذر حذف التعميم في السحابة.');
    addToast('warning', 'تم حذف التعميم الوزاري.');
  };

  // Smartphone Messages
  const handleSendPhoneMessage = (
    receiverCitizenId: string,
    text: string,
    replyTo?: { id: string; senderName: string; text: string }
  ) => {
    const restrictedErr = getCitizenRestrictionError();
    if (restrictedErr) {
      addToast('error', restrictedErr);
      return;
    }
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
      readAt: '',
      ...(replyTo
        ? {
            replyToId: replyTo.id,
            replyToSenderName: replyTo.senderName,
            replyToText: replyTo.text,
          }
        : {}),
      createdAt: new Date().toISOString(),
    };
    mutateDb((prev) => ({
      ...prev,
      messages: mergeDocsById(prev.messages, [msg]),
    }));
    runCloudOp(fsSendMessage(msg), 'تعذر إرسال الرسالة.');
  };

  const handleEditPhoneMessage = (messageId: string, nextText: string) => {
    if (!currentPhoneCitizen) return;
    const target = db.messages.find((m) => m.id === messageId);
    const cleanText = nextText.trim();
    if (!target || target.senderId !== currentPhoneCitizen.id || target.isDeleted || !cleanText) {
      return;
    }
    mutateDb((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.id === target.id ? { ...m, text: cleanText, editedAt: new Date().toISOString() } : m
      ),
    }));
    runCloudOp(
      fsEditChatMessage(target.id, cleanText),
      'تعذر تعديل الرسالة في السحابة.'
    );
  };

  const handleTogglePhoneReaction = (messageId: string, emoji: string) => {
    if (!currentPhoneCitizen) return;
    const target = db.messages.find((m) => m.id === messageId);
    if (!target || target.isDeleted) return;
    const currentReactions = { ...(target.reactions ?? {}) };
    if (currentReactions[currentPhoneCitizen.id] === emoji) {
      delete currentReactions[currentPhoneCitizen.id];
    } else {
      currentReactions[currentPhoneCitizen.id] = emoji;
    }
    mutateDb((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.id === target.id ? { ...m, reactions: currentReactions } : m
      ),
    }));
    runCloudOp(
      fsToggleChatReaction(target.id, currentReactions),
      'تعذر تحديث التفاعل.'
    );
  };

  const handleDeletePhoneMessage = (messageId: string) => {
    if (!currentPhoneCitizen) return;
    const target = db.messages.find((m) => m.id === messageId);
    if (!target || target.senderId !== currentPhoneCitizen.id || target.isDeleted) return;
    const deleterName = getCitizenFullName(currentPhoneCitizen);
    mutateDb((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.id === target.id ? { ...m, isDeleted: true, deletedByName: deleterName } : m
      ),
    }));
    runCloudOp(
      fsDeleteChatMessage(target.id, deleterName),
      'تعذر حذف الرسالة في السحابة.'
    );
    addToast('info', 'تم حذف رسالتك.');
  };

  const handleCreateChatGroup = (name: string, memberIds: string[]): ChatGroup | null => {
    if (!currentPhoneCitizen) return null;
    const cleanName = name.trim();
    if (!cleanName) return null;
    const uniqueMembers = Array.from(
      new Set([currentPhoneCitizen.id, ...memberIds.filter((id) => db.citizens.some((c) => c.id === id))])
    ).slice(0, 5);
    if (uniqueMembers.length < 2) {
      addToast('error', 'يجب اختيار عضو واحد على الأقل لإنشاء المجموعة.');
      return null;
    }
    const now = new Date().toISOString();
    const newGroup: ChatGroup = {
      id: generateId('cgrp'),
      name: cleanName,
      memberIds: uniqueMembers,
      createdByCitizenId: currentPhoneCitizen.id,
      createdAt: now,
      updatedAt: now,
    };
    mutateDb((prev) => ({
      ...prev,
      chatGroups: [newGroup, ...prev.chatGroups],
    }));
    runCloudOp(fsCreateChatGroup(newGroup), 'تعذر إنشاء المجموعة في السحابة.');
    addToast('success', `تم إنشاء مجموعة «${cleanName}» بنجاح.`);
    return newGroup;
  };

  const handleLeaveChatGroup = (groupId: string) => {
    if (!currentPhoneCitizen) return;
    const targetGroup = db.chatGroups.find((g) => g.id === groupId);
    if (!targetGroup || !targetGroup.memberIds.includes(currentPhoneCitizen.id)) return;
    const remainingMemberIds = targetGroup.memberIds.filter((id) => id !== currentPhoneCitizen.id);
    const groupMsgIdsToDelete =
      remainingMemberIds.length === 0
        ? db.chatGroupMessages.filter((m) => m.groupId === groupId).map((m) => m.id)
        : [];
    mutateDb((prev) => ({
      ...prev,
      chatGroups:
        remainingMemberIds.length === 0
          ? prev.chatGroups.filter((g) => g.id !== groupId)
          : prev.chatGroups.map((g) =>
              g.id === groupId ? { ...g, memberIds: remainingMemberIds } : g
            ),
      chatGroupMessages:
        remainingMemberIds.length === 0
          ? prev.chatGroupMessages.filter((m) => m.groupId !== groupId)
          : prev.chatGroupMessages,
    }));
    runCloudOp(
      fsLeaveChatGroup(groupId, remainingMemberIds, groupMsgIdsToDelete),
      'تعذر مغادرة المجموعة في السحابة.'
    );
    addToast('info', `تمت مغادرة مجموعة «${targetGroup.name}».`);
  };

  const handleSendGroupMessage = (
    groupId: string,
    text: string,
    replyTo?: { id: string; senderName: string; text: string }
  ) => {
    if (!currentPhoneCitizen) return;
    const targetGroup = db.chatGroups.find((g) => g.id === groupId);
    if (!targetGroup || !targetGroup.memberIds.includes(currentPhoneCitizen.id)) return;
    const cleanText = text.trim();
    if (!cleanText) return;
    const msg: ChatGroupMessage = {
      id: generateId('gmsg'),
      groupId,
      senderId: currentPhoneCitizen.id,
      senderName: getCitizenFullName(currentPhoneCitizen),
      senderNationalId: currentPhoneCitizen.nationalId,
      text: cleanText,
      ...(replyTo
        ? {
            replyToId: replyTo.id,
            replyToSenderName: replyTo.senderName,
            replyToText: replyTo.text,
          }
        : {}),
      createdAt: new Date().toISOString(),
    };
    mutateDb((prev) => ({
      ...prev,
      chatGroupMessages: mergeDocsById(prev.chatGroupMessages, [msg]),
    }));
    runCloudOp(fsSendGroupMessage(msg), 'تعذر إرسال الرسالة للمجموعة.');
  };

  const handleEditGroupMessage = (messageId: string, nextText: string) => {
    if (!currentPhoneCitizen) return;
    const target = db.chatGroupMessages.find((m) => m.id === messageId);
    const cleanText = nextText.trim();
    if (!target || target.senderId !== currentPhoneCitizen.id || target.isDeleted || !cleanText) {
      return;
    }
    mutateDb((prev) => ({
      ...prev,
      chatGroupMessages: prev.chatGroupMessages.map((m) =>
        m.id === target.id ? { ...m, text: cleanText, editedAt: new Date().toISOString() } : m
      ),
    }));
    runCloudOp(
      fsEditGroupMessage(target.id, cleanText),
      'تعذر تعديل رسالة المجموعة في السحابة.'
    );
  };

  const handleToggleGroupReaction = (messageId: string, emoji: string) => {
    if (!currentPhoneCitizen) return;
    const target = db.chatGroupMessages.find((m) => m.id === messageId);
    if (!target || target.isDeleted) return;
    const currentReactions = { ...(target.reactions ?? {}) };
    if (currentReactions[currentPhoneCitizen.id] === emoji) {
      delete currentReactions[currentPhoneCitizen.id];
    } else {
      currentReactions[currentPhoneCitizen.id] = emoji;
    }
    mutateDb((prev) => ({
      ...prev,
      chatGroupMessages: prev.chatGroupMessages.map((m) =>
        m.id === target.id ? { ...m, reactions: currentReactions } : m
      ),
    }));
    runCloudOp(
      fsToggleGroupReaction(target.id, currentReactions),
      'تعذر تحديث التفاعل.'
    );
  };

  const handleDeleteGroupMessage = (messageId: string) => {
    if (!currentPhoneCitizen) return;
    const target = db.chatGroupMessages.find((m) => m.id === messageId);
    if (!target || target.senderId !== currentPhoneCitizen.id || target.isDeleted) return;
    const deleterName = getCitizenFullName(currentPhoneCitizen);
    mutateDb((prev) => ({
      ...prev,
      chatGroupMessages: prev.chatGroupMessages.map((m) =>
        m.id === target.id ? { ...m, isDeleted: true, deletedByName: deleterName } : m
      ),
    }));
    runCloudOp(
      fsDeleteGroupMessage(target.id, deleterName),
      'تعذر حذف رسالة المجموعة في السحابة.'
    );
    addToast('info', 'تم حذف رسالتك من المجموعة.');
  };

  const handleTypingActivity = (targetId: string, targetType: 'direct' | 'group' | '') => {
    if (!currentPhoneCitizen) return;
    const citizenId = currentPhoneCitizen.id;
    const nowMs = Date.now();
    const key = `${targetType}:${targetId}`;
    const isClearing = !targetType || !targetId;

    if (!isClearing && typingThrottleRef.current.key === key && nowMs - typingThrottleRef.current.ts < 2500) {
      // Refresh local clear timeout without spamming Firestore
      if (typingClearTimerRef.current !== null) {
        window.clearTimeout(typingClearTimerRef.current);
      }
      typingClearTimerRef.current = window.setTimeout(() => {
        const iso = new Date().toISOString();
        fsUpdateChatPresence({
          id: citizenId,
          citizenId,
          isOnline: true,
          lastSeenAt: iso,
          typingTargetId: '',
          typingTargetType: '',
          typingUpdatedAt: '',
          updatedAt: iso,
        }).catch(() => {});
      }, 3200);
      return;
    }

    typingThrottleRef.current = { ts: nowMs, key };
    const nowIso = new Date(nowMs).toISOString();
    fsUpdateChatPresence({
      id: citizenId,
      citizenId,
      isOnline: true,
      lastSeenAt: nowIso,
      typingTargetId: isClearing ? '' : targetId,
      typingTargetType: isClearing ? '' : targetType,
      typingUpdatedAt: isClearing ? '' : nowIso,
      updatedAt: nowIso,
    }).catch(() => {});

    if (typingClearTimerRef.current !== null) {
      window.clearTimeout(typingClearTimerRef.current);
      typingClearTimerRef.current = null;
    }
    if (!isClearing) {
      typingClearTimerRef.current = window.setTimeout(() => {
        const iso = new Date().toISOString();
        fsUpdateChatPresence({
          id: citizenId,
          citizenId,
          isOnline: true,
          lastSeenAt: iso,
          typingTargetId: '',
          typingTargetType: '',
          typingUpdatedAt: '',
          updatedAt: iso,
        }).catch(() => {});
      }, 3200);
    }
  };

  // ==================== GANG TABLET, TURF MAP & DARKNET ====================

  const handleSaveGang = (gang: Gang, isNew: boolean) => {
    const now = new Date().toISOString();
    const starterRanks: GangRank[] = isNew
      ? [
          {
            id: generateId('grk'),
            gangId: gang.id,
            name: 'زعيم',
            order: 1,
            permissions: {
              manageMembersAndRanks: true,
              publishAnnouncements: true,
              sendEmergencyAlerts: true,
              postDarkWeb: true,
              viewFinance: true,
            },
            createdAt: now,
          },
          {
            id: generateId('grk'),
            gangId: gang.id,
            name: 'نائب',
            order: 2,
            permissions: {
              manageMembersAndRanks: true,
              publishAnnouncements: true,
              sendEmergencyAlerts: false,
              postDarkWeb: true,
              viewFinance: true,
            },
            createdAt: now,
          },
          {
            id: generateId('grk'),
            gangId: gang.id,
            name: 'منفذ',
            order: 3,
            permissions: {
              manageMembersAndRanks: false,
              publishAnnouncements: true,
              sendEmergencyAlerts: false,
              postDarkWeb: true,
              viewFinance: false,
            },
            createdAt: now,
          },
          {
            id: generateId('grk'),
            gangId: gang.id,
            name: 'عضو',
            order: 4,
            permissions: {
              manageMembersAndRanks: false,
              publishAnnouncements: false,
              sendEmergencyAlerts: false,
              postDarkWeb: false,
              viewFinance: false,
            },
            createdAt: now,
          },
        ]
      : [];
    const log = makeLog(
      isNew ? 'إنشاء عصابة جديدة' : 'تحديث بيانات عصابة',
      `${gang.name}`
    );
    mutateDb((prev) => ({
      ...prev,
      gangs: isNew ? [gang, ...prev.gangs] : prev.gangs.map((g) => (g.id === gang.id ? gang : g)),
      gangRanks: isNew ? [...starterRanks, ...prev.gangRanks] : prev.gangRanks,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(
      fsSaveGang(gang, isNew, starterRanks, log),
      'تعذر حفظ بيانات العصابة في السحابة.'
    );
    addToast('success', isNew ? `تم إنشاء عصابة "${gang.name}" بنجاح.` : `تم تحديث "${gang.name}".`);
  };

  const handleDeleteGang = (gangId: string) => {
    const target = db.gangs.find((g) => g.id === gangId);
    if (!target) return;
    const nowIso = new Date().toISOString();
    const related = {
      rankIds: db.gangRanks.filter((r) => r.gangId === gangId).map((r) => r.id),
      memberIds: db.gangMembers.filter((m) => m.gangId === gangId).map((m) => m.id),
      messageIds: db.gangMessages.filter((m) => m.gangId === gangId).map((m) => m.id),
      announcementIds: db.gangAnnouncements.filter((a) => a.gangId === gangId).map((a) => a.id),
      zoneIds: db.turfZones.filter((z) => z.gangId === gangId).map((z) => z.id),
      linkedEntityAccountIds: db.entityAccounts
        .filter((ea) => ea.linkedGangId === gangId)
        .map((ea) => ea.id),
      supervisorUpdates: db.gangSupervisors
        .filter((s) => s.assignedGangIds.includes(gangId))
        .map((s) => ({
          id: s.id,
          assignedGangIds: s.assignedGangIds.filter((id) => id !== gangId),
          updatedAt: nowIso,
        })),
    };
    const log = makeLog('حذف عصابة', `تم حذف عصابة ${target.name} وكافة بياناتها.`);
    mutateDb((prev) => ({
      ...prev,
      gangs: prev.gangs.filter((g) => g.id !== gangId),
      gangRanks: prev.gangRanks.filter((r) => r.gangId !== gangId),
      gangMembers: prev.gangMembers.filter((m) => m.gangId !== gangId),
      gangMessages: prev.gangMessages.filter((m) => m.gangId !== gangId),
      gangAnnouncements: prev.gangAnnouncements.filter((a) => a.gangId !== gangId),
      turfZones: prev.turfZones.filter((z) => z.gangId !== gangId),
      entityAccounts: prev.entityAccounts.map((ea) =>
        ea.linkedGangId === gangId ? { ...ea, linkedGangId: '' } : ea
      ),
      gangSupervisors: prev.gangSupervisors.map((s) =>
        s.assignedGangIds.includes(gangId)
          ? { ...s, assignedGangIds: s.assignedGangIds.filter((id) => id !== gangId), updatedAt: nowIso }
          : s
      ),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(
      fsDeleteGangCascade(gangId, related, log),
      'تعذر حذف العصابة من السحابة.'
    );
    addToast('warning', `تم حذف عصابة "${target.name}".`);
  };

  const handleSaveGangRank = (rank: GangRank, isNew: boolean) => {
    const log = makeLog(
      isNew ? 'إضافة رتبة عصابة' : 'تحديث رتبة عصابة',
      `${rank.name}`
    );
    mutateDb((prev) => ({
      ...prev,
      gangRanks: isNew
        ? [...prev.gangRanks, rank]
        : prev.gangRanks.map((r) => (r.id === rank.id ? rank : r)),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsSaveGangRank(rank, isNew, log), 'تعذر حفظ رتبة العصابة في السحابة.');
    addToast('success', isNew ? `تمت إضافة رتبة: ${rank.name}` : `تم تحديث رتبة: ${rank.name}`);
  };

  const handleDeleteGangRank = (rankId: string) => {
    const target = db.gangRanks.find((r) => r.id === rankId);
    if (db.gangMembers.some((m) => m.rankId === rankId)) {
      addToast('error', 'لا يمكن حذف رتبة يشغلها أعضاء حاليون. قم بتغيير رتبهم أولاً.');
      return;
    }
    const log = makeLog('حذف رتبة عصابة', target?.name ?? rankId);
    mutateDb((prev) => ({
      ...prev,
      gangRanks: prev.gangRanks.filter((r) => r.id !== rankId),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsDeleteGangRank(rankId, log), 'تعذر حذف الرتبة.');
    addToast('warning', 'تم حذف الرتبة.');
  };

  const handleAddGangMember = (
    gangId: string,
    citizen: Citizen,
    rankId: string
  ): string | null => {
    if (db.gangMembers.some((m) => m.gangId === gangId && m.citizenId === citizen.id)) {
      return 'هذا المواطن عضو بالفعل في هذه العصابة.';
    }
    const gang = db.gangs.find((g) => g.id === gangId);
    const newMember: GangMember = {
      id: generateId('gm'),
      gangId,
      citizenId: citizen.id,
      nationalId: citizen.nationalId,
      rankId,
      joinedAt: new Date().toISOString(),
    };
    const log = makeLog(
      'ضم عضو لعصابة',
      `${getCitizenFullName(citizen)} (${citizen.nationalId}) ← ${gang?.name ?? gangId}`
    );
    mutateDb((prev) => ({
      ...prev,
      gangMembers: [newMember, ...prev.gangMembers],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsSaveGangMember(newMember, log), 'تعذر إضافة العضو للعصابة في السحابة.');
    addToast('success', `تمت إضافة ${getCitizenFullName(citizen)} إلى العصابة.`);
    return null;
  };

  const handleUpdateGangMemberRank = (memberId: string, rankId: string) => {
    const member = db.gangMembers.find((m) => m.id === memberId);
    const rank = db.gangRanks.find((r) => r.id === rankId);
    const cit = member ? db.citizens.find((c) => c.id === member.citizenId) : null;
    const log = makeLog(
      'تغيير رتبة عضو عصابة',
      `${getCitizenFullName(cit)} ← ${rank?.name ?? rankId}`
    );
    mutateDb((prev) => ({
      ...prev,
      gangMembers: prev.gangMembers.map((m) => (m.id === memberId ? { ...m, rankId } : m)),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsUpdateGangMemberRank(memberId, rankId, log), 'تعذر تحديث رتبة العضو.');
    addToast('success', 'تم تحديث رتبة العضو.');
  };

  const handleRemoveGangMember = (memberId: string) => {
    const member = db.gangMembers.find((m) => m.id === memberId);
    const cit = member ? db.citizens.find((c) => c.id === member.citizenId) : null;
    const log = makeLog('طرد عضو من عصابة', getCitizenFullName(cit));
    mutateDb((prev) => ({
      ...prev,
      gangMembers: prev.gangMembers.filter((m) => m.id !== memberId),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsDeleteGangMember(memberId, log), 'تعذر إزالة العضو من العصابة.');
    addToast('warning', 'تمت إزالة العضو من العصابة.');
  };

  const handleSendGangMessage = (gangId: string, text: string, rankName: string) => {
    const clean = text.trim();
    if (!clean) return;
    const isAdminActor = phoneSession?.kind === 'admin';
    const senderCitizenId = isAdminActor
      ? phoneAdminAccount?.id ?? 'acc-admin'
      : currentPhoneCitizen?.id ?? '';
    if (!senderCitizenId) return;
    const msg: GangMessage = {
      id: generateId('gmsg'),
      gangId,
      senderCitizenId,
      senderName: isAdminActor
        ? phoneAdminAccount?.fullName ?? 'المسؤول العام'
        : getCitizenFullName(currentPhoneCitizen),
      senderNationalId: isAdminActor ? 'ADMIN' : currentPhoneCitizen?.nationalId ?? '000000',
      senderAvatarUrl: isAdminActor
        ? db.settings.adminAvatarUrl ?? ''
        : currentPhoneCitizen?.avatarUrl ?? '',
      rankName: rankName || 'عضو',
      text: clean.slice(0, 800),
      createdAt: new Date().toISOString(),
    };
    mutateDb((prev) => ({
      ...prev,
      gangMessages: [...prev.gangMessages, msg],
    }));
    runCloudOp(fsCreateGangMessage(msg), 'تعذر إرسال رسالة العصابة.');
  };

  const handleDeleteGangMessage = (msgId: string) => {
    mutateDb((prev) => ({
      ...prev,
      gangMessages: prev.gangMessages.filter((m) => m.id !== msgId),
    }));
    runCloudOp(fsDeleteGangMessage(msgId), 'تعذر حذف الرسالة.');
  };

  const handleCreateGangAnnouncement = (
    gangId: string,
    title: string,
    content: string,
    isUrgent: boolean,
    rankName: string,
    extra?: {
      priority?: GangAnnouncementPriority;
      isSupervisorBroadcast?: boolean;
      authorNationalId?: string;
    }
  ) => {
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (!cleanTitle || !cleanContent) return;
    const isAdminActor = phoneSession?.kind === 'admin';
    const authorCitizenId = isAdminActor
      ? phoneAdminAccount?.id ?? 'acc-admin'
      : currentPhoneCitizen?.id ?? '';
    if (!authorCitizenId) return;
    const resolvedPriority: GangAnnouncementPriority =
      extra?.priority ?? (isUrgent ? 'urgent' : 'normal');
    const ann: GangAnnouncement = {
      id: generateId('gann'),
      gangId,
      authorCitizenId,
      authorName: isAdminActor
        ? phoneAdminAccount?.fullName ?? 'المسؤول العام'
        : getCitizenFullName(currentPhoneCitizen),
      rankName: rankName || 'قيادي',
      title: cleanTitle.slice(0, 140),
      content: cleanContent.slice(0, 1200),
      isUrgent: Boolean(isUrgent || resolvedPriority === 'urgent'),
      priority: resolvedPriority,
      ...(extra?.isSupervisorBroadcast ? { isSupervisorBroadcast: true } : {}),
      ...(extra?.authorNationalId
        ? { authorNationalId: extra.authorNationalId }
        : currentPhoneCitizen?.nationalId
          ? { authorNationalId: currentPhoneCitizen.nationalId }
          : {}),
      createdAt: new Date().toISOString(),
    };
    mutateDb((prev) => ({
      ...prev,
      gangAnnouncements: [ann, ...prev.gangAnnouncements],
    }));
    runCloudOp(fsCreateGangAnnouncement(ann), 'تعذر نشر التعميم.');
    addToast(
      ann.isUrgent ? 'warning' : 'success',
      ann.isUrgent ? 'تم إرسال تنبيه طوارئ للعصابة!' : 'تم نشر التعميم.'
    );
  };

  const handleDeleteGangAnnouncement = (annId: string) => {
    mutateDb((prev) => ({
      ...prev,
      gangAnnouncements: prev.gangAnnouncements.filter((a) => a.id !== annId),
    }));
    runCloudOp(fsDeleteGangAnnouncement(annId), 'تعذر حذف التعميم.');
    addToast('info', 'تم حذف التعميم.');
  };

  const handleSaveGangSupervisor = (supervisor: GangSupervisor, isNew: boolean) => {
    const log = makeLog(
      isNew ? 'تعيين مسؤول عصابات' : 'تحديث صلاحية مسؤول عصابات',
      `${supervisor.citizenName} (${supervisor.nationalId}) — ${supervisor.assignedGangIds.length} عصابات (${supervisor.active ? 'نشط' : 'معطّل'})`
    );
    mutateDb((prev) => ({
      ...prev,
      gangSupervisors: isNew
        ? [supervisor, ...prev.gangSupervisors]
        : prev.gangSupervisors.map((s) => (s.id === supervisor.id ? supervisor : s)),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(
      fsSaveGangSupervisor(supervisor, isNew, log),
      'تعذر حفظ بيانات مسؤول العصابات في السحابة.'
    );
    addToast(
      'success',
      isNew
        ? `تم تعيين ${supervisor.citizenName} كمسؤول عصابات بنجاح.`
        : `تم تحديث صلاحيات مسؤول العصابات ${supervisor.citizenName}.`
    );
  };

  const handleDeleteGangSupervisor = (supervisorId: string) => {
    const target = db.gangSupervisors.find((s) => s.id === supervisorId);
    const log = makeLog(
      'إزالة مسؤول عصابات',
      target ? `${target.citizenName} (${target.nationalId})` : supervisorId
    );
    mutateDb((prev) => ({
      ...prev,
      gangSupervisors: prev.gangSupervisors.filter((s) => s.id !== supervisorId),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(
      fsDeleteGangSupervisor(supervisorId, log),
      'تعذر إزالة صلاحية مسؤول العصابات.'
    );
    addToast('warning', 'تمت إزالة صلاحية مسؤول العصابات.');
  };

  const handleSendGangBroadcast = (params: {
    supervisor: GangSupervisor;
    targetGangIds: string[];
    targetMode: 'all_assigned' | 'selected';
    title: string;
    content: string;
    priority: GangAnnouncementPriority;
  }) => {
    const latestSup = db.gangSupervisors.find(
      (s) => s.id === params.supervisor.id && s.active
    );
    if (!latestSup) {
      addToast('error', 'تم تعطيل أو سحب صلاحية مسؤول العصابات.');
      return;
    }
    const allowedTargetIds = Array.from(
      new Set(params.targetGangIds.filter((gid) => latestSup.assignedGangIds.includes(gid)))
    );
    const targetGangs = db.gangs.filter((g) => allowedTargetIds.includes(g.id));
    if (targetGangs.length === 0) {
      addToast('error', 'لا توجد عصابات مستهدفة صالحة ضمن نطاق صلاحيتك.');
      return;
    }
    const cleanTitle = params.title.trim() || 'تعميم من مسؤول العصابات';
    const cleanContent = params.content.trim();
    if (!cleanContent) return;

    const batchId = generateId('gbc');
    const nowIso = new Date().toISOString();
    const authorName =
      currentPhoneCitizen && currentPhoneCitizen.id === latestSup.citizenId
        ? getCitizenFullName(currentPhoneCitizen)
        : latestSup.citizenName;
    const authorNationalId =
      currentPhoneCitizen && currentPhoneCitizen.id === latestSup.citizenId
        ? currentPhoneCitizen.nationalId
        : latestSup.nationalId;

    const announcements: GangAnnouncement[] = targetGangs.map((gang) => ({
      id: generateId('gann'),
      gangId: gang.id,
      authorCitizenId: latestSup.citizenId,
      authorName,
      authorNationalId,
      rankName: 'مسؤول العصابات',
      title: cleanTitle.slice(0, 140),
      content: cleanContent.slice(0, 1200),
      isUrgent: params.priority === 'urgent',
      priority: params.priority,
      isSupervisorBroadcast: true,
      broadcastBatchId: batchId,
      createdAt: nowIso,
    }));

    const broadcastLog: GangBroadcastLog = {
      id: batchId,
      supervisorId: latestSup.id,
      supervisorCitizenId: latestSup.citizenId,
      supervisorName: authorName,
      supervisorNationalId: authorNationalId,
      title: cleanTitle.slice(0, 140),
      content: cleanContent.slice(0, 1200),
      priority: params.priority,
      targetMode: params.targetMode,
      targetGangIds: targetGangs.map((g) => g.id),
      targetGangNames: targetGangs.map((g) => g.name),
      createdAt: nowIso,
    };

    mutateDb((prev) => ({
      ...prev,
      gangAnnouncements: [...announcements, ...prev.gangAnnouncements],
      gangBroadcastLogs: [broadcastLog, ...prev.gangBroadcastLogs],
    }));
    runCloudOp(
      fsSendGangBroadcast(announcements, broadcastLog),
      'تعذر إرسال التعميم الجماعي في السحابة.'
    );
    addToast(
      params.priority === 'urgent' ? 'warning' : 'success',
      `تم إرسال التعميم الجماعي إلى ${targetGangs.length} عصابة بنجاح.`
    );
  };

  const handleSaveTurfZone = (zone: TurfZone, isNew: boolean) => {
    const log = makeLog(isNew ? 'إضافة منطقة سيطرة' : 'تعديل منطقة سيطرة', zone.name);
    mutateDb((prev) => ({
      ...prev,
      turfZones: isNew
        ? [zone, ...prev.turfZones]
        : prev.turfZones.map((z) => (z.id === zone.id ? zone : z)),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsSaveTurfZone(zone, isNew, log), 'تعذر حفظ منطقة السيطرة في السحابة.');
    addToast('success', isNew ? `تم تعيين منطقة "${zone.name}" على الخريطة.` : `تم تحديث "${zone.name}".`);
  };

  const handleDeleteTurfZone = (zoneId: string) => {
    const target = db.turfZones.find((z) => z.id === zoneId);
    const log = makeLog('حذف منطقة سيطرة', target?.name ?? zoneId);
    mutateDb((prev) => ({
      ...prev,
      turfZones: prev.turfZones.filter((z) => z.id !== zoneId),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsDeleteTurfZone(zoneId, log), 'تعذر حذف منطقة السيطرة.');
    addToast('warning', 'تم حذف منطقة السيطرة.');
  };

  const handleCreateDarkWebPost = (params: {
    gang: Gang;
    identityMode: DarkWebIdentityMode;
    category: DarkWebCategory;
    content: string;
  }) => {
    const clean = params.content.trim();
    if (!clean) return;
    const isAdminActor = phoneSession?.kind === 'admin';
    const authorCitizenId = isAdminActor
      ? phoneAdminAccount?.id ?? 'acc-admin'
      : currentPhoneCitizen?.id ?? '';
    if (!authorCitizenId) return;
    const post: DarkWebPost = {
      id: generateId('dwp'),
      gangId: params.gang.id,
      authorCitizenId,
      authorGangName: params.gang.name,
      authorGangColor: params.gang.color,
      authorGangLogoUrl: params.gang.logoUrl ?? '',
      identityMode: params.identityMode,
      category: params.category,
      content: clean.slice(0, 1200),
      createdAt: new Date().toISOString(),
    };
    mutateDb((prev) => ({
      ...prev,
      darkWebPosts: [post, ...prev.darkWebPosts],
    }));
    runCloudOp(fsCreateDarkWebPost(post), 'تعذر نشر المنشور في الدارك ويب.');
    addToast('success', 'تم النشر في شبكة الدارك ويب.');
  };

  const handleDeleteDarkWebPost = (postId: string) => {
    const commentIds = db.darkWebComments.filter((c) => c.postId === postId).map((c) => c.id);
    const reactionIds = db.darkWebReactions.filter((r) => r.postId === postId).map((r) => r.id);
    mutateDb((prev) => ({
      ...prev,
      darkWebPosts: prev.darkWebPosts.filter((p) => p.id !== postId),
      darkWebComments: prev.darkWebComments.filter((c) => c.postId !== postId),
      darkWebReactions: prev.darkWebReactions.filter((r) => r.postId !== postId),
    }));
    runCloudOp(fsDeleteDarkWebPost(postId, commentIds, reactionIds), 'تعذر حذف المنشور.');
    addToast('warning', 'تم حذف المنشور من الدارك ويب.');
  };

  const handleCreateDarkWebComment = (params: {
    postId: string;
    gang: Gang;
    identityMode: DarkWebIdentityMode;
    content: string;
  }) => {
    const clean = params.content.trim();
    if (!clean) return;
    const isAdminActor = phoneSession?.kind === 'admin';
    const authorCitizenId = isAdminActor
      ? phoneAdminAccount?.id ?? 'acc-admin'
      : currentPhoneCitizen?.id ?? '';
    if (!authorCitizenId) return;
    const comment: DarkWebComment = {
      id: generateId('dwc'),
      postId: params.postId,
      gangId: params.gang.id,
      authorCitizenId,
      authorGangName: params.gang.name,
      authorGangColor: params.gang.color,
      identityMode: params.identityMode,
      content: clean.slice(0, 400),
      createdAt: new Date().toISOString(),
    };
    mutateDb((prev) => ({
      ...prev,
      darkWebComments: [...prev.darkWebComments, comment],
    }));
    runCloudOp(fsCreateDarkWebComment(comment), 'تعذر إرسال التعليق في الدارك ويب.');
  };

  const handleDeleteDarkWebComment = (commentId: string) => {
    mutateDb((prev) => ({
      ...prev,
      darkWebComments: prev.darkWebComments.filter((c) => c.id !== commentId),
    }));
    runCloudOp(fsDeleteDarkWebComment(commentId), 'تعذر حذف التعليق.');
  };

  const handleToggleDarkWebReaction = (postId: string, emoji: string, userId: string) => {
    const EMOJI_KEY: Record<string, string> = {
      '🔥': 'fire',
      '💀': 'skull',
      '👍': 'like',
      '👁️': 'eye',
      '💰': 'money',
    };
    const key = EMOJI_KEY[emoji] ?? 'react';
    const docId = `${postId}__${userId}__${key}`;
    const existingDoc = db.darkWebReactions.find(
      (r) => r.id === docId || (r.postId === postId && r.userId === userId && r.emoji === emoji)
    );
    const reactionDoc: DarkWebReaction = {
      id: existingDoc?.id ?? docId,
      postId,
      userId,
      emoji,
      createdAt: new Date().toISOString(),
    };
    const wasActive = Boolean(existingDoc);
    mutateDb((prev) => ({
      ...prev,
      darkWebReactions: wasActive
        ? prev.darkWebReactions.filter((r) => r.id !== reactionDoc.id)
        : [reactionDoc, ...prev.darkWebReactions],
    }));
    runCloudOp(
      fsToggleDarkWebReaction(reactionDoc, wasActive),
      'تعذر تحديث التفاعل.'
    );
  };

  // ==================== ENTITY & GANG FINANCIAL ACCOUNTS ====================

  const handleSaveEntityAccount = (account: EntityAccount, isNew: boolean) => {
    const log = makeLog(
      isNew ? 'إنشاء حساب مالي لجهة/عصابة' : 'تحديث حساب مالي',
      `${account.name} (${account.accountNumber})`
    );
    mutateDb((prev) => ({
      ...prev,
      entityAccounts: isNew
        ? [account, ...prev.entityAccounts]
        : prev.entityAccounts.map((a) => (a.id === account.id ? account : a)),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsSaveEntityAccount(account, isNew, log), 'تعذر حفظ الحساب المالي في السحابة.');
    addToast('success', isNew ? `تم إنشاء الحساب المالي "${account.name}".` : `تم تحديث "${account.name}".`);
  };

  const handleDeleteEntityAccount = (accountId: string) => {
    const target = db.entityAccounts.find((a) => a.id === accountId);
    const txIds = db.entityTransactions.filter((t) => t.accountId === accountId).map((t) => t.id);
    const log = makeLog('حذف حساب مالي', target?.name ?? accountId);
    mutateDb((prev) => ({
      ...prev,
      entityAccounts: prev.entityAccounts.filter((a) => a.id !== accountId),
      entityTransactions: prev.entityTransactions.filter((t) => t.accountId !== accountId),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsDeleteEntityAccount(accountId, txIds, log), 'تعذر حذف الحساب المالي.');
    addToast('warning', `تم حذف الحساب المالي "${target?.name ?? ''}".`);
  };

  const handleAdminAdjustEntityAccount = (
    accountId: string,
    mode: 'deposit' | 'withdraw' | 'set',
    amount: number,
    reason: string
  ): string | null => {
    const acc = db.entityAccounts.find((a) => a.id === accountId);
    if (!acc) return 'الحساب المالي غير موجود.';
    if (!Number.isFinite(amount) || amount < 0 || (mode !== 'set' && amount <= 0)) {
      return 'أدخل مبلغاً صحيحاً.';
    }
    let nextBalance = acc.balance ?? 0;
    if (mode === 'deposit') {
      nextBalance += amount;
    } else if (mode === 'withdraw') {
      if (nextBalance < amount) return 'رصيد الحساب المالي غير كافٍ للسحب.';
      nextBalance -= amount;
    } else {
      nextBalance = amount;
    }
    const tx: EntityTransaction = {
      id: generateId('etx'),
      accountId: acc.id,
      accountName: acc.name,
      direction: 'admin_adjust',
      amount,
      actorCitizenId: phoneAdminAccount?.id ?? currentUser?.id ?? 'acc-admin',
      actorName: phoneAdminAccount?.fullName ?? currentUser?.fullName ?? 'المسؤول العام',
      actorNationalId: 'ADMIN',
      reason:
        reason.trim() ||
        (mode === 'deposit'
          ? 'إيداع إداري'
          : mode === 'withdraw'
            ? 'سحب إداري'
            : `ضبط الرصيد إلى $${nextBalance}`),
      createdAt: new Date().toISOString(),
    };
    const log = makeLog(
      'تعديل رصيد حساب مالي',
      `${acc.name}: ${tx.reason} (الرصيد الجديد: $${nextBalance})`
    );
    mutateDb((prev) => ({
      ...prev,
      entityAccounts: prev.entityAccounts.map((a) =>
        a.id === acc.id ? { ...a, balance: nextBalance } : a
      ),
      entityTransactions: [tx, ...prev.entityTransactions],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(
      fsAdminAdjustEntityAccount(acc.id, nextBalance, tx, log),
      'تعذر تعديل رصيد الحساب المالي.'
    );
    addToast('success', `تم تحديث رصيد "${acc.name}" بنجاح.`);
    return null;
  };

  const handleCitizenEntityDeposit = (
    entityAccountId: string,
    amount: number,
    reason: string
  ): string | null => {
    const restrictedErr = getCitizenRestrictionError();
    if (restrictedErr) {
      addToast('error', restrictedErr);
      return restrictedErr;
    }
    if (!currentPhoneCitizen) return 'العملية متاحة لحسابات المواطنين.';
    const acc = db.entityAccounts.find((a) => a.id === entityAccountId);
    if (!acc) return 'الحساب المالي غير موجود.';
    const myNatId = currentPhoneCitizen.nationalId.trim();
    const mgr = (acc.managers ?? []).find(
      (m) =>
        m.citizenId === currentPhoneCitizen.id ||
        (m.nationalId && m.nationalId.trim() === myNatId)
    );
    if (!mgr || !mgr.canDeposit) return 'ليست لديك صلاحية الإيداع في هذا الحساب.';
    if (!Number.isFinite(amount) || amount <= 0) return 'أدخل مبلغاً أكبر من صفر.';
    const myBal = currentPhoneCitizen.balance ?? 0;
    if (myBal < amount) return `رصيدك الشخصي ($${myBal}) غير كافٍ للإيداع.`;

    const now = new Date().toISOString();
    const cleanReason = reason.trim() || `إيداع في حساب ${acc.name}`;
    const entityTx: EntityTransaction = {
      id: generateId('etx'),
      accountId: acc.id,
      accountName: acc.name,
      direction: 'deposit',
      amount,
      actorCitizenId: currentPhoneCitizen.id,
      actorName: getCitizenFullName(currentPhoneCitizen),
      actorNationalId: currentPhoneCitizen.nationalId,
      reason: cleanReason,
      createdAt: now,
    };
    const bankTx: BankTransaction = {
      id: generateId('tx'),
      fromCitizenId: currentPhoneCitizen.id,
      fromName: getCitizenFullName(currentPhoneCitizen),
      fromNationalId: currentPhoneCitizen.nationalId,
      toCitizenId: acc.id,
      toName: acc.name,
      toNationalId: acc.accountNumber,
      amount,
      reason: cleanReason,
      type: 'transfer',
      createdAt: now,
    };
    const citizenId = currentPhoneCitizen.id;
    const citizenNextBalance = myBal - amount;
    const entityNextBalance = (acc.balance ?? 0) + amount;
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) =>
        c.id === citizenId ? { ...c, balance: citizenNextBalance } : c
      ),
      entityAccounts: prev.entityAccounts.map((a) =>
        a.id === acc.id ? { ...a, balance: entityNextBalance } : a
      ),
      entityTransactions: [entityTx, ...prev.entityTransactions],
      bankTransactions: [bankTx, ...prev.bankTransactions],
    }));
    runCloudOp(
      fsCitizenEntityAccountTransfer({
        citizenId,
        citizenNextBalance,
        entityAccountId: acc.id,
        entityNextBalance,
        entityTx,
        bankTx,
      }),
      'تعذر إتمام الإيداع في السحابة.'
    );
    addToast('success', `تم إيداع $${amount.toLocaleString('en-US')} في حساب ${acc.name}.`);
    return null;
  };

  const handleCitizenEntityWithdraw = (
    entityAccountId: string,
    amount: number,
    reason: string
  ): string | null => {
    const restrictedErr = getCitizenRestrictionError();
    if (restrictedErr) {
      addToast('error', restrictedErr);
      return restrictedErr;
    }
    if (!currentPhoneCitizen) return 'العملية متاحة لحسابات المواطنين.';
    const acc = db.entityAccounts.find((a) => a.id === entityAccountId);
    if (!acc) return 'الحساب المالي غير موجود.';
    const myNatId = currentPhoneCitizen.nationalId.trim();
    const mgr = (acc.managers ?? []).find(
      (m) =>
        m.citizenId === currentPhoneCitizen.id ||
        (m.nationalId && m.nationalId.trim() === myNatId)
    );
    if (!mgr || !mgr.canWithdraw) return 'ليست لديك صلاحية السحب من هذا الحساب.';
    if (!Number.isFinite(amount) || amount <= 0) return 'أدخل مبلغاً أكبر من صفر.';
    const accBal = acc.balance ?? 0;
    if (accBal < amount) return `رصيد حساب ${acc.name} ($${accBal}) غير كافٍ للسحب.`;

    const now = new Date().toISOString();
    const cleanReason = reason.trim() || `سحب من حساب ${acc.name}`;
    const entityTx: EntityTransaction = {
      id: generateId('etx'),
      accountId: acc.id,
      accountName: acc.name,
      direction: 'withdraw',
      amount,
      actorCitizenId: currentPhoneCitizen.id,
      actorName: getCitizenFullName(currentPhoneCitizen),
      actorNationalId: currentPhoneCitizen.nationalId,
      reason: cleanReason,
      createdAt: now,
    };
    const bankTx: BankTransaction = {
      id: generateId('tx'),
      fromCitizenId: acc.id,
      fromName: acc.name,
      fromNationalId: acc.accountNumber,
      toCitizenId: currentPhoneCitizen.id,
      toName: getCitizenFullName(currentPhoneCitizen),
      toNationalId: currentPhoneCitizen.nationalId,
      amount,
      reason: cleanReason,
      type: 'transfer',
      createdAt: now,
    };
    const citizenId = currentPhoneCitizen.id;
    const citizenNextBalance = (currentPhoneCitizen.balance ?? 0) + amount;
    const entityNextBalance = accBal - amount;
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) =>
        c.id === citizenId ? { ...c, balance: citizenNextBalance } : c
      ),
      entityAccounts: prev.entityAccounts.map((a) =>
        a.id === acc.id ? { ...a, balance: entityNextBalance } : a
      ),
      entityTransactions: [entityTx, ...prev.entityTransactions],
      bankTransactions: [bankTx, ...prev.bankTransactions],
    }));
    runCloudOp(
      fsCitizenEntityAccountTransfer({
        citizenId,
        citizenNextBalance,
        entityAccountId: acc.id,
        entityNextBalance,
        entityTx,
        bankTx,
      }),
      'تعذر إتمام السحب في السحابة.'
    );
    addToast('success', `تم سحب $${amount.toLocaleString('en-US')} إلى حسابك الشخصي.`);
    return null;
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
    mutateDb((prev) => ({
      ...prev,
      emergencyReports: [report, ...prev.emergencyReports],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      emergencyReports: prev.emergencyReports.map((r) =>
        r.id === reportId ? { ...r, ...updates } : r
      ),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
      return 'دخول المسؤول العام متاح حصراً عبر تطبيق الإدارة في الهاتف، وليس من جهاز MDT.';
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
    phonePin?: string;
    jobId?: string;
    jobTitle?: string;
  }): Citizen => {
    const nationalId = generateUniqueNationalId(db.citizens);
    const personalPassword = payload.password?.trim() || generateCitizenPassword();
    const cleanPhonePin = payload.phonePin?.trim() ?? '';
    const hasInitialPin = /^\d{4}$/.test(cleanPhonePin);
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
      balance: 1000,
      mdtInstalled: false,
      installedApps: [],
      wallpaperId: 'ios-titanium',
      avatarUrl: '',
      jobId: resolvedJobId,
      jobTitle: resolvedJobTitle,
      ...(hasInitialPin
        ? {
            phonePin: cleanPhonePin,
            phoneSetupCompleted: true,
            phoneTheme: 'dark' as PhoneThemeMode,
            phoneLanguage: 'ar' as PhoneLanguage,
          }
        : {}),
    };
    const canCreateAsAdminOrAuthorized =
      phoneSession?.kind === 'admin' || currentUser?.agency === 'admin' || canManageCitizens;
    if (!canCreateAsAdminOrAuthorized) {
      addToast('error', 'إضافة المواطنين متاحة حصراً للمسؤول العام والمخولين.');
      return newCitizen;
    }
    const log = makeLog(
      'إضافة مواطن جديد',
      `${getCitizenFullName(newCitizen)} (الرقم الوطني: ${nationalId} — الوظيفة: ${resolvedJobTitle})`
    );
    mutateDb((prev) => ({
      ...prev,
      citizens: [newCitizen, ...prev.citizens],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) => (c.id === citizenId ? { ...c, ...updates } : c)),
      accounts: prev.accounts.map((a) =>
        syncedAccountIds.includes(a.id)
          ? {
              ...a,
              fullName: syncedFullName,
              ...(updates.password ? { password: updates.password } : {}),
            }
          : a
      ),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    const gangMemberIds = db.gangMembers
      .filter((gm) => gm.citizenId === citizenId)
      .map((gm) => gm.id);
    const chatGroupUpdates: { groupId: string; nextMemberIds: string[] }[] = [];
    const deletedChatGroupIds: string[] = [];
    db.chatGroups
      .filter((g) => g.memberIds.includes(citizenId))
      .forEach((g) => {
        const nextMemberIds = g.memberIds.filter((id) => id !== citizenId);
        if (nextMemberIds.length > 0) {
          chatGroupUpdates.push({ groupId: g.id, nextMemberIds });
        } else {
          deletedChatGroupIds.push(g.id);
        }
      });
    const deletedChatGroupMessageIds = db.chatGroupMessages
      .filter((m) => deletedChatGroupIds.includes(m.groupId))
      .map((m) => m.id);
    const affectedAccounts = db.accounts.filter((a) => a.citizenId === citizenId);
    const gangSupervisorId = db.gangSupervisors.find(
      (s) => s.citizenId === citizenId || s.id === `gsup-${citizenId}`
    )?.id;
    const log = makeLog(
      'حذف ملف مواطن',
      `تم حذف المواطن ${getCitizenFullName(target)} (${target.nationalId}) وكافة سجلاته.`
    );
    const affectedAccIds = new Set(affectedAccounts.map((a) => a.id));
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.filter((c) => c.id !== citizenId),
      records: prev.records.filter((r) => r.citizenId !== citizenId),
      warrants: prev.warrants.filter((w) => w.citizenId !== citizenId),
      assets: prev.assets.filter((a) => a.citizenId !== citizenId),
      policeRoster: prev.policeRoster.filter((o) => o.citizenId !== citizenId),
      healthRoster: prev.healthRoster.filter((o) => o.citizenId !== citizenId),
      healthReports: prev.healthReports.filter((hr) => hr.citizenId !== citizenId),
      gangMembers: prev.gangMembers.filter((gm) => gm.citizenId !== citizenId),
      gangSupervisors: gangSupervisorId
        ? prev.gangSupervisors.filter((s) => s.id !== gangSupervisorId)
        : prev.gangSupervisors,
      chatGroups: prev.chatGroups
        .filter((g) => !deletedChatGroupIds.includes(g.id))
        .map((g) =>
          g.memberIds.includes(citizenId)
            ? { ...g, memberIds: g.memberIds.filter((id) => id !== citizenId) }
            : g
        ),
      chatGroupMessages: prev.chatGroupMessages.filter(
        (m) => !deletedChatGroupIds.includes(m.groupId)
      ),
      accounts: prev.accounts.filter((a) => !affectedAccIds.has(a.id)),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
        log,
        gangMemberIds,
        chatGroupUpdates,
        deletedChatGroupIds,
        deletedChatGroupMessageIds,
        gangSupervisorId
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
    const actor =
      currentUser ?? (phoneSession?.kind === 'admin' ? phoneAdminAccount : null);
    if (!actor) return;
    const newAsset: CitizenAsset = {
      id: generateId('ast'),
      citizenId: payload.citizenId,
      type: payload.type,
      name: payload.name,
      notes: payload.notes,
      addedBy: actor.fullName,
      addedAt: new Date().toISOString(),
    };
    const citizen = db.citizens.find((c) => c.id === payload.citizenId);
    const log = makeLog(
      'إضافة ممتلك لمواطن',
      `${getCitizenFullName(citizen)} — ${payload.type}: ${payload.name}`,
      actor
    );
    mutateDb((prev) => ({
      ...prev,
      assets: [newAsset, ...prev.assets],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      assets: prev.assets.map((a) => (a.id === assetId ? { ...a, ...updates } : a)),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsUpdateAsset(assetId, updates, log), 'تعذر تحديث الممتلك في السحابة.');
    addToast('success', 'تم تحديث بيانات الممتلك.');
  };

  const handleDeleteAsset = (assetId: string) => {
    const target = db.assets.find((a) => a.id === assetId);
    const log = makeLog('حذف ممتلك مواطن', target ? target.name : assetId);
    mutateDb((prev) => ({
      ...prev,
      assets: prev.assets.filter((a) => a.id !== assetId),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    const actor =
      currentUser ?? (phoneSession?.kind === 'admin' ? phoneAdminAccount : null);
    if (!actor) return;
    const rankLabel =
      actor.agency === 'admin' ? 'المسؤول العام للنظام' : currentRankName;
    const newRec: CriminalRecord = {
      id: generateId('rec'),
      citizenId: payload.citizenId,
      charge: payload.charge,
      type: payload.type,
      fineAmount: payload.fineAmount,
      jailMonths: payload.jailMonths,
      status: payload.status,
      issuerName: actor.fullName,
      issuerRank: rankLabel,
      issuerAgency: actor.agency,
      createdAt: new Date().toISOString(),
    };
    const nextRecords = [newRec, ...db.records];
    const generalStatus = computeCitizenGeneralStatus(payload.citizenId, db.warrants, nextRecords);
    const cit = db.citizens.find((c) => c.id === payload.citizenId);
    const log = makeLog(
      payload.type === 'verdict' ? 'إصدار حكم قضائي' : 'تسجيل مخالفة',
      `${getCitizenFullName(cit)} — ${payload.charge}`,
      actor
    );
    mutateDb((prev) => ({
      ...prev,
      records: [newRec, ...prev.records],
      citizens: prev.citizens.map((c) =>
        c.id === payload.citizenId ? { ...c, generalStatus } : c
      ),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      records: prev.records.map((r) => (r.id === recordId ? { ...r, status } : r)),
      citizens:
        target && generalStatus
          ? prev.citizens.map((c) =>
              c.id === target.citizenId ? { ...c, generalStatus } : c
            )
          : prev.citizens,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      records: prev.records.filter((r) => r.id !== recordId),
      citizens:
        target && generalStatus
          ? prev.citizens.map((c) =>
              c.id === target.citizenId ? { ...c, generalStatus } : c
            )
          : prev.citizens,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    const actor =
      currentUser ?? (phoneSession?.kind === 'admin' ? phoneAdminAccount : null);
    if (!actor) return;
    const rankLabel =
      actor.agency === 'admin' ? 'المسؤول العام للنظام' : currentRankName;
    const newWarrant: Warrant = {
      id: generateId('war'),
      citizenId: payload.citizenId,
      reason: payload.reason,
      severity: payload.severity,
      requestingAgency: payload.requestingAgency,
      status: 'نشط',
      issuerName: actor.fullName,
      issuerRank: rankLabel,
      createdAt: new Date().toISOString(),
    };
    const nextWarrants = [newWarrant, ...db.warrants];
    const generalStatus = computeCitizenGeneralStatus(payload.citizenId, nextWarrants, db.records);
    const cit = db.citizens.find((c) => c.id === payload.citizenId);
    const log = makeLog(
      'إصدار تعميم مطلوب',
      `${getCitizenFullName(cit)} (${payload.requestingAgency} - ${payload.severity})`,
      actor
    );
    mutateDb((prev) => ({
      ...prev,
      warrants: [newWarrant, ...prev.warrants],
      citizens: prev.citizens.map((c) =>
        c.id === payload.citizenId ? { ...c, generalStatus } : c
      ),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(
      fsCreateWarrantWithStatus(newWarrant, payload.citizenId, generalStatus, log),
      'تعذر نشر مذكرة المطلوب في السحابة.'
    );
    addToast('success', 'تم نشر تعميم المطلوب وتحديث ملف المواطن.');
  };

  const handleUpdateWarrantStatus = (warrantId: string, status: WarrantStatus) => {
    const actor =
      currentUser ?? (phoneSession?.kind === 'admin' ? phoneAdminAccount : null);
    if (!actor) return;
    const target = db.warrants.find((w) => w.id === warrantId);
    const resolvedAt = new Date().toISOString();
    const resolvedBy = actor.fullName;
    const nextWarrants = db.warrants.map((w) =>
      w.id === warrantId ? { ...w, status, resolvedAt, resolvedBy } : w
    );
    const generalStatus = target
      ? computeCitizenGeneralStatus(target.citizenId, nextWarrants, db.records)
      : null;
    const cit = target ? db.citizens.find((c) => c.id === target.citizenId) : null;
    const log = makeLog(
      `تحديث مذكرة مطلوب (${status})`,
      `${getCitizenFullName(cit)} — بواسطة ${actor.fullName}`,
      actor
    );
    mutateDb((prev) => ({
      ...prev,
      warrants: prev.warrants.map((w) =>
        w.id === warrantId ? { ...w, status, resolvedAt, resolvedBy } : w
      ),
      citizens:
        target && generalStatus
          ? prev.citizens.map((c) =>
              c.id === target.citizenId ? { ...c, generalStatus } : c
            )
          : prev.citizens,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    const actor =
      currentUser ?? (phoneSession?.kind === 'admin' ? phoneAdminAccount : null);
    if (!actor) return 'يجب تسجيل الدخول أولاً.';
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
      doctorName: actor.fullName,
      doctorRank: actor.agency === 'admin' ? 'المسؤول العام للنظام' : currentRankName,
      notes: payload.notes.trim(),
      createdAt: new Date().toISOString(),
    };
    const log = makeLog(
      'إصدار تقرير صحي',
      `${getCitizenFullName(citizen)} (${citizen.nationalId}) — ${report.reportType}`,
      actor
    );
    mutateDb((prev) => ({
      ...prev,
      healthReports: [report, ...prev.healthReports],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsCreateHealthReport(report, log), 'تعذر حفظ التقرير الصحي في السحابة.');
    addToast('success', 'تم تسجيل التقرير الصحي في ملف المواطن.');
    return null;
  };

  const handleDeleteHealthReport = (reportId: string) => {
    const target = db.healthReports.find((r) => r.id === reportId);
    const log = makeLog('حذف تقرير صحي', target?.reportType ?? reportId);
    mutateDb((prev) => ({
      ...prev,
      healthReports: prev.healthReports.filter((r) => r.id !== reportId),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      policeRoster: [newOfficer, ...prev.policeRoster],
      accounts: newAccount ? mergeDocsById(prev.accounts, [newAccount]) : prev.accounts,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      policeRoster: prev.policeRoster.map((o) =>
        o.id === officerId ? { ...o, ...updates } : o
      ),
      accounts:
        syncedAccountIds.length > 0 && updates.rankId
          ? prev.accounts.map((a) =>
              syncedAccountIds.includes(a.id) ? { ...a, rankId: updates.rankId! } : a
            )
          : prev.accounts,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      policeRoster: prev.policeRoster.map((o) =>
        o.id === officerId ? { ...o, rankId: newRank.id } : o
      ),
      accounts:
        syncedAccountIds.length > 0
          ? prev.accounts.map((a) =>
              syncedAccountIds.includes(a.id) ? { ...a, rankId: newRank.id } : a
            )
          : prev.accounts,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    const delAccSet = new Set(accountIdsToDelete);
    mutateDb((prev) => ({
      ...prev,
      policeRoster: prev.policeRoster.filter((o) => o.id !== officerId),
      accounts: prev.accounts.filter((a) => !delAccSet.has(a.id)),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      departments: [...prev.departments, newDept],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      departments: prev.departments.map((d) => (d.id === id ? { id, ...payload } : d)),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      departments: prev.departments.filter((d) => d.id !== id),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
          balance: 1000,
          mdtInstalled: false,
          installedApps: [],
          wallpaperId: 'ios-titanium',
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
    mutateDb((prev) => ({
      ...prev,
      citizens: workingCitizens,
      policeRoster: workingRoster,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      settings: { ...prev.settings, googleSheetsCsvUrl: url },
    }));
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
    mutateDb((prev) => ({
      ...prev,
      healthRoster: [newOfficer, ...prev.healthRoster],
      accounts: newAccount ? mergeDocsById(prev.accounts, [newAccount]) : prev.accounts,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      healthRoster: prev.healthRoster.map((o) =>
        o.id === officerId ? { ...o, ...updates } : o
      ),
      accounts:
        syncedAccountIds.length > 0 && updates.rankId
          ? prev.accounts.map((a) =>
              syncedAccountIds.includes(a.id) ? { ...a, rankId: updates.rankId! } : a
            )
          : prev.accounts,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      healthRoster: prev.healthRoster.map((o) =>
        o.id === officerId ? { ...o, rankId: newRank.id } : o
      ),
      accounts:
        syncedAccountIds.length > 0
          ? prev.accounts.map((a) =>
              syncedAccountIds.includes(a.id) ? { ...a, rankId: newRank.id } : a
            )
          : prev.accounts,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    const delAccSet = new Set(accountIdsToDelete);
    mutateDb((prev) => ({
      ...prev,
      healthRoster: prev.healthRoster.filter((o) => o.id !== officerId),
      accounts: prev.accounts.filter((a) => !delAccSet.has(a.id)),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      healthDepartments: [...prev.healthDepartments, newDept],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      healthDepartments: prev.healthDepartments.map((d) =>
        d.id === id ? { id, ...payload } : d
      ),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      healthDepartments: prev.healthDepartments.filter((d) => d.id !== id),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
          balance: 1000,
          mdtInstalled: false,
          installedApps: [],
          wallpaperId: 'ios-titanium',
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
    mutateDb((prev) => ({
      ...prev,
      citizens: workingCitizens,
      healthRoster: workingRoster,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      settings: nextSettings,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsUpdateSettings(nextSettings, log), 'تعذر حفظ الإعدادات في السحابة.');
    addToast('success', 'تم حفظ إعدادات المدينة والأمان بنجاح.');
  };

  const handleTogglePhonesHacked = (hacked: boolean) => {
    const isAdminCaller = phoneSession?.kind === 'admin' || currentUser?.agency === 'admin';
    if (!isAdminCaller) {
      addToast('error', 'تفعيل أو إيقاف تهكير الهواتف متاح للأدمن فقط.');
      return;
    }
    const nowIso = new Date().toISOString();
    const actorName = phoneAdminAccount?.fullName ?? currentUser?.fullName ?? 'المسؤول العام';
    const nextSettings: SystemSettings = {
      ...db.settings,
      phonesHacked: hacked,
      phonesHackedAt: hacked ? nowIso : '',
      phonesHackedBy: hacked ? actorName : '',
    };
    const log = makeLog(
      hacked ? 'تفعيل تهكير الهواتف' : 'إلغاء تهكير الهواتف',
      hacked
        ? 'تم تفعيل حدث الجماعة المجهولة وانقطاع الكهرباء على هواتف المواطنين.'
        : 'تم إيقاف التهكير وإعادة هواتف المواطنين للوضع الطبيعي فوراً.'
    );
    mutateDb((prev) => ({
      ...prev,
      settings: nextSettings,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    if (hacked) {
      void resetCyberAttackPreserveLocations(actorName);
    }
    runCloudOp(fsUpdateSettings(nextSettings, log), 'تعذر تحديث حالة تهكير الهواتف في السحابة.');
    addToast(
      hacked ? 'warning' : 'success',
      hacked
        ? 'تم تفعيل وضع تهكير الهواتف وانقطاع الكهرباء على جميع المواطنين.'
        : 'تم إلغاء التهكير وإعادة الهواتف للوضع الطبيعي فوراً.'
    );
  };

  const handleRestorePhonesGridFromCyberTerminal = () => {
    if (!db.settings.phonesHacked) return;
    const nextSettings: SystemSettings = {
      ...db.settings,
      phonesHacked: false,
      phonesHackedAt: '',
      phonesHackedBy: '',
    };
    const log = makeLog(
      'استعادة الشبكة من جهاز فك التهكير',
      'تم فك تشفير واستعادة الكهرباء وشبكة الهواتف وإعادة تشغيل الهواتف.'
    );
    mutateDb((prev) => ({
      ...prev,
      settings: nextSettings,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsUpdateSettings(nextSettings, log), 'تعذر حفظ استعادة الشبكة في السحابة.');
    addToast('success', 'تمت استعادة الكهرباء وشبكة الهواتف وإلغاء شاشة الاختراق!');
  };

  const handleSetCitizenJail = async (payload: {
    citizenId: string;
    isJailed: boolean;
    reason?: string;
    durationMinutes?: number;
  }): Promise<string | null> => {
    const isAdminCaller = phoneSession?.kind === 'admin' || currentUser?.agency === 'admin';
    const isJusticeCaller = currentUser?.agency === 'justice';
    if (!isAdminCaller && !isJusticeCaller) {
      const errMsg = 'صلاحية السجن وفك السجن حصرية للقضاء والأدمن فقط.';
      addToast('error', errMsg);
      return errMsg;
    }
    const target = db.citizens.find((c) => c.id === payload.citizenId);
    if (!target) {
      return 'المواطن غير موجود.';
    }
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const mins = payload.isJailed
      ? Math.max(0, Math.min(10080, Math.round(Number(payload.durationMinutes) || 0)))
      : 0;
    const cleanReason = payload.isJailed
      ? (payload.reason ?? '').trim() || 'قرار احتجاز قضائي'
      : '';
    const jailEndsAt =
      payload.isJailed && mins > 0 ? new Date(nowMs + mins * 60_000).toISOString() : '';
    const actorLabel = isAdminCaller
      ? `${phoneAdminAccount?.fullName ?? currentUser?.fullName ?? 'المسؤول العام'} (الأدمن)`
      : `${currentUser?.fullName ?? 'القضاء'} (${currentRankName || 'القضاء'})`;
    const jailedByAgency: 'justice' | 'admin' | '' = payload.isJailed
      ? isAdminCaller
        ? 'admin'
        : 'justice'
      : '';

    const updates: Partial<Citizen> = {
      isJailed: payload.isJailed,
      jailReason: cleanReason,
      jailDurationMinutes: mins,
      jailedAt: payload.isJailed ? nowIso : '',
      jailEndsAt,
      jailedBy: payload.isJailed ? actorLabel : '',
      jailedByAgency,
    };

    const log = makeLog(
      payload.isJailed ? 'سجن مواطن' : 'فك سجن مواطن',
      payload.isJailed
        ? `${getCitizenFullName(target)} (${target.nationalId}) — السبب: ${cleanReason}${
            mins > 0 ? ` — المدة: ${mins} دقيقة` : ' — مفتوح حتى الإفراج'
          }`
        : `تم فك السجن والإفراج عن ${getCitizenFullName(target)} (${target.nationalId})`
    );

    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) => (c.id === target.id ? { ...c, ...updates } : c)),
      logs: [log, ...prev.logs].slice(0, 250),
    }));

    try {
      await fsUpdateCitizen(target.id, updates, log);
    } catch (err) {
      console.error('[handleSetCitizenJail]', err);
      if (isFirestoreQuotaError(err)) {
        addToast('error', 'تم بلوغ الحد اليومي المجاني لقاعدة البيانات، تعذر الحفظ السحابي.');
        return 'تعذر الحفظ السحابي بسبب حد القراءة/الكتابة.';
      }
      const msg = err instanceof Error ? err.message : 'تعذر حفظ حالة السجن في السحابة.';
      addToast('error', msg);
      return msg;
    }

    addToast(
      payload.isJailed ? 'warning' : 'success',
      payload.isJailed
        ? `تم سجن ${getCitizenFullName(target)} وحظر هاتفه بنجاح.`
        : `تم فك السجن عن ${getCitizenFullName(target)} وإعادة تفعيل هاتفه.`
    );
    return null;
  };

  const handleChangeAdminPassword = (newPassword: string) => {
    const adminAcc = db.accounts.find((a) => a.agency === 'admin');
    if (!adminAcc) return;
    const log = makeLog('تغيير كلمة مرور المسؤول', 'تم تحديث كلمة المرور بنجاح.');
    mutateDb((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) =>
        a.id === adminAcc.id ? { ...a, password: newPassword } : a
      ),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
      chatGroupIds: db.chatGroups.map((g) => g.id),
      chatGroupMessageIds: db.chatGroupMessages.map((m) => m.id),
      chatPresenceIds: db.chatPresence.map((p) => p.id),
      emergencyReportIds: db.emergencyReports.map((r) => r.id),
      healthReportIds: db.healthReports.map((hr) => hr.id),
      taghreedaProfileIds: db.taghreedaProfiles.map((p) => p.id),
      tweetIds: db.tweets.map((t) => t.id),
      tweetLikeIds: db.tweetLikes.map((l) => l.id),
      tweetCommentIds: db.tweetComments.map((c) => c.id),
      taghreedaFollowIds: db.taghreedaFollows.map((f) => f.id),
      tikbookProfileIds: db.tikbookProfiles.map((p) => p.id),
      tikbookVideoIds: db.tikbookVideos.map((v) => v.id),
      tikbookLikeIds: db.tikbookLikes.map((l) => l.id),
      tikbookCommentIds: db.tikbookComments.map((c) => c.id),
      tikbookCommentLikeIds: db.tikbookCommentLikes.map((l) => l.id),
      tikbookFollowIds: db.tikbookFollows.map((f) => f.id),
      tikbookLiveStreamIds: db.tikbookLiveStreams.map((s) => s.id),
      tikbookLiveMessageIds: db.tikbookLiveMessages.map((m) => m.id),
      tikbookLiveSpeechLogIds: db.tikbookLiveSpeechLogs.map((l) => l.id),
      tikbookLiveGiftRecordIds: db.tikbookLiveGiftRecords.map((r) => r.id),
      tikbookLiveBanIds: db.tikbookLiveBans.map((b) => b.id),
      tikbookLiveViewerIds: db.tikbookLiveViewers.map((v) => v.id),
      mapPinIds: db.mapPins.map((p) => p.id),
      ministryAnnouncementIds: db.ministryAnnouncements.map((a) => a.id),
      gangIds: db.gangs.map((g) => g.id),
      gangRankIds: db.gangRanks.map((r) => r.id),
      gangMemberIds: db.gangMembers.map((m) => m.id),
      gangMessageIds: db.gangMessages.map((m) => m.id),
      gangAnnouncementIds: db.gangAnnouncements.map((a) => a.id),
      gangSupervisorIds: db.gangSupervisors.map((s) => s.id),
      gangBroadcastLogIds: db.gangBroadcastLogs.map((l) => l.id),
      turfZoneIds: db.turfZones.map((z) => z.id),
      darkWebPostIds: db.darkWebPosts.map((p) => p.id),
      darkWebCommentIds: db.darkWebComments.map((c) => c.id),
      darkWebReactionIds: db.darkWebReactions.map((r) => r.id),
      entityAccountIds: db.entityAccounts.map((a) => a.id),
      entityTransactionIds: db.entityTransactions.map((tx) => tx.id),
      cryptoAssetIds: db.cryptoAssets.map((a) => a.id),
      cryptoHoldingIds: db.cryptoHoldings.map((h) => h.id),
      cryptoNewsIds: db.cryptoNews.map((n) => n.id),
      cryptoTransactionIds: db.cryptoTransactions.map((tx) => tx.id),
      marketListingIds: db.marketListings.map((l) => l.id),
      cityBillIds: db.cityBills.map((b) => b.id),
      jobApplicationIds: db.jobApplications.map((a) => a.id),
      rideRequestIds: db.rideRequests.map((r) => r.id),
      taxiDriverApplicationIds: db.taxiDriverApplications.map((a) => a.id),
      citizenNoteIds: db.citizenNotes.map((n) => n.id),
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
        chatGroups: Array.isArray(parsed.chatGroups) ? parsed.chatGroups : [],
        chatGroupMessages: Array.isArray(parsed.chatGroupMessages) ? parsed.chatGroupMessages : [],
        chatPresence: Array.isArray(parsed.chatPresence) ? parsed.chatPresence : [],
        emergencyReports: Array.isArray(parsed.emergencyReports) ? parsed.emergencyReports : [],
        healthReports: Array.isArray(parsed.healthReports) ? parsed.healthReports : [],
        taghreedaProfiles: Array.isArray(parsed.taghreedaProfiles) ? parsed.taghreedaProfiles : [],
        tweets: Array.isArray(parsed.tweets) ? parsed.tweets : [],
        tweetLikes: Array.isArray(parsed.tweetLikes) ? parsed.tweetLikes : [],
        tweetComments: Array.isArray(parsed.tweetComments) ? parsed.tweetComments : [],
        taghreedaFollows: Array.isArray(parsed.taghreedaFollows) ? parsed.taghreedaFollows : [],
        tikbookProfiles: Array.isArray(parsed.tikbookProfiles) ? parsed.tikbookProfiles : [],
        tikbookVideos: Array.isArray(parsed.tikbookVideos) ? parsed.tikbookVideos : [],
        tikbookLikes: Array.isArray(parsed.tikbookLikes) ? parsed.tikbookLikes : [],
        tikbookComments: Array.isArray(parsed.tikbookComments) ? parsed.tikbookComments : [],
        tikbookCommentLikes: Array.isArray(parsed.tikbookCommentLikes) ? parsed.tikbookCommentLikes : [],
        tikbookFollows: Array.isArray(parsed.tikbookFollows) ? parsed.tikbookFollows : [],
        tikbookLiveStreams: Array.isArray(parsed.tikbookLiveStreams) ? parsed.tikbookLiveStreams : [],
        tikbookLiveMessages: Array.isArray(parsed.tikbookLiveMessages) ? parsed.tikbookLiveMessages : [],
        tikbookLiveSpeechLogs: Array.isArray(parsed.tikbookLiveSpeechLogs) ? parsed.tikbookLiveSpeechLogs : [],
        tikbookLiveGiftRecords: Array.isArray(parsed.tikbookLiveGiftRecords) ? parsed.tikbookLiveGiftRecords : [],
        tikbookLiveBans: Array.isArray(parsed.tikbookLiveBans) ? parsed.tikbookLiveBans : [],
        tikbookLiveViewers: Array.isArray(parsed.tikbookLiveViewers) ? parsed.tikbookLiveViewers : [],
        mapPins: Array.isArray(parsed.mapPins) ? parsed.mapPins : [],
        ministryAnnouncements: Array.isArray(parsed.ministryAnnouncements)
          ? parsed.ministryAnnouncements
          : [],
        gangs: Array.isArray(parsed.gangs) ? parsed.gangs : [],
        gangRanks: Array.isArray(parsed.gangRanks) ? parsed.gangRanks : [],
        gangMembers: Array.isArray(parsed.gangMembers) ? parsed.gangMembers : [],
        gangMessages: Array.isArray(parsed.gangMessages) ? parsed.gangMessages : [],
        gangAnnouncements: Array.isArray(parsed.gangAnnouncements) ? parsed.gangAnnouncements : [],
        gangSupervisors: Array.isArray(parsed.gangSupervisors) ? parsed.gangSupervisors : [],
        gangBroadcastLogs: Array.isArray(parsed.gangBroadcastLogs) ? parsed.gangBroadcastLogs : [],
        turfZones: Array.isArray(parsed.turfZones) ? parsed.turfZones : [],
        darkWebPosts: Array.isArray(parsed.darkWebPosts) ? parsed.darkWebPosts : [],
        darkWebComments: Array.isArray(parsed.darkWebComments) ? parsed.darkWebComments : [],
        darkWebReactions: Array.isArray(parsed.darkWebReactions) ? parsed.darkWebReactions : [],
        entityAccounts: Array.isArray(parsed.entityAccounts) ? parsed.entityAccounts : [],
        entityTransactions: Array.isArray(parsed.entityTransactions) ? parsed.entityTransactions : [],
        cryptoAssets:
          Array.isArray(parsed.cryptoAssets) && parsed.cryptoAssets.length > 0
            ? parsed.cryptoAssets
            : INITIAL_SEED_DATA.cryptoAssets,
        cryptoSettings: parsed.cryptoSettings ?? INITIAL_SEED_DATA.cryptoSettings,
        cryptoHoldings: Array.isArray(parsed.cryptoHoldings) ? parsed.cryptoHoldings : [],
        cryptoNews: Array.isArray(parsed.cryptoNews)
          ? parsed.cryptoNews
          : INITIAL_SEED_DATA.cryptoNews,
        cryptoTransactions: Array.isArray(parsed.cryptoTransactions)
          ? parsed.cryptoTransactions
          : [],
        marketListings: Array.isArray(parsed.marketListings) ? parsed.marketListings : [],
        cityBills: Array.isArray(parsed.cityBills) ? parsed.cityBills : [],
        jobApplications: Array.isArray(parsed.jobApplications) ? parsed.jobApplications : [],
        rideRequests: Array.isArray(parsed.rideRequests) ? parsed.rideRequests : [],
        taxiDriverApplications: Array.isArray(parsed.taxiDriverApplications)
          ? parsed.taxiDriverApplications
          : [],
        citizenNotes: Array.isArray(parsed.citizenNotes) ? parsed.citizenNotes : [],
      };
      const snapshotIds = buildExistingIdsSnapshot();
      const importedProvinces: ProvinceDoc[] = nextDb.provinces.map((name, i) => ({
        id: generateId('prov'),
        name,
        order: i,
      }));
      mutateDb(() => nextDb, importedProvinces);
      runCloudOp(
        fsReplaceEntireDatabase(nextDb, snapshotIds),
        'تعذر رفع النسخة الاحتياطية إلى السحابة.'
      );
      addToast('success', 'تم استيراد النسخة الاحتياطية ومزامنتها سحابياً.');
    } catch {
      addToast('error', 'تعذر قراءة ملف JSON. تأكد من سلامة الملف.');
    }
  };

  const handleResetDemoData = () => {
    const snapshotIds = buildExistingIdsSnapshot();
    const seedProvinces: ProvinceDoc[] = INITIAL_SEED_DATA.provinces.map((name, i) => ({
      id: generateId('prov'),
      name,
      order: i,
    }));
    mutateDb(() => INITIAL_SEED_DATA, seedProvinces);
    runCloudOp(
      fsReplaceEntireDatabase(INITIAL_SEED_DATA, snapshotIds),
      'تعذر إعادة ضبط البيانات السحابية.'
    );
    addToast('info', 'تمت إعادة ضبط البيانات التجريبية الافتراضية في السحابة.');
  };

  // Police Ranks CRUD
  const handleAddPoliceRank = (name: string) => {
    const maxOrder = db.policeRanks.reduce((m, r) => Math.max(m, r.order), 0);
    const newRank = { id: generateId('pr'), name, order: maxOrder + 1 };
    const log = makeLog('إضافة رتبة شرطة', name);
    mutateDb((prev) => ({
      ...prev,
      policeRanks: [...prev.policeRanks, newRank],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsSavePoliceRank(newRank, true, log), 'تعذر إضافة الرتبة في السحابة.');
    addToast('success', `تمت إضافة الرتبة: ${name}`);
  };

  const handleUpdatePoliceRank = (id: string, name: string) => {
    const target = db.policeRanks.find((r) => r.id === id);
    if (!target) return;
    mutateDb((prev) => ({
      ...prev,
      policeRanks: prev.policeRanks.map((r) => (r.id === id ? { ...r, name } : r)),
    }));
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
    mutateDb((prev) => ({ ...prev, policeRanks: reordered }));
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
    const reorderedRemaining = remaining.map((r, i) => ({ ...r, order: i + 1 }));
    mutateDb((prev) => ({ ...prev, policeRanks: reorderedRemaining }));
    runCloudOp(fsDeletePoliceRank(id, remaining), 'تعذر حذف الرتبة من السحابة.');
    addToast('warning', 'تم حذف الرتبة.');
    return null;
  };

  // Health Ranks CRUD
  const handleAddHealthRank = (name: string) => {
    const maxOrder = db.healthRanks.reduce((m, r) => Math.max(m, r.order), 0);
    const newRank = { id: generateId('hr'), name, order: maxOrder + 1 };
    const log = makeLog('إضافة رتبة صحية', name);
    mutateDb((prev) => ({
      ...prev,
      healthRanks: [...prev.healthRanks, newRank],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsSaveHealthRank(newRank, true, log), 'تعذر إضافة الرتبة الصحية.');
    addToast('success', `تمت إضافة الرتبة الصحية: ${name}`);
  };

  const handleUpdateHealthRank = (id: string, name: string) => {
    const target = db.healthRanks.find((r) => r.id === id);
    if (!target) return;
    mutateDb((prev) => ({
      ...prev,
      healthRanks: prev.healthRanks.map((r) => (r.id === id ? { ...r, name } : r)),
    }));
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
    mutateDb((prev) => ({ ...prev, healthRanks: reordered }));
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
    const reorderedRemaining = remaining.map((r, i) => ({ ...r, order: i + 1 }));
    mutateDb((prev) => ({ ...prev, healthRanks: reorderedRemaining }));
    runCloudOp(fsDeleteHealthRank(id, remaining), 'تعذر حذف الرتبة الصحية.');
    addToast('warning', 'تم حذف الرتبة الصحية.');
    return null;
  };

  // Judge Ranks CRUD
  const handleAddJudgeRank = (name: string, permissions: JudgePermissions) => {
    const maxOrder = db.judgeRanks.reduce((m, r) => Math.max(m, r.order), 0);
    const newRank = { id: generateId('jr'), name, order: maxOrder + 1, permissions };
    const log = makeLog('إضافة رتبة قضائية', name);
    mutateDb((prev) => ({
      ...prev,
      judgeRanks: [...prev.judgeRanks, newRank],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      judgeRanks: prev.judgeRanks.map((r) =>
        r.id === id ? { ...r, name, permissions } : r
      ),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      judgeRanks: prev.judgeRanks.filter((r) => r.id !== id),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      accounts: [...prev.accounts, newAcc],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    mutateDb((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => (a.id === id ? updated : a)),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsSaveAccount(updated, false, log), 'تعذر تحديث الصلاحية في السحابة.');
    addToast('success', 'تم تحديث صلاحية الدخول.');
    return null;
  };

  const handleDeleteAccount = (id: string) => {
    const target = db.accounts.find((a) => a.id === id);
    const log = makeLog('حذف حساب مستخدم', target?.fullName ?? id);
    mutateDb((prev) => ({
      ...prev,
      accounts: prev.accounts.filter((a) => a.id !== id),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsDeleteAccount(id, log), 'تعذر حذف الحساب من السحابة.');
    addToast('warning', 'تم حذف الحساب.');
  };

  // Jobs & Entities CRUD (Admin Only)
  const handleAddJob = (payload: {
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
  }): string | null => {
    if (phoneSession?.kind !== 'admin') return 'إدارة الوظائف والجهات متاحة حصراً للمسؤول العام.';
    const cleanName = payload.name.trim();
    if (!cleanName) return 'يرجى إدخال مسمى الجهة أو الوظيفة.';
    if (cleanName === DEFAULT_JOB_TITLE) {
      return 'هذا المسمى محفوظ للخيار الافتراضي في النظام.';
    }
    if (db.jobs.some((j) => j.name.trim().toLowerCase() === cleanName.toLowerCase())) {
      return 'هذه الجهة أو الوظيفة موجودة بالفعل في القائمة المعتمدة.';
    }
    const maxOrder = db.jobs.reduce((m, j) => Math.max(m, j.order), 0);
    const newJob: JobDefinition = {
      id: generateId('job'),
      name: cleanName,
      entityType: payload.entityType ?? 'job',
      sector: payload.sector.trim(),
      entityIcon: payload.entityIcon ?? 'briefcase',
      cardColor: payload.cardColor ?? 'indigo',
      description: payload.description.trim(),
      discordChannelUrl: payload.discordChannelUrl?.trim() ?? '',
      requirements: payload.requirements?.trim() ?? '',
      isOpen: payload.isOpen ?? true,
      discordGuildId: payload.discordGuildId?.trim() ?? '',
      discordChannelId: payload.discordChannelId?.trim() ?? '',
      discordWebhookUrl: payload.discordWebhookUrl?.trim() ?? '',
      order: maxOrder + 1,
      createdAt: new Date().toISOString(),
    };
    const log = makeLog('إضافة وظيفة أو جهة جديدة', `${newJob.name}${newJob.sector ? ` (${newJob.sector})` : ''}`);
    mutateDb((prev) => ({
      ...prev,
      jobs: [...prev.jobs, newJob],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(fsCreateJob(newJob, log), 'تعذر حفظ الجهة الجديدة في السحابة.');
    addToast('success', `تمت إضافة: ${newJob.name}`);
    return null;
  };

  const handleUpdateJob = (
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
  ): string | null => {
    if (phoneSession?.kind !== 'admin') return 'إدارة الوظائف والجهات متاحة حصراً للمسؤول العام.';
    const existing = db.jobs.find((j) => j.id === jobId);
    if (!existing) return 'الجهة أو الوظيفة غير موجودة.';
    const cleanName = payload.name.trim();
    if (!cleanName) return 'يرجى إدخال مسمى الجهة أو الوظيفة.';
    if (cleanName === DEFAULT_JOB_TITLE) {
      return 'هذا المسمى محفوظ للخيار الافتراضي في النظام.';
    }
    if (
      db.jobs.some(
        (j) => j.id !== jobId && j.name.trim().toLowerCase() === cleanName.toLowerCase()
      )
    ) {
      return 'توجد جهة أو وظيفة أخرى بنفس الاسم.';
    }
    const affectedCitizenIds = db.citizens
      .filter((c) => c.jobId === jobId)
      .map((c) => c.id);
    const updatedJob: JobDefinition = {
      ...existing,
      name: cleanName,
      entityType: payload.entityType ?? existing.entityType ?? 'job',
      sector: payload.sector.trim(),
      entityIcon: payload.entityIcon ?? existing.entityIcon ?? 'briefcase',
      cardColor: payload.cardColor ?? existing.cardColor ?? 'indigo',
      description: payload.description.trim(),
      discordChannelUrl:
        payload.discordChannelUrl !== undefined
          ? payload.discordChannelUrl.trim()
          : existing.discordChannelUrl ?? '',
      requirements: payload.requirements !== undefined ? payload.requirements.trim() : existing.requirements ?? '',
      isOpen: payload.isOpen !== undefined ? payload.isOpen : existing.isOpen ?? true,
      discordGuildId:
        payload.discordGuildId !== undefined ? payload.discordGuildId.trim() : existing.discordGuildId ?? '',
      discordChannelId:
        payload.discordChannelId !== undefined ? payload.discordChannelId.trim() : existing.discordChannelId ?? '',
      discordWebhookUrl:
        payload.discordWebhookUrl !== undefined ? payload.discordWebhookUrl.trim() : existing.discordWebhookUrl ?? '',
    };
    const log = makeLog(
      'تعديل جهة أو وظيفة',
      `${existing.name} ← ${cleanName} (تحديث ${affectedCitizenIds.length} مواطن)`
    );
    mutateDb((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) => (j.id === jobId ? updatedJob : j)),
      citizens: prev.citizens.map((c) =>
        c.jobId === jobId ? { ...c, jobTitle: cleanName } : c
      ),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    runCloudOp(
      fsUpdateJobWithCitizenSync(updatedJob, affectedCitizenIds, log),
      'تعذر تحديث البيانات في السحابة.'
    );
    addToast('success', `تم تحديث: ${cleanName}`);
    return null;
  };

  const handleDeleteJob = (jobId: string) => {
    if (phoneSession?.kind !== 'admin') return;
    const target = db.jobs.find((j) => j.id === jobId);
    if (!target) return;
    const affectedCitizenIds = db.citizens
      .filter((c) => c.jobId === jobId)
      .map((c) => c.id);
    const log = makeLog(
      'حذف وظيفة معتمدة',
      `تم حذف "${target.name}" مع الإبقاء على مسمى الوظيفة محفوظاً للمواطنين (${affectedCitizenIds.length}).`
    );
    mutateDb((prev) => ({
      ...prev,
      jobs: prev.jobs.filter((j) => j.id !== jobId),
      citizens: prev.citizens.map((c) =>
        c.jobId === jobId ? { ...c, jobId: '' } : c
      ),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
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
    const nextProvinceDocs = [...provinceDocs, newProv];
    mutateDb(
      (prev) => ({
        ...prev,
        provinces: [...prev.provinces, newProv.name],
        logs: [log, ...prev.logs].slice(0, 250),
      }),
      nextProvinceDocs
    );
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
    const nextProvinceDocs = provinceDocs.map((p) =>
      p.id === targetDoc.id ? { ...p, name: trimmed } : p
    );
    mutateDb(
      (prev) => ({
        ...prev,
        provinces: prev.provinces.map((p) => (p === oldName ? trimmed : p)),
        citizens: prev.citizens.map((c) =>
          c.province === oldName ? { ...c, province: trimmed } : c
        ),
        logs: [log, ...prev.logs].slice(0, 250),
      }),
      nextProvinceDocs
    );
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
    const nextProvinceDocs = provinceDocs.filter((p) => p.id !== targetDoc.id);
    mutateDb(
      (prev) => ({
        ...prev,
        provinces: prev.provinces.filter((p) => p !== name),
        logs: [log, ...prev.logs].slice(0, 250),
      }),
      nextProvinceDocs
    );
    runCloudOp(fsDeleteProvince(targetDoc.id, log), 'تعذر حذف المحافظة من السحابة.');
    addToast('warning', `تم حذف محافظة: ${name}`);
    return null;
  };

  // ==================== CRYPTO / INVESTMENTS MARKET ENGINE & HANDLERS ====================

  const stepCryptoAssetPrice = (
    asset: CryptoAsset,
    mode: 'auto' | 'rally' | 'drop' | 'crash' = 'auto',
    cohortBias: -1 | 0 | 1 = 0
  ): CryptoAsset => {
    const base = Math.max(0.05, asset.currentPrice);
    const baselinePrices: Record<string, number> = {
      'crypto-btcx': 4250,
      'crypto-ethp': 1840,
      'crypto-rylc': 320,
      'crypto-nova': 105,
    };
    const refPrice = baselinePrices[asset.id] ?? asset.priceHistory?.[0] ?? base;
    const ratio = refPrice > 0 ? base / refPrice : 1;
    let pct = 0;

    if (mode === 'rally') {
      pct = 0.06 + Math.random() * 0.06;
    } else if (mode === 'drop') {
      pct = -(0.10 + Math.random() * 0.12);
    } else if (mode === 'crash') {
      pct = -(0.28 + Math.random() * 0.22);
    } else {
      const r = Math.random();
      const biasShift = cohortBias === 1 ? 0.08 : cohortBias === -1 ? -0.08 : 0;

      // Mean-reversion recovery boost when deeply discounted below baseline
      if (ratio < 0.85) {
        if (r < 0.72 + Math.max(0, biasShift)) {
          pct = 0.035 + Math.random() * 0.05;
        } else if (r < 0.92) {
          pct = 0.005 + Math.random() * 0.023;
        } else {
          pct = -(0.01 + Math.random() * 0.015);
        }
      } else if (asset.rallyStreak >= 6) {
        // Overheated rally -> higher chance of healthy correction or sharp crash
        if (r < Math.max(0.12, 0.22 + biasShift)) {
          pct = 0.012 + Math.random() * 0.018;
        } else if (r < 0.7) {
          pct = -(0.04 + Math.random() * 0.045);
        } else {
          pct = -(0.095 + Math.random() * 0.065);
        }
      } else if (asset.rallyStreak >= 3) {
        // Healthy mid-trend with genuine continuation vs pullback risk
        if (r < 0.52 + biasShift) {
          pct = 0.018 + Math.random() * 0.03;
        } else if (r < 0.75) {
          pct = -(0.015 + Math.random() * 0.03);
        } else {
          pct = -(0.045 + Math.random() * 0.04);
        }
      } else {
        // Early / neutral phase -> constructive growth waves mixed with pullbacks
        if (r < 0.58 + biasShift) {
          pct = 0.016 + Math.random() * 0.028;
        } else if (r < 0.8) {
          pct = -0.012 + Math.random() * 0.026;
        } else {
          pct = -(0.025 + Math.random() * 0.035);
        }
      }
    }

    const rawNext = base * (1 + pct);
    const minFloor = asset.id === 'crypto-rylc' || asset.id === 'crypto-nova' ? 0.15 : 1;
    const bounded = Math.max(minFloor, Math.min(250000, rawNext));
    const nextPrice =
      bounded >= 10
        ? Math.round(bounded * 100) / 100
        : Math.round(bounded * 10000) / 10000;
    const changePct =
      asset.currentPrice > 0
        ? Math.round(((nextPrice - asset.currentPrice) / asset.currentPrice) * 10000) / 100
        : 0;
    const nextStreak = pct > 0 ? asset.rallyStreak + 1 : 0;
    const marketStatus =
      changePct <= -5 || nextStreak >= 6
        ? 'crash_risk'
        : Math.abs(changePct) >= 3.2 || nextStreak >= 4
        ? 'volatile'
        : 'bullish';
    const nextHistory = [...(asset.priceHistory ?? []), nextPrice].slice(-40);

    return {
      ...asset,
      previousPrice: asset.currentPrice,
      currentPrice: nextPrice,
      changePercent: changePct,
      marketStatus,
      rallyStreak: nextStreak,
      priceHistory: nextHistory,
      updatedAt: new Date().toISOString(),
    };
  };

  // Throttled Quota-Safe Live Market Simulation (max 1 write batch per ~58s when Investments or Admin Market is active)
  useEffect(() => {
    if (
      !isCloudReady ||
      deviceMode !== 'phone' ||
      !phoneSession ||
      !db.cryptoSettings.tradingEnabled ||
      (activePhoneApp !== 'investments' && activePhoneApp !== 'admin_app')
    ) {
      return;
    }

    const runMarketTickIfDue = () => {
      const currentAssets = dbRef.current.cryptoAssets;
      if (currentAssets.length === 0) return;
      const latestUpdateMs = currentAssets.reduce((max, a) => {
        const ms = Date.parse(a.updatedAt);
        return Number.isFinite(ms) ? Math.max(max, ms) : max;
      }, 0);
      if (Date.now() - latestUpdateMs < 58_000) return;

      const count = currentAssets.length;
      const leaderIdx = count > 0 ? Math.floor(Math.random() * count) : -1;
      const coolingIdx =
        count > 1 ? (leaderIdx + 1 + Math.floor(Math.random() * (count - 1))) % count : -1;

      const updatedAssets = currentAssets.map((asset, idx) => {
        const bias: -1 | 0 | 1 = idx === leaderIdx ? 1 : idx === coolingIdx ? -1 : 0;
        return stepCryptoAssetPrice(asset, 'auto', bias);
      });
      mutateDb((prev) => ({
        ...prev,
        cryptoAssets: updatedAssets,
      }));
      fsSaveCryptoAssets(updatedAssets).catch(() => {
        // Ignore transient market tick conflicts
      });
    };

    const initialTimer = window.setTimeout(runMarketTickIfDue, 8000);
    const interval = window.setInterval(runMarketTickIfDue, 60_000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [
    isCloudReady,
    deviceMode,
    phoneSession?.kind,
    activePhoneApp,
    db.cryptoSettings.tradingEnabled,
  ]);

  const handleBuyCrypto = async (
    assetId: string,
    principalUsd: number
  ): Promise<string | null> => {
    const restrictedErr = getCitizenRestrictionError();
    if (restrictedErr) {
      addToast('error', restrictedErr);
      return restrictedErr;
    }
    if (phoneSession?.kind !== 'citizen' || !currentPhoneCitizen) {
      return 'التداول متاح لحسابات المواطنين المرتبطة برصيد بنكي.';
    }
    if (!db.cryptoSettings.tradingEnabled) {
      return 'تم إيقاف التداول مؤقتاً من لوحة الإدارة.';
    }
    const asset = db.cryptoAssets.find((a) => a.id === assetId);
    if (!asset || asset.currentPrice <= 0) {
      return 'العملة الرقمية المطلوبة غير متوفرة حالياً.';
    }
    const baseCost = Math.round(Number(principalUsd) * 100) / 100;
    if (!Number.isFinite(baseCost) || baseCost <= 0) {
      return 'مبلغ الاستثمار غير صالح.';
    }

    const buyUnitPrice =
      Math.round(asset.currentPrice * (1 + db.cryptoSettings.buySpreadPercent / 100) * 10000) /
      10000;
    const buyFee =
      Math.round(baseCost * (db.cryptoSettings.buyFeePercent / 100) * 100) / 100;
    const totalDebit = Math.round((baseCost + buyFee) * 100) / 100;

    const existingHolding = db.cryptoHoldings.find(
      (h) => h.citizenId === currentPhoneCitizen.id && h.assetId === asset.id
    );
    const activeInvested = existingHolding?.totalInvestedAmount ?? 0;
    if (activeInvested + baseCost > db.cryptoSettings.maxInvestmentPerCoin + 0.001) {
      return `تجاوزت الحد الأقصى المسموح للاستثمار في ${asset.symbol} (${formatCurrency(
        db.cryptoSettings.maxInvestmentPerCoin
      )}).`;
    }

    const currentBalance = currentPhoneCitizen.balance ?? 0;
    if (totalDebit > currentBalance + 0.001) {
      return 'رصيدك البنكي لا يكفي لتغطية قيمة الشراء والعمولة.';
    }

    const qtyBought = Number((baseCost / buyUnitPrice).toFixed(6));
    if (qtyBought <= 0) {
      return 'الكمية المحسوبة صغيرة جداً، يرجى زيادة المبلغ.';
    }

    const nowIso = new Date().toISOString();
    const cooldownUntil = new Date(
      Date.now() + Math.max(0, db.cryptoSettings.cooldownMinutes) * 60000
    ).toISOString();

    const prevQty = existingHolding?.quantity ?? 0;
    const nextQty = Number((prevQty + qtyBought).toFixed(6));
    const nextInvested = Math.round((activeInvested + baseCost) * 100) / 100;
    const nextCostWithFees =
      Math.round(((existingHolding?.totalCostWithFees ?? 0) + totalDebit) * 100) / 100;
    const nextAvgBuyPrice = nextQty > 0 ? Math.round((nextInvested / nextQty) * 10000) / 10000 : buyUnitPrice;

    const holding: CryptoHolding = {
      id: `${currentPhoneCitizen.id}_${asset.id}`,
      citizenId: currentPhoneCitizen.id,
      assetId: asset.id,
      quantity: nextQty,
      avgBuyPrice: nextAvgBuyPrice,
      totalInvestedAmount: nextInvested,
      totalCostWithFees: nextCostWithFees,
      lastBuyAt: nowIso,
      cooldownUntil,
      updatedAt: nowIso,
    };

    const citizenName = getCitizenFullName(currentPhoneCitizen);
    const cryptoTx: CryptoTransaction = {
      id: generateId('ctx'),
      citizenId: currentPhoneCitizen.id,
      citizenName,
      citizenNationalId: currentPhoneCitizen.nationalId,
      assetId: asset.id,
      assetSymbol: asset.symbol,
      side: 'buy',
      quantity: qtyBought,
      marketPrice: asset.currentPrice,
      executedUnitPrice: buyUnitPrice,
      grossAmount: baseCost,
      feeOrTaxAmount: buyFee,
      netBankAmount: totalDebit,
      createdAt: nowIso,
    };

    const bankTx: BankTransaction = {
      id: generateId('btx'),
      type: 'transfer',
      fromCitizenId: currentPhoneCitizen.id,
      fromName: citizenName,
      fromNationalId: currentPhoneCitizen.nationalId,
      toCitizenId: 'CRYPTO_EXCHANGE',
      toName: 'بورصة الاستثمار الرقمية',
      toNationalId: 'CRYPTO',
      amount: totalDebit,
      reason: `شراء ${qtyBought} ${asset.symbol} (شامل عمولة ${db.cryptoSettings.buyFeePercent}%)`,
      createdAt: nowIso,
    };

    const log: OperationLog = {
      id: generateId('log'),
      action: 'شراء عملة استثمارية',
      details: `${citizenName} اشترى ${qtyBought} ${asset.symbol} بمبلغ ${formatCurrency(totalDebit)}`,
      actorName: citizenName,
      actorAgency: 'admin',
      timestamp: nowIso,
    };

    const nextBalance = Math.max(0, Math.round((currentBalance - totalDebit) * 100) / 100);
    const buyerId = currentPhoneCitizen.id;
    try {
      await fsExecuteCryptoBuyTrade({
        citizenId: buyerId,
        nextBalance,
        holding,
        isNewHolding: !existingHolding,
        cryptoTx,
        bankTx,
        log,
      });
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operationType') || msg.includes('Missing or insufficient permissions')) {
        setFatalError(err instanceof Error ? err : new Error(msg));
      }
      addToast('error', 'تعذر تنفيذ عملية الشراء في السحابة.');
      return 'تعذر حفظ الصفقة في قاعدة البيانات.';
    }
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) =>
        c.id === buyerId ? { ...c, balance: nextBalance } : c
      ),
      cryptoHoldings: mergeDocsById(prev.cryptoHoldings, [holding]),
      cryptoTransactions: [cryptoTx, ...prev.cryptoTransactions],
      bankTransactions: [bankTx, ...prev.bankTransactions],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    addToast('success', `تم شراء ${qtyBought} ${asset.symbol} وخصم ${formatCurrency(totalDebit)}.`);
    return null;
  };

  const handleSellCrypto = async (
    assetId: string,
    requestedQty: number
  ): Promise<string | null> => {
    const restrictedErr = getCitizenRestrictionError();
    if (restrictedErr) {
      addToast('error', restrictedErr);
      return restrictedErr;
    }
    if (phoneSession?.kind !== 'citizen' || !currentPhoneCitizen) {
      return 'التداول متاح لحسابات المواطنين المرتبطة برصيد بنكي.';
    }
    if (!db.cryptoSettings.tradingEnabled) {
      return 'تم إيقاف التداول مؤقتاً من لوحة الإدارة.';
    }
    const asset = db.cryptoAssets.find((a) => a.id === assetId);
    if (!asset || asset.currentPrice <= 0) {
      return 'العملة الرقمية المطلوبة غير متوفرة حالياً.';
    }
    const existingHolding = db.cryptoHoldings.find(
      (h) => h.citizenId === currentPhoneCitizen.id && h.assetId === asset.id
    );
    if (!existingHolding || existingHolding.quantity <= 0.000001) {
      return 'لا تملك رصيداً من هذه العملة للبيع.';
    }

    const cooldownEndMs = Date.parse(existingHolding.cooldownUntil);
    if (Number.isFinite(cooldownEndMs) && Date.now() < cooldownEndMs) {
      const minsLeft = Math.ceil((cooldownEndMs - Date.now()) / 60000);
      return `البيع مقفل خلال فترة الانتظار الإلزامية (متبقي قرابة ${minsLeft} دقيقة).`;
    }

    const sellQty = Math.min(existingHolding.quantity, Number(Number(requestedQty).toFixed(6)));
    if (!Number.isFinite(sellQty) || sellQty <= 0) {
      return 'يرجى تحديد كمية صالحة للبيع.';
    }

    const sellUnitPrice =
      Math.max(
        0.0001,
        Math.round(asset.currentPrice * (1 - db.cryptoSettings.sellSpreadPercent / 100) * 10000) /
          10000
      );
    const grossProceeds = Math.round(sellQty * sellUnitPrice * 100) / 100;
    const sellTax =
      Math.round(grossProceeds * (db.cryptoSettings.sellTaxPercent / 100) * 100) / 100;
    const netCredit = Math.max(0.01, Math.round((grossProceeds - sellTax) * 100) / 100);

    const keepRatio =
      existingHolding.quantity > 0
        ? Math.max(0, 1 - sellQty / existingHolding.quantity)
        : 0;
    const remainingQty = Number((existingHolding.quantity - sellQty).toFixed(6));
    const deleteHolding = remainingQty <= 0.000001;
    const nowIso = new Date().toISOString();

    const nextHolding: CryptoHolding = {
      ...existingHolding,
      quantity: deleteHolding ? 0 : remainingQty,
      totalInvestedAmount: deleteHolding
        ? 0
        : Math.round(existingHolding.totalInvestedAmount * keepRatio * 100) / 100,
      totalCostWithFees: deleteHolding
        ? 0
        : Math.round(existingHolding.totalCostWithFees * keepRatio * 100) / 100,
      updatedAt: nowIso,
    };

    const currentBalance = currentPhoneCitizen.balance ?? 0;
    const citizenName = getCitizenFullName(currentPhoneCitizen);
    const cryptoTx: CryptoTransaction = {
      id: generateId('ctx'),
      citizenId: currentPhoneCitizen.id,
      citizenName,
      citizenNationalId: currentPhoneCitizen.nationalId,
      assetId: asset.id,
      assetSymbol: asset.symbol,
      side: 'sell',
      quantity: sellQty,
      marketPrice: asset.currentPrice,
      executedUnitPrice: sellUnitPrice,
      grossAmount: grossProceeds,
      feeOrTaxAmount: sellTax,
      netBankAmount: netCredit,
      createdAt: nowIso,
    };

    const bankTx: BankTransaction = {
      id: generateId('btx'),
      type: 'transfer',
      fromCitizenId: 'CRYPTO_EXCHANGE',
      fromName: 'بورصة الاستثمار الرقمية',
      fromNationalId: 'CRYPTO',
      toCitizenId: currentPhoneCitizen.id,
      toName: citizenName,
      toNationalId: currentPhoneCitizen.nationalId,
      amount: netCredit,
      reason: `بيع ${sellQty} ${asset.symbol} (بعد خصم ضريبة ${db.cryptoSettings.sellTaxPercent}%)`,
      createdAt: nowIso,
    };

    const log: OperationLog = {
      id: generateId('log'),
      action: 'بيع عملة استثمارية',
      details: `${citizenName} باع ${sellQty} ${asset.symbol} وأودع ${formatCurrency(netCredit)} بعد الضريبة`,
      actorName: citizenName,
      actorAgency: 'admin',
      timestamp: nowIso,
    };

    const nextBalance = Math.round((currentBalance + netCredit) * 100) / 100;
    const sellerCitizenId = currentPhoneCitizen.id;
    try {
      await fsExecuteCryptoSellTrade({
        citizenId: sellerCitizenId,
        nextBalance,
        holding: nextHolding,
        deleteHolding,
        cryptoTx,
        bankTx,
        log,
      });
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operationType') || msg.includes('Missing or insufficient permissions')) {
        setFatalError(err instanceof Error ? err : new Error(msg));
      }
      addToast('error', 'تعذر تنفيذ عملية البيع في السحابة.');
      return 'تعذر حفظ صفقة البيع في قاعدة البيانات.';
    }
    mutateDb((prev) => ({
      ...prev,
      citizens: prev.citizens.map((c) =>
        c.id === sellerCitizenId ? { ...c, balance: nextBalance } : c
      ),
      cryptoHoldings: deleteHolding
        ? prev.cryptoHoldings.filter((h) => h.id !== nextHolding.id)
        : mergeDocsById(prev.cryptoHoldings, [nextHolding]),
      cryptoTransactions: [cryptoTx, ...prev.cryptoTransactions],
      bankTransactions: [bankTx, ...prev.bankTransactions],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    addToast('success', `تم بيع ${sellQty} ${asset.symbol} وإيداع ${formatCurrency(netCredit)}.`);
    return null;
  };

  const handleAdminSetCryptoPrice = async (assetId: string, newPrice: number) => {
    if (phoneSession?.kind !== 'admin') return;
    const target = db.cryptoAssets.find((a) => a.id === assetId);
    if (!target || !Number.isFinite(newPrice) || newPrice <= 0) return;

    const cleanPrice =
      newPrice >= 10 ? Math.round(newPrice * 100) / 100 : Math.round(newPrice * 10000) / 10000;
    const changePct =
      target.currentPrice > 0
        ? Math.round(((cleanPrice - target.currentPrice) / target.currentPrice) * 10000) / 100
        : 0;
    const updated: CryptoAsset = {
      ...target,
      previousPrice: target.currentPrice,
      currentPrice: cleanPrice,
      changePercent: changePct,
      marketStatus:
        changePct <= -5 ? 'crash_risk' : Math.abs(changePct) >= 2.5 ? 'volatile' : 'bullish',
      rallyStreak: changePct > 0 ? target.rallyStreak + 1 : 0,
      priceHistory: [...(target.priceHistory ?? []), cleanPrice].slice(-40),
      updatedAt: new Date().toISOString(),
    };
    const log = makeLog(
      'تعديل سعر عملة رقمية',
      `تعديل سعر ${target.symbol} إلى ${cleanPrice}$`
    );
    mutateDb((prev) => ({
      ...prev,
      cryptoAssets: prev.cryptoAssets.map((a) => (a.id === updated.id ? updated : a)),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    await runCloudOp(
      fsSaveCryptoAssets([updated], undefined, log),
      'تعذر تحديث سعر العملة في السحابة.'
    );
    addToast('success', `تم تحديث سعر ${target.symbol} إلى $${cleanPrice}.`);
  };

  const handleAdminTriggerCryptoWave = async (
    targetAssetId: string | 'all',
    wave: 'rally' | 'drop' | 'crash'
  ) => {
    if (phoneSession?.kind !== 'admin') return;
    const targets =
      targetAssetId === 'all'
        ? db.cryptoAssets
        : db.cryptoAssets.filter((a) => a.id === targetAssetId);
    if (targets.length === 0) return;

    const updatedAssets = targets.map((asset) => stepCryptoAssetPrice(asset, wave));
    const waveLabel =
      wave === 'rally' ? 'موجة صعود' : wave === 'drop' ? 'هبوط حاد' : 'انهيار سوق';
    const targetLabel =
      targetAssetId === 'all' ? 'السوق بالكامل' : targets[0].symbol;

    const autoNews: CryptoNewsItem | undefined =
      wave === 'crash' || wave === 'drop'
        ? {
            id: generateId('cnews'),
            title:
              wave === 'crash'
                ? `عاجل: انهيار عنيف يضرب ${targetLabel}!`
                : `تنبيه سوق: موجة هبوط وتصحيح حاد في ${targetLabel}`,
            body:
              wave === 'crash'
                ? 'سجلت المؤشرات هبوطاً قاسياً مع موجة جني أرباح وسيولة حذرة.'
                : 'تراجعت الأسعار بشكل مفاجئ وسط تقلبات عالية في التداولات.',
            impact: wave === 'crash' ? 'crash' : 'bearish',
            targetAssetId,
            authorName: phoneAdminAccount?.fullName ?? 'هيئة السوق',
            createdAt: new Date().toISOString(),
          }
        : undefined;

    const log = makeLog('تحريك سوق الاستثمار', `${waveLabel} على ${targetLabel}`);
    mutateDb((prev) => ({
      ...prev,
      cryptoAssets: mergeDocsById(prev.cryptoAssets, updatedAssets),
      cryptoNews: autoNews ? [autoNews, ...prev.cryptoNews] : prev.cryptoNews,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    await runCloudOp(
      fsSaveCryptoAssets(updatedAssets, autoNews, log),
      'تعذر تطبيق الموجة السوقية في السحابة.'
    );
    addToast('info', `تم تنفيذ ${waveLabel} على ${targetLabel}.`);
  };

  const handleAdminUpdateCryptoSettings = async (nextSettings: CryptoMarketSettings) => {
    if (phoneSession?.kind !== 'admin') return;
    const log = makeLog(
      'تحديث قواعد سوق الاستثمار',
      `التداول: ${nextSettings.tradingEnabled ? 'مفتوح' : 'متوقف'} • السبريد ${nextSettings.buySpreadPercent}/${nextSettings.sellSpreadPercent}%`
    );
    mutateDb((prev) => ({
      ...prev,
      cryptoSettings: nextSettings,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    await runCloudOp(
      fsUpdateCryptoMarketSettings(nextSettings, log),
      'تعذر حفظ إعدادات سوق الاستثمار.'
    );
    addToast('success', 'تم تحديث إعدادات سوق الاستثمار.');
  };

  const handleAdminCreateCryptoNews = async (payload: {
    title: string;
    body: string;
    impact: CryptoNewsImpact;
    targetAssetId: string;
  }) => {
    if (phoneSession?.kind !== 'admin') return;
    const newsItem: CryptoNewsItem = {
      id: generateId('cnews'),
      title: payload.title,
      body: payload.body,
      impact: payload.impact,
      targetAssetId: payload.targetAssetId || 'all',
      authorName: phoneAdminAccount?.fullName ?? 'إدارة السوق',
      createdAt: new Date().toISOString(),
    };
    const log = makeLog('نشر خبر سوق استثماري', payload.title);
    mutateDb((prev) => ({
      ...prev,
      cryptoNews: [newsItem, ...prev.cryptoNews],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    await runCloudOp(
      fsCreateCryptoNews(newsItem, log),
      'تعذر نشر الخبر الاقتصادي.'
    );
    addToast('success', 'تم نشر الخبر الاقتصادي العاجل.');
  };

  const handleAdminDeleteCryptoNews = async (newsId: string) => {
    if (phoneSession?.kind !== 'admin') return;
    const log = makeLog('حذف خبر سوق استثماري', newsId);
    mutateDb((prev) => ({
      ...prev,
      cryptoNews: prev.cryptoNews.filter((n) => n.id !== newsId),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    await runCloudOp(
      fsDeleteCryptoNews(newsId, log),
      'تعذر حذف الخبر من السحابة.'
    );
    addToast('info', 'تم حذف الخبر.');
  };

  // ==================== 1. MARKET & AUCTIONS HANDLERS ====================

  const handleCreateMarketListing = async (payload: {
    category: MarketCategory;
    saleType: MarketSaleType;
    title: string;
    description: string;
    price: number;
    minBidIncrement: number;
    durationHours: number;
    imageUrl?: string;
  }): Promise<string | null> => {
    const restrictedErr = getCitizenRestrictionError();
    if (restrictedErr) {
      addToast('error', restrictedErr);
      return restrictedErr;
    }
    if (phoneSession?.kind !== 'citizen' || !currentPhoneCitizen) {
      return 'نشر الإعلانات متاح لحسابات المواطنين المرتبطة بحساب بنكي.';
    }
    const cleanTitle = payload.title.trim();
    const cleanDesc = payload.description.trim();
    const cleanPrice = Math.round(Number(payload.price) * 100) / 100;
    if (!cleanTitle) return 'يرجى كتابة عنوان للإعلان.';
    if (!Number.isFinite(cleanPrice) || cleanPrice < 1) return 'يرجى تحديد سعر بداية صالح.';

    const now = new Date();
    const nowIso = now.toISOString();
    const hours = Math.max(1, Math.min(168, Number(payload.durationHours) || 24));
    const endsAt =
      payload.saleType === 'auction'
        ? new Date(now.getTime() + hours * 3600 * 1000).toISOString()
        : undefined;

    const listing: MarketListing = {
      id: generateId('mkt'),
      sellerId: currentPhoneCitizen.id,
      sellerName: getCitizenFullName(currentPhoneCitizen),
      sellerNationalId: currentPhoneCitizen.nationalId,
      category: payload.category,
      saleType: payload.saleType,
      title: cleanTitle,
      description: cleanDesc || cleanTitle,
      imageUrl: payload.imageUrl || undefined,
      price: cleanPrice,
      minBidIncrement:
        payload.saleType === 'auction'
          ? Math.max(1, Math.round(Number(payload.minBidIncrement) || 50))
          : 0,
      currentBid: payload.saleType === 'auction' ? cleanPrice : 0,
      bids: [],
      endsAt,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const log: OperationLog = {
      id: generateId('log'),
      action: 'نشر إعلان في السوق',
      details: `${listing.sellerName} عرض "${listing.title}" (${listing.saleType === 'auction' ? 'مزاد' : 'بيع مباشر'}) بسعر ${formatCurrency(listing.price)}`,
      actorName: listing.sellerName,
      actorAgency: 'admin',
      timestamp: nowIso,
    };

    try {
      await fsCreateMarketListing(listing, log);
    } catch (err) {
      console.error(err);
      return 'تعذر حفظ الإعلان في قاعدة البيانات.';
    }
    mutateDb((prev) => ({
      ...prev,
      marketListings: [listing, ...prev.marketListings],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    addToast('success', `تم نشر "${listing.title}" في السوق المفتوح.`);
    return null;
  };

  const handleBuyMarketFixed = async (listingId: string): Promise<string | null> => {
    const restrictedErr = getCitizenRestrictionError();
    if (restrictedErr) {
      addToast('error', restrictedErr);
      return restrictedErr;
    }
    if (phoneSession?.kind !== 'citizen' || !currentPhoneCitizen) {
      return 'الشراء متاح لحسابات المواطنين المرتبطة برصيد بنكي.';
    }
    const listing = db.marketListings.find((l) => l.id === listingId);
    if (!listing || listing.status !== 'active' || listing.saleType !== 'fixed') {
      return 'هذا العرض لم يعد متاحاً للشراء.';
    }
    if (listing.sellerId === currentPhoneCitizen.id) {
      return 'لا يمكنك شراء إعلانك الشخصي.';
    }
    const seller = db.citizens.find((c) => c.id === listing.sellerId);
    if (!seller) {
      return 'تعذر العثور على ملف البائع.';
    }
    const buyerBalance = currentPhoneCitizen.balance ?? 0;
    if (buyerBalance < listing.price) {
      return `رصيدك البنكي غير كافٍ (${formatCurrency(listing.price)} مطلوب).`;
    }

    const nowIso = new Date().toISOString();
    const buyerName = getCitizenFullName(currentPhoneCitizen);
    const buyerId = currentPhoneCitizen.id;
    const buyerNationalId = currentPhoneCitizen.nationalId;
    const buyerNextBalance = Math.round((buyerBalance - listing.price) * 100) / 100;
    const sellerNextBalance = Math.round(((seller.balance ?? 0) + listing.price) * 100) / 100;
    const bankTx: BankTransaction = {
      id: generateId('btx'),
      type: 'transfer',
      fromCitizenId: buyerId,
      fromName: buyerName,
      fromNationalId: buyerNationalId,
      toCitizenId: seller.id,
      toName: listing.sellerName,
      toNationalId: listing.sellerNationalId,
      amount: listing.price,
      reason: `شراء من السوق: ${listing.title}`,
      createdAt: nowIso,
    };
    const log: OperationLog = {
      id: generateId('log'),
      action: 'شراء مباشر من السوق',
      details: `${buyerName} اشترى "${listing.title}" من ${listing.sellerName} بمبلغ ${formatCurrency(listing.price)}`,
      actorName: buyerName,
      actorAgency: 'admin',
      timestamp: nowIso,
    };

    try {
      await fsExecuteFixedMarketBuy({
        listingId: listing.id,
        buyerId,
        buyerName,
        buyerNationalId,
        buyerNextBalance,
        sellerId: seller.id,
        sellerNextBalance,
        updatedAt: nowIso,
        bankTx,
        log,
      });
    } catch (err) {
      console.error(err);
      return 'تعذر إتمام عملية الشراء.';
    }
    mutateDb((prev) => ({
      ...prev,
      marketListings: prev.marketListings.map((l) =>
        l.id === listing.id
          ? {
              ...l,
              status: 'sold' as const,
              winnerId: buyerId,
              winnerName: buyerName,
              winnerNationalId: buyerNationalId,
              updatedAt: nowIso,
            }
          : l
      ),
      citizens: prev.citizens.map((c) => {
        if (c.id === buyerId) return { ...c, balance: buyerNextBalance };
        if (c.id === seller.id) return { ...c, balance: sellerNextBalance };
        return c;
      }),
      bankTransactions: [bankTx, ...prev.bankTransactions],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    addToast('success', `تم شراء "${listing.title}" بنجاح!`);
    return null;
  };

  const handlePlaceMarketBid = async (
    listingId: string,
    bidAmount: number
  ): Promise<string | null> => {
    const restrictedErr = getCitizenRestrictionError();
    if (restrictedErr) {
      addToast('error', restrictedErr);
      return restrictedErr;
    }
    if (phoneSession?.kind !== 'citizen' || !currentPhoneCitizen) {
      return 'المزايدة متاحة لحسابات المواطنين.';
    }
    const listing = db.marketListings.find((l) => l.id === listingId);
    if (!listing || listing.status !== 'active' || listing.saleType !== 'auction') {
      return 'هذا المزاد غير نشط حالياً.';
    }
    if (listing.endsAt && Date.parse(listing.endsAt) <= Date.now()) {
      return 'انتهى وقت هذا المزاد بالفعل.';
    }
    if (listing.sellerId === currentPhoneCitizen.id) {
      return 'لا يمكنك المزايدة على إعلانك الخاص.';
    }

    const cleanBid = Math.round(Number(bidAmount) * 100) / 100;
    const minRequired = listing.highestBidderId
      ? listing.currentBid + Math.max(1, listing.minBidIncrement)
      : listing.price;
    if (!Number.isFinite(cleanBid) || cleanBid < minRequired) {
      return `الحد الأدنى للمزايدة هو ${formatCurrency(minRequired)}.`;
    }

    const myBalance = currentPhoneCitizen.balance ?? 0;
    const isSameTopBidder = listing.highestBidderId === currentPhoneCitizen.id;
    const extraHold = isSameTopBidder ? cleanBid - listing.currentBid : cleanBid;
    if (myBalance < extraHold) {
      return 'رصيدك البنكي لا يكفي لحجز مبلغ هذه المزايدة.';
    }

    let refundCitizenId: string | null = null;
    let refundNextBalance: number | undefined;
    if (!isSameTopBidder && listing.highestBidderId) {
      const prevBidder = db.citizens.find((c) => c.id === listing.highestBidderId);
      if (prevBidder) {
        refundCitizenId = prevBidder.id;
        refundNextBalance = Math.round(((prevBidder.balance ?? 0) + listing.currentBid) * 100) / 100;
      }
    }

    const nowIso = new Date().toISOString();
    const bidderId = currentPhoneCitizen.id;
    const bidderName = getCitizenFullName(currentPhoneCitizen);
    const bidderNationalId = currentPhoneCitizen.nationalId;
    const bidderNextBalance = Math.round((myBalance - extraHold) * 100) / 100;
    const entry: MarketBidEntry = {
      bidderId,
      bidderName,
      bidderNationalId,
      amount: cleanBid,
      createdAt: nowIso,
    };
    const nextBids = [entry, ...(listing.bids ?? [])];

    try {
      await fsPlaceMarketBid({
        listingId: listing.id,
        bidderId,
        bidderName,
        bidderNationalId,
        bidAmount: cleanBid,
        bidderNextBalance,
        refundCitizenId,
        refundNextBalance,
        nextBids,
        updatedAt: nowIso,
      });
    } catch (err) {
      console.error(err);
      return 'تعذر تسجيل المزايدة في قاعدة البيانات.';
    }
    mutateDb((prev) => ({
      ...prev,
      marketListings: prev.marketListings.map((l) =>
        l.id === listing.id
          ? {
              ...l,
              currentBid: cleanBid,
              highestBidderId: bidderId,
              highestBidderName: bidderName,
              highestBidderNationalId: bidderNationalId,
              bids: nextBids,
              updatedAt: nowIso,
            }
          : l
      ),
      citizens: prev.citizens.map((c) => {
        if (c.id === bidderId) return { ...c, balance: bidderNextBalance };
        if (refundCitizenId && c.id === refundCitizenId && refundNextBalance !== undefined) {
          return { ...c, balance: refundNextBalance };
        }
        return c;
      }),
    }));
    addToast('success', `تمت المزايدة بمبلغ ${formatCurrency(cleanBid)} بنجاح.`);
    return null;
  };

  const handleSettleMarketAuction = async (listingId: string): Promise<string | null> => {
    const listing = db.marketListings.find((l) => l.id === listingId);
    if (!listing || listing.status !== 'active') {
      return 'هذا العرض منتهٍ بالفعل.';
    }
    const isAdmin = phoneSession?.kind === 'admin';
    const isOwner = Boolean(currentPhoneCitizen && listing.sellerId === currentPhoneCitizen.id);
    if (!isAdmin && !isOwner) {
      return 'إغلاق المزاد متاح لصاحب الإعلان أو الإدارة فقط.';
    }

    const nowIso = new Date().toISOString();
    if (listing.saleType === 'auction' && listing.highestBidderId) {
      const seller = db.citizens.find((c) => c.id === listing.sellerId);
      if (!seller) return 'تعذر العثور على ملف البائع.';
      const sellerNextBalance = Math.round(((seller.balance ?? 0) + listing.currentBid) * 100) / 100;
      const bankTx: BankTransaction = {
        id: generateId('btx'),
        type: 'transfer',
        fromCitizenId: listing.highestBidderId,
        fromName: listing.highestBidderName ?? 'الفائز بالمزاد',
        fromNationalId: listing.highestBidderNationalId ?? 'AUCTION',
        toCitizenId: seller.id,
        toName: listing.sellerName,
        toNationalId: listing.sellerNationalId,
        amount: listing.currentBid,
        reason: `تسوية مزاد السوق: ${listing.title}`,
        createdAt: nowIso,
      };
      const log: OperationLog = {
        id: generateId('log'),
        action: 'إغلاق وترسية مزاد',
        details: `فاز ${listing.highestBidderName} بـ "${listing.title}" بمبلغ ${formatCurrency(listing.currentBid)}`,
        actorName: isAdmin ? phoneAdminAccount?.fullName ?? 'المسؤول العام' : listing.sellerName,
        actorAgency: 'admin',
        timestamp: nowIso,
      };
      try {
        await fsSettleAuctionListing({
          listingId: listing.id,
          status: 'sold',
          updatedAt: nowIso,
          winnerId: listing.highestBidderId,
          winnerName: listing.highestBidderName,
          winnerNationalId: listing.highestBidderNationalId,
          sellerId: seller.id,
          sellerNextBalance,
          bankTx,
          log,
        });
      } catch (err) {
        console.error(err);
        return 'تعذر تسوية المزاد في السحابة.';
      }
      mutateDb((prev) => ({
        ...prev,
        marketListings: prev.marketListings.map((l) =>
          l.id === listing.id
            ? {
                ...l,
                status: 'sold' as const,
                winnerId: listing.highestBidderId,
                winnerName: listing.highestBidderName,
                winnerNationalId: listing.highestBidderNationalId,
                updatedAt: nowIso,
              }
            : l
        ),
        citizens: prev.citizens.map((c) =>
          c.id === seller.id ? { ...c, balance: sellerNextBalance } : c
        ),
        bankTransactions: [bankTx, ...prev.bankTransactions],
        logs: [log, ...prev.logs].slice(0, 250),
      }));
      addToast('success', `تمت ترسية المزاد على ${listing.highestBidderName}!`);
      return null;
    }

    try {
      await fsSettleAuctionListing({
        listingId: listing.id,
        status: 'ended',
        updatedAt: nowIso,
      });
    } catch (err) {
      console.error(err);
      return 'تعذر إنهاء الإعلان.';
    }
    mutateDb((prev) => ({
      ...prev,
      marketListings: prev.marketListings.map((l) =>
        l.id === listing.id ? { ...l, status: 'ended' as const, updatedAt: nowIso } : l
      ),
    }));
    addToast('info', 'تم إنهاء الإعلان وإغلاقه.');
    return null;
  };

  const handleDeleteMarketListing = async (listingId: string): Promise<string | null> => {
    const listing = db.marketListings.find((l) => l.id === listingId);
    if (!listing) return 'الإعلان غير موجود.';
    const isAdmin = phoneSession?.kind === 'admin';
    const isOwner = Boolean(currentPhoneCitizen && listing.sellerId === currentPhoneCitizen.id);
    if (!isAdmin && !isOwner) {
      return 'لا تملك صلاحية حذف هذا الإعلان.';
    }

    let refundCitizenId: string | undefined;
    let refundNextBalance: number | undefined;
    if (
      listing.status === 'active' &&
      listing.saleType === 'auction' &&
      listing.highestBidderId
    ) {
      const topBidder = db.citizens.find((c) => c.id === listing.highestBidderId);
      if (topBidder) {
        refundCitizenId = topBidder.id;
        refundNextBalance = Math.round(((topBidder.balance ?? 0) + listing.currentBid) * 100) / 100;
      }
    }

    const log: OperationLog = {
      id: generateId('log'),
      action: 'حذف إعلان سوق',
      details: `تم حذف "${listing.title}"${refundCitizenId ? ' مع رد مبلغ المزايدة المحجوز' : ''}`,
      actorName: isAdmin
        ? phoneAdminAccount?.fullName ?? 'المسؤول العام'
        : getCitizenFullName(currentPhoneCitizen),
      actorAgency: 'admin',
      timestamp: new Date().toISOString(),
    };

    try {
      await fsDeleteMarketListing({
        listingId: listing.id,
        refundCitizenId,
        refundNextBalance,
        log,
      });
    } catch (err) {
      console.error(err);
      return 'تعذر حذف الإعلان من قاعدة البيانات.';
    }
    mutateDb((prev) => ({
      ...prev,
      marketListings: prev.marketListings.filter((l) => l.id !== listing.id),
      citizens:
        refundCitizenId && refundNextBalance !== undefined
          ? prev.citizens.map((c) =>
              c.id === refundCitizenId ? { ...c, balance: refundNextBalance! } : c
            )
          : prev.citizens,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    addToast('warning', 'تم حذف الإعلان.');
    return null;
  };

  // ==================== 2. CITY BILLS & FINES HANDLERS ====================

  const handleCreateCityBill = async (payload: {
    citizenId: string;
    category: CityBillCategory;
    amount: number;
    reason: string;
    forceAgency?: AgencyType;
  }): Promise<string | null> => {
    const target = db.citizens.find((c) => c.id === payload.citizenId);
    if (!target) return 'المواطن غير موجود.';
    const cleanReason = payload.reason.trim();
    const cleanAmount = Math.round(Number(payload.amount) * 100) / 100;
    if (!cleanReason) return 'يرجى كتابة سبب الفاتورة.';
    if (!Number.isFinite(cleanAmount) || cleanAmount < 1) return 'مبلغ الفاتورة غير صالح.';

    let issuerName = 'النظام المالي';
    let issuerAgency: CityBill['issuerAgency'] = 'admin';
    let issuerCitizenId: string | undefined;

    if (payload.forceAgency) {
      issuerAgency = payload.forceAgency;
      issuerName =
        phoneSession?.kind === 'admin'
          ? phoneAdminAccount?.fullName ?? 'المسؤول العام'
          : currentUser?.fullName ?? 'الإدارة';
    } else if (deviceMode === 'tablet' && currentUser) {
      issuerAgency = currentUser.agency;
      issuerName = currentUser.fullName;
      issuerCitizenId = currentUser.citizenId;
    } else if (phoneSession?.kind === 'admin') {
      issuerAgency = 'admin';
      issuerName = phoneAdminAccount?.fullName ?? 'المسؤول العام';
    } else if (currentPhoneCitizen) {
      issuerCitizenId = currentPhoneCitizen.id;
      issuerName = getCitizenFullName(currentPhoneCitizen);
      const linkedAcc = db.accounts.find(
        (a) => a.citizenId === currentPhoneCitizen.id && a.active
      );
      if (linkedAcc) {
        issuerAgency = linkedAcc.agency;
      } else if (db.healthRoster.some((o) => o.citizenId === currentPhoneCitizen.id)) {
        issuerAgency = 'health';
      } else if (db.policeRoster.some((o) => o.citizenId === currentPhoneCitizen.id)) {
        issuerAgency = 'police';
      } else {
        issuerAgency = payload.category === 'workshop' ? 'workshop' : 'city';
      }
    }

    const nowIso = new Date().toISOString();
    const bill: CityBill = {
      id: generateId('bill'),
      citizenId: target.id,
      citizenName: getCitizenFullName(target),
      citizenNationalId: target.nationalId,
      issuerCitizenId,
      issuerName,
      issuerAgency,
      category: payload.category,
      reason: cleanReason,
      amount: cleanAmount,
      status: 'unpaid',
      createdAt: nowIso,
    };

    const log: OperationLog = {
      id: generateId('log'),
      action: 'إصدار فاتورة مالية',
      details: `${issuerName} أصدر فاتورة لـ ${bill.citizenName} بمبلغ ${formatCurrency(bill.amount)} (${bill.reason})`,
      actorName: issuerName,
      actorAgency:
        issuerAgency === 'police' || issuerAgency === 'health' || issuerAgency === 'justice'
          ? issuerAgency
          : 'admin',
      timestamp: nowIso,
    };

    try {
      await fsCreateCityBill(bill, log);
    } catch (err) {
      console.error(err);
      return 'تعذر حفظ الفاتورة في السحابة.';
    }
    mutateDb((prev) => ({
      ...prev,
      cityBills: [bill, ...prev.cityBills],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    addToast('success', `تم إصدار فاتورة بقيمة ${formatCurrency(cleanAmount)} للمواطن ${bill.citizenName}.`);
    return null;
  };

  const handlePayCityBill = async (billId: string): Promise<string | null> => {
    const restrictedErr = getCitizenRestrictionError();
    if (restrictedErr) {
      addToast('error', restrictedErr);
      return restrictedErr;
    }
    if (phoneSession?.kind !== 'citizen' || !currentPhoneCitizen) {
      return 'السداد متاح من حساب المواطن البنكي.';
    }
    const bill = db.cityBills.find((b) => b.id === billId);
    if (!bill || bill.status === 'paid') return 'هذه الفاتورة مسددة بالفعل.';
    if (bill.citizenId !== currentPhoneCitizen.id) return 'هذه الفاتورة لا تخص حسابك.';
    const myBalance = currentPhoneCitizen.balance ?? 0;
    if (myBalance < bill.amount) {
      return `رصيدك البنكي لا يكفي لسداد الفاتورة (${formatCurrency(bill.amount)}).`;
    }

    const nowIso = new Date().toISOString();
    const payerId = currentPhoneCitizen.id;
    const citizenName = getCitizenFullName(currentPhoneCitizen);
    const citizenNextBalance = Math.round((myBalance - bill.amount) * 100) / 100;
    const bankTx: BankTransaction = {
      id: generateId('btx'),
      type: 'transfer',
      fromCitizenId: payerId,
      fromName: citizenName,
      fromNationalId: currentPhoneCitizen.nationalId,
      toCitizenId: 'CITY_TREASURY',
      toName: bill.issuerName,
      toNationalId: 'TREASURY',
      amount: bill.amount,
      reason: `سداد فاتورة (${bill.category}): ${bill.reason}`,
      createdAt: nowIso,
    };
    const log: OperationLog = {
      id: generateId('log'),
      action: 'سداد فاتورة مدينة',
      details: `${citizenName} سدد فاتورة بمبلغ ${formatCurrency(bill.amount)} (${bill.reason})`,
      actorName: citizenName,
      actorAgency: 'admin',
      timestamp: nowIso,
    };

    try {
      await fsPayCityBill({
        billId: bill.id,
        citizenId: payerId,
        citizenNextBalance,
        paidAt: nowIso,
        bankTx,
        log,
      });
    } catch (err) {
      console.error(err);
      return 'تعذر سداد الفاتورة في السحابة.';
    }
    mutateDb((prev) => ({
      ...prev,
      cityBills: prev.cityBills.map((b) =>
        b.id === bill.id ? { ...b, status: 'paid' as const, paidAt: nowIso } : b
      ),
      citizens: prev.citizens.map((c) =>
        c.id === payerId ? { ...c, balance: citizenNextBalance } : c
      ),
      bankTransactions: [bankTx, ...prev.bankTransactions],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    addToast('success', `تم سداد الفاتورة (${formatCurrency(bill.amount)}) بنجاح.`);
    return null;
  };

  const handlePayCitationRecord = async (recordId: string): Promise<string | null> => {
    const restrictedErr = getCitizenRestrictionError();
    if (restrictedErr) {
      addToast('error', restrictedErr);
      return restrictedErr;
    }
    if (phoneSession?.kind !== 'citizen' || !currentPhoneCitizen) {
      return 'السداد متاح من حساب المواطن البنكي.';
    }
    const rec = db.records.find((r) => r.id === recordId);
    if (!rec || rec.citizenId !== currentPhoneCitizen.id) {
      return 'المخالفة غير موجودة.';
    }
    if (rec.status === 'مدفوعة') return 'هذه المخالفة مدفوعة بالفعل.';
    const myBalance = currentPhoneCitizen.balance ?? 0;
    if (myBalance < rec.fineAmount) {
      return `رصيدك البنكي لا يكفي لدفع الغرامة (${formatCurrency(rec.fineAmount)}).`;
    }

    const nowIso = new Date().toISOString();
    const payerId = currentPhoneCitizen.id;
    const citizenName = getCitizenFullName(currentPhoneCitizen);
    const citizenNextBalance = Math.round((myBalance - rec.fineAmount) * 100) / 100;
    const updatedRecords = db.records.map((r) =>
      r.id === recordId ? { ...r, status: 'مدفوعة' as const } : r
    );
    const nextStatus = computeCitizenGeneralStatus(
      payerId,
      db.warrants,
      updatedRecords
    );
    const bankTx: BankTransaction = {
      id: generateId('btx'),
      type: 'transfer',
      fromCitizenId: payerId,
      fromName: citizenName,
      fromNationalId: currentPhoneCitizen.nationalId,
      toCitizenId: 'CITY_TREASURY',
      toName: 'خزينة المخالفات المرورية والقضائية',
      toNationalId: 'TREASURY',
      amount: rec.fineAmount,
      reason: `سداد مخالفة: ${rec.charge}`,
      createdAt: nowIso,
    };
    const log: OperationLog = {
      id: generateId('log'),
      action: 'سداد مخالفة من الهاتف',
      details: `${citizenName} سدد غرامة "${rec.charge}" بمبلغ ${formatCurrency(rec.fineAmount)}`,
      actorName: citizenName,
      actorAgency: 'admin',
      timestamp: nowIso,
    };

    try {
      await fsPayCitationRecord({
        recordId: rec.id,
        citizenId: payerId,
        citizenNextBalance,
        generalStatus: nextStatus,
        bankTx,
        log,
      });
    } catch (err) {
      console.error(err);
      return 'تعذر إتمام سداد المخالفة.';
    }
    mutateDb((prev) => ({
      ...prev,
      records: prev.records.map((r) =>
        r.id === rec.id ? { ...r, status: 'مدفوعة' as const } : r
      ),
      citizens: prev.citizens.map((c) =>
        c.id === payerId
          ? { ...c, balance: citizenNextBalance, generalStatus: nextStatus }
          : c
      ),
      bankTransactions: [bankTx, ...prev.bankTransactions],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    addToast('success', `تم دفع المخالفة (${formatCurrency(rec.fineAmount)}) وتحديث سجلك.`);
    return null;
  };

  const handleDeleteCityBill = async (billId: string) => {
    if (phoneSession?.kind !== 'admin') return;
    const log = makeLog('حذف فاتورة مدينة', billId);
    mutateDb((prev) => ({
      ...prev,
      cityBills: prev.cityBills.filter((b) => b.id !== billId),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    await runCloudOp(fsDeleteCityBill(billId, log), 'تعذر حذف الفاتورة.');
    addToast('info', 'تم حذف الفاتورة.');
  };

  // ==================== 3. JOB CENTER & DISCORD HANDLERS ====================

  const handleSubmitJobApplication = async (payload: {
    jobId: string;
    experience: string;
    discordTag?: string;
  }): Promise<{ error: string | null; sentViaWebhook?: boolean }> => {
    if (phoneSession?.kind !== 'citizen' || !currentPhoneCitizen) {
      return { error: 'التقديم على الوظائف متاح لحسابات المواطنين فقط.' };
    }
    const job = db.jobs.find((j) => j.id === payload.jobId);
    if (!job) return { error: 'الوظيفة غير موجودة.' };
    if (job.isOpen === false) return { error: 'التقديم على هذه الوظيفة مغلق حالياً.' };

    const cleanExp = payload.experience.trim();
    if (!cleanExp) return { error: 'يرجى كتابة نبذة عن خبرتك وسبب التقديم.' };

    const citizenName = getCitizenFullName(currentPhoneCitizen);
    const cleanDiscordTag = payload.discordTag?.trim() ?? '';
    let sentViaWebhook = false;

    const webhookUrl = job.discordWebhookUrl?.trim() ?? '';
    if (
      webhookUrl.startsWith('https://discord.com/api/webhooks/') ||
      webhookUrl.startsWith('https://discordapp.com/api/webhooks/')
    ) {
      try {
        const resp = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: `${db.settings.cityName} • مركز التوظيف`,
            embeds: [
              {
                title: `طلب توظيف جديد: ${job.name}`,
                color: 3447003,
                fields: [
                  { name: 'المواطن', value: citizenName, inline: true },
                  { name: 'الرقم الوطني', value: currentPhoneCitizen.nationalId, inline: true },
                  {
                    name: 'حساب ديسكورد',
                    value: cleanDiscordTag || 'غير مذكور',
                    inline: true,
                  },
                  { name: 'الخبرة والمؤهلات', value: cleanExp.slice(0, 1000) },
                ],
                timestamp: new Date().toISOString(),
              },
            ],
          }),
        });
        sentViaWebhook = resp.ok;
      } catch {
        sentViaWebhook = false;
      }
    }

    const nowIso = new Date().toISOString();
    const application: JobApplication = {
      id: generateId('japp'),
      jobId: job.id,
      jobName: job.name,
      citizenId: currentPhoneCitizen.id,
      citizenName,
      citizenNationalId: currentPhoneCitizen.nationalId,
      experience: cleanExp,
      discordTag: cleanDiscordTag || undefined,
      status: 'pending',
      sentViaWebhook,
      createdAt: nowIso,
    };

    const log: OperationLog = {
      id: generateId('log'),
      action: 'تقديم طلب توظيف',
      details: `${citizenName} قدّم على وظيفة "${job.name}"${sentViaWebhook ? ' (أُرسل للديسكورد)' : ''}`,
      actorName: citizenName,
      actorAgency: 'admin',
      timestamp: nowIso,
    };

    try {
      await fsCreateJobApplication(application, log);
    } catch (err) {
      console.error(err);
      return { error: 'تعذر حفظ طلب التوظيف في قاعدة البيانات.' };
    }
    mutateDb((prev) => ({
      ...prev,
      jobApplications: [application, ...prev.jobApplications],
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    addToast('success', `تم إرسال طلب التوظيف لوظيفة ${job.name}.`);
    return { error: null, sentViaWebhook };
  };

  const handleUpdateJobApplicationStatus = async (params: {
    appId: string;
    status: JobApplicationStatus;
    adminNote?: string;
    assignJobToCitizen?: boolean;
  }): Promise<string | null> => {
    if (phoneSession?.kind !== 'admin') return 'مراجعة طلبات التوظيف متاحة للإدارة فقط.';
    const app = db.jobApplications.find((a) => a.id === params.appId);
    if (!app) return 'طلب التوظيف غير موجود.';

    const nowIso = new Date().toISOString();
    const shouldAssign = Boolean(params.assignJobToCitizen && params.status === 'accepted');
    const log = makeLog(
      'مراجعة طلب توظيف',
      `${app.citizenName} ← ${app.jobName} (${params.status})${shouldAssign ? ' + تعيين الوظيفة تلقائياً' : ''}`
    );

    try {
      await fsUpdateJobApplicationStatus({
        appId: app.id,
        status: params.status,
        adminNote: params.adminNote,
        reviewedAt: nowIso,
        assignJobToCitizen: shouldAssign
          ? { citizenId: app.citizenId, jobId: app.jobId, jobName: app.jobName }
          : undefined,
        log,
      });
    } catch (err) {
      console.error(err);
      return 'تعذر تحديث حالة الطلب في السحابة.';
    }
    mutateDb((prev) => ({
      ...prev,
      jobApplications: prev.jobApplications.map((a) =>
        a.id === app.id
          ? {
              ...a,
              status: params.status,
              adminNote: params.adminNote ?? a.adminNote,
              reviewedAt: nowIso,
            }
          : a
      ),
      citizens: shouldAssign
        ? prev.citizens.map((c) =>
            c.id === app.citizenId ? { ...c, jobId: app.jobId, jobTitle: app.jobName } : c
          )
        : prev.citizens,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    addToast('success', 'تم تحديث حالة طلب التوظيف بنجاح.');
    return null;
  };

  const handleDeleteJobApplication = async (appId: string) => {
    if (phoneSession?.kind !== 'admin') return;
    mutateDb((prev) => ({
      ...prev,
      jobApplications: prev.jobApplications.filter((a) => a.id !== appId),
    }));
    await runCloudOp(fsDeleteJobApplication(appId), 'تعذر حذف طلب التوظيف.');
    addToast('info', 'تم حذف طلب التوظيف.');
  };

  // ==================== 4. RIDES / TAXI HANDLERS ====================

  const handleCreateRideRequest = async (payload: {
    pickupLocation: string;
    destination: string;
    suggestedPrice: number;
    notes?: string;
  }): Promise<string | null> => {
    const restrictedErr = getCitizenRestrictionError();
    if (restrictedErr) {
      addToast('error', restrictedErr);
      return restrictedErr;
    }
    if (phoneSession?.kind !== 'citizen' || !currentPhoneCitizen) {
      return 'طلب التوصيل متاح لحسابات المواطنين.';
    }
    const cleanPickup = payload.pickupLocation.trim();
    const cleanDest = payload.destination.trim();
    const cleanPrice = Math.round(Number(payload.suggestedPrice) * 100) / 100;
    if (!cleanPickup || !cleanDest) return 'يرجى تحديد موقع الالتقاط والوجهة.';
    if (!Number.isFinite(cleanPrice) || cleanPrice < 0) return 'أجرة التوصيل غير صالحة.';
    if ((currentPhoneCitizen.balance ?? 0) < cleanPrice) {
      return `رصيدك البنكي أقل من الأجرة المقترحة (${formatCurrency(cleanPrice)}).`;
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const expiresAtIso = new Date(nowMs + 15 * 60 * 1000).toISOString();
    const ride: RideRequest = {
      id: generateId('ride'),
      passengerId: currentPhoneCitizen.id,
      passengerName: getCitizenFullName(currentPhoneCitizen),
      passengerNationalId: currentPhoneCitizen.nationalId,
      pickupLocation: cleanPickup,
      destination: cleanDest,
      notes: payload.notes?.trim() || undefined,
      suggestedPrice: cleanPrice,
      initialPrice: cleanPrice,
      negotiationStatus: 'none',
      chatMessages: [],
      expiresAt: expiresAtIso,
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    try {
      await fsCreateRideRequest(ride);
    } catch (err) {
      console.error(err);
      return 'تعذر إرسال طلب التوصيل.';
    }
    mutateDb((prev) => ({
      ...prev,
      rideRequests: [ride, ...prev.rideRequests],
    }));
    addToast('success', 'تم بث طلب التوصيل للسائقين المتاحين!');
    return null;
  };

  const handleNegotiateRideOffer = async (params: {
    rideId: string;
    action: 'driver_counter' | 'passenger_counter' | 'passenger_accept' | 'driver_accept' | 'reject';
    price?: number;
  }): Promise<string | null> => {
    if (phoneSession?.kind !== 'citizen' || !currentPhoneCitizen) {
      return 'التفاوض متاح لحسابات المواطنين.';
    }
    const ride = db.rideRequests.find((r) => r.id === params.rideId);
    if (!ride) return 'الطلب غير موجود.';
    if (ride.status !== 'pending') return 'لم يعد هذا الطلب مفتوحاً للتفاوض.';
    if (ride.expiresAt && Date.now() > Date.parse(ride.expiresAt)) {
      return 'انتهت مهلة الـ 15 دقيقة لهذا الطلب.';
    }

    const actorName = getCitizenFullName(currentPhoneCitizen);
    const actorId = currentPhoneCitizen.id;
    const actorNationalId = currentPhoneCitizen.nationalId;
    const isPassenger = ride.passengerId === actorId;
    const isDriverAction =
      params.action === 'driver_counter' || params.action === 'driver_accept';
    if (isDriverAction) {
      if (isPassenger) return 'لا يمكنك التفاوض كسائق على طلبك الشخصي.';
      const isApprovedTaxiDriver = db.taxiDriverApplications.some(
        (a) => a.citizenId === actorId && a.status === 'approved'
      );
      if (!isApprovedTaxiDriver) {
        return 'حسابك غير معتمد كسائق تاكسي حالياً.';
      }
    }

    const cleanPrice =
      typeof params.price === 'number'
        ? Math.round(Number(params.price) * 100) / 100
        : undefined;
    if (
      (params.action === 'driver_counter' || params.action === 'passenger_counter') &&
      (cleanPrice === undefined || !Number.isFinite(cleanPrice) || cleanPrice < 0)
    ) {
      return 'أدخل سعراً صحيحاً للتفاوض.';
    }

    if (params.action === 'passenger_counter' && cleanPrice !== undefined) {
      if ((currentPhoneCitizen.balance ?? 0) < cleanPrice) {
        return `رصيدك البنكي (${formatCurrency(currentPhoneCitizen.balance ?? 0)}) أقل من السعر المقترح.`;
      }
    }
    if (params.action === 'passenger_accept') {
      const targetPrice = ride.counterPrice ?? ride.suggestedPrice;
      if ((currentPhoneCitizen.balance ?? 0) < targetPrice) {
        return `رصيدك البنكي (${formatCurrency(currentPhoneCitizen.balance ?? 0)}) غير كافٍ لقبول ${formatCurrency(targetPrice)}.`;
      }
    }

    const nowIso = new Date().toISOString();
    const targetPriceLabel = formatCurrency(
      cleanPrice ?? ride.counterPrice ?? ride.suggestedPrice
    );
    const chatMessage =
      params.action === 'driver_counter'
        ? {
            id: generateId('rmsg'),
            senderId: actorId,
            senderName: actorName,
            senderRole: 'driver' as const,
            kind: 'offer' as const,
            offerPrice: cleanPrice,
            text: `اقترح السائق ${actorName} أجرة جديدة: ${targetPriceLabel}`,
            createdAt: nowIso,
          }
        : params.action === 'passenger_counter'
          ? {
              id: generateId('rmsg'),
              senderId: actorId,
              senderName: actorName,
              senderRole: 'passenger' as const,
              kind: 'offer' as const,
              offerPrice: cleanPrice,
              text: `اقترح الراكب ${actorName} سعراً مقابلاً: ${targetPriceLabel}`,
              createdAt: nowIso,
            }
          : params.action === 'passenger_accept'
            ? {
                id: generateId('rmsg'),
                senderId: actorId,
                senderName: actorName,
                senderRole: 'passenger' as const,
                kind: 'system' as const,
                offerPrice: ride.counterPrice ?? ride.suggestedPrice,
                text: `وافق الراكب على السعر النهائي (${formatCurrency(ride.counterPrice ?? ride.suggestedPrice)}) وتم تأكيد الرحلة!`,
                createdAt: nowIso,
              }
            : params.action === 'driver_accept'
              ? {
                  id: generateId('rmsg'),
                  senderId: actorId,
                  senderName: actorName,
                  senderRole: 'driver' as const,
                  kind: 'system' as const,
                  offerPrice: ride.suggestedPrice,
                  text: `وافق السائق ${actorName} على الأجرة (${formatCurrency(ride.suggestedPrice)}) وتم قبول الرحلة!`,
                  createdAt: nowIso,
                }
              : {
                  id: generateId('rmsg'),
                  senderId: actorId,
                  senderName: actorName,
                  senderRole: isPassenger ? ('passenger' as const) : ('driver' as const),
                  kind: 'system' as const,
                  text: isPassenger
                    ? 'رفض الراكب العرض المقترح — بانتظار عرض آخر.'
                    : `اعتذر السائق ${actorName} عن التفاوض الحالي.`,
                  createdAt: nowIso,
                };

    try {
      await fsNegotiateRideOffer({
        rideId: ride.id,
        action: params.action,
        actorId,
        actorName,
        actorNationalId,
        price: cleanPrice,
        chatMessage,
        updatedAt: nowIso,
      });
      mutateDb((prev) => ({
        ...prev,
        rideRequests: prev.rideRequests.map((r) => {
          if (r.id !== ride.id) return r;
          const nextMsgs = [...(r.chatMessages ?? []), chatMessage].slice(-60);
          const safePrice =
            cleanPrice !== undefined ? cleanPrice : r.counterPrice ?? r.suggestedPrice;
          if (params.action === 'driver_counter') {
            return {
              ...r,
              negotiationStatus: 'driver_counter' as const,
              counterPrice: safePrice,
              negotiatingDriverId: actorId,
              negotiatingDriverName: actorName,
              negotiatingDriverNationalId: actorNationalId,
              chatMessages: nextMsgs,
              updatedAt: nowIso,
            };
          }
          if (params.action === 'passenger_counter') {
            return {
              ...r,
              negotiationStatus: 'passenger_counter' as const,
              counterPrice: safePrice,
              suggestedPrice: safePrice,
              chatMessages: nextMsgs,
              updatedAt: nowIso,
            };
          }
          if (params.action === 'passenger_accept') {
            const finalDriverId = r.negotiatingDriverId ?? actorId;
            return {
              ...r,
              status: 'accepted' as const,
              negotiationStatus: 'agreed' as const,
              suggestedPrice: r.counterPrice ?? r.suggestedPrice,
              driverId: finalDriverId,
              driverName: r.negotiatingDriverName ?? r.driverName,
              driverNationalId: r.negotiatingDriverNationalId ?? r.driverNationalId,
              chatMessages: nextMsgs,
              updatedAt: nowIso,
            };
          }
          if (params.action === 'driver_accept') {
            return {
              ...r,
              status: 'accepted' as const,
              negotiationStatus: 'agreed' as const,
              driverId: actorId,
              driverName: actorName,
              driverNationalId: actorNationalId,
              chatMessages: nextMsgs,
              updatedAt: nowIso,
            };
          }
          return {
            ...r,
            negotiationStatus: 'rejected' as const,
            chatMessages: nextMsgs,
            updatedAt: nowIso,
          };
        }),
      }));
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'تعذر تحديث عرض التفاوض.';
    }
  };

  const handleSendRideChatMessage = async (
    rideId: string,
    text: string
  ): Promise<string | null> => {
    if (phoneSession?.kind !== 'citizen' || !currentPhoneCitizen) {
      return 'المحادثة متاحة لحسابات المواطنين.';
    }
    const cleanText = text.trim().slice(0, 260);
    if (!cleanText) return 'اكتب رسالة أولاً.';
    const ride = db.rideRequests.find((r) => r.id === rideId);
    if (!ride) return 'الرحلة غير موجودة.';
    if (ride.status === 'completed' || ride.status === 'cancelled') {
      return 'تم إغلاق هذه الرحلة.';
    }
    if (ride.expiresAt && Date.now() > Date.parse(ride.expiresAt)) {
      return 'انتهت مهلة الـ 15 دقيقة وأُغلقت المحادثة.';
    }
    const isPassenger = ride.passengerId === currentPhoneCitizen.id;
    if (!isPassenger) {
      const isApprovedTaxiDriver = db.taxiDriverApplications.some(
        (a) => a.citizenId === currentPhoneCitizen.id && a.status === 'approved'
      );
      if (!isApprovedTaxiDriver) {
        return 'المحادثة مع الراكب متاحة للسائقين المعتمدين فقط.';
      }
    }
    const nowIso = new Date().toISOString();
    const senderName = getCitizenFullName(currentPhoneCitizen);
    const rideMessage = {
      id: generateId('rmsg'),
      senderId: currentPhoneCitizen.id,
      senderName,
      senderRole: (isPassenger ? 'passenger' : 'driver') as 'passenger' | 'driver',
      kind: 'text' as const,
      text: cleanText,
      createdAt: nowIso,
    };
    const negotiatingDriver = !isPassenger
      ? {
          id: currentPhoneCitizen.id,
          name: senderName,
          nationalId: currentPhoneCitizen.nationalId,
        }
      : undefined;
    try {
      await fsSendRideChatMessage({
        rideId: ride.id,
        message: rideMessage,
        negotiatingDriver,
        updatedAt: nowIso,
      });
      mutateDb((prev) => ({
        ...prev,
        rideRequests: prev.rideRequests.map((r) =>
          r.id === ride.id
            ? {
                ...r,
                chatMessages: [...(r.chatMessages ?? []), rideMessage].slice(-60),
                ...(negotiatingDriver
                  ? {
                      negotiatingDriverId: negotiatingDriver.id,
                      negotiatingDriverName: negotiatingDriver.name,
                      negotiatingDriverNationalId: negotiatingDriver.nationalId,
                    }
                  : {}),
                updatedAt: nowIso,
              }
            : r
        ),
      }));
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'تعذر إرسال الرسالة.';
    }
  };

  const handleExpireRideRequest = async (rideId: string) => {
    const ride = db.rideRequests.find((r) => r.id === rideId);
    if (!ride || ride.status !== 'pending') return;
    const nowIso = new Date().toISOString();
    const systemMessage = {
      id: generateId('rmsg'),
      senderId: ride.passengerId,
      senderName: 'النظام',
      senderRole: 'passenger' as const,
      kind: 'system' as const,
      text: 'انتهت مهلة الـ 15 دقيقة — تم إغلاق الطلب والمحادثة تلقائياً.',
      createdAt: nowIso,
    };
    mutateDb((prev) => ({
      ...prev,
      rideRequests: prev.rideRequests.map((r) =>
        r.id === rideId
          ? {
              ...r,
              status: 'cancelled' as const,
              chatMessages: [...(r.chatMessages ?? []), systemMessage].slice(-60),
              updatedAt: nowIso,
            }
          : r
      ),
    }));
    await fsExpireRideRequest({
      rideId,
      systemMessage,
      updatedAt: nowIso,
    });
  };

  const handleUpdateRideStatus = async (
    rideId: string,
    status: RideStatus
  ): Promise<string | null> => {
    const ride = db.rideRequests.find((r) => r.id === rideId);
    if (!ride) return 'الرحلة غير موجودة.';
    const nowIso = new Date().toISOString();

    if (status === 'cancelled') {
      const isAdmin = phoneSession?.kind === 'admin';
      const isParticipant = Boolean(
        currentPhoneCitizen &&
          (ride.passengerId === currentPhoneCitizen.id || ride.driverId === currentPhoneCitizen.id)
      );
      if (!isAdmin && !isParticipant) return 'لا تملك صلاحية إلغاء هذه الرحلة.';
      try {
        await fsUpdateRideStatus({ rideId: ride.id, status: 'cancelled', updatedAt: nowIso });
      } catch (err) {
        console.error(err);
        return 'تعذر إلغاء الرحلة.';
      }
      mutateDb((prev) => ({
        ...prev,
        rideRequests: prev.rideRequests.map((r) =>
          r.id === ride.id ? { ...r, status: 'cancelled' as const, updatedAt: nowIso } : r
        ),
      }));
      addToast('info', 'تم إلغاء طلب التوصيل.');
      return null;
    }

    if (phoneSession?.kind !== 'citizen' || !currentPhoneCitizen) {
      return 'عمليات القيادة متاحة لحسابات المواطنين.';
    }

    const isApprovedTaxiDriver = db.taxiDriverApplications.some(
      (a) => a.citizenId === currentPhoneCitizen.id && a.status === 'approved'
    );
    if (!isApprovedTaxiDriver) {
      return 'حسابك غير معتمد كسائق تاكسي حالياً. يرجى التقديم عبر تطبيق سائقي التاكسي وانتظار موافقة الإدارة.';
    }

    if (status === 'accepted') {
      if (ride.status !== 'pending') return 'تم قبول هذه الرحلة بالفعل من سائق آخر.';
      if (ride.passengerId === currentPhoneCitizen.id) {
        return 'لا يمكنك قبول طلبك الشخصي كسائق.';
      }
      const driverId = currentPhoneCitizen.id;
      const driverName = getCitizenFullName(currentPhoneCitizen);
      const driverNationalId = currentPhoneCitizen.nationalId;
      try {
        await fsUpdateRideStatus({
          rideId: ride.id,
          status: 'accepted',
          driverId,
          driverName,
          driverNationalId,
          updatedAt: nowIso,
        });
      } catch (err) {
        console.error(err);
        return 'تعذر قبول الرحلة.';
      }
      mutateDb((prev) => ({
        ...prev,
        rideRequests: prev.rideRequests.map((r) =>
          r.id === ride.id
            ? {
                ...r,
                status: 'accepted' as const,
                driverId,
                driverName,
                driverNationalId,
                updatedAt: nowIso,
              }
            : r
        ),
      }));
      addToast('success', 'تم قبول الرحلة! يمكنك التوجه للراكب الآن.');
      return null;
    }

    if (ride.driverId !== currentPhoneCitizen.id) {
      return 'فقط السائق المكلّف يمكنه تحديث مراحل الرحلة.';
    }
    try {
      await fsUpdateRideStatus({ rideId: ride.id, status, updatedAt: nowIso });
    } catch (err) {
      console.error(err);
      return 'تعذر تحديث حالة الرحلة.';
    }
    mutateDb((prev) => ({
      ...prev,
      rideRequests: prev.rideRequests.map((r) =>
        r.id === ride.id ? { ...r, status, updatedAt: nowIso } : r
      ),
    }));
    return null;
  };

  const handleCompleteRideWithPayment = async (rideId: string): Promise<string | null> => {
    const ride = db.rideRequests.find((r) => r.id === rideId);
    if (!ride) return 'الرحلة غير موجودة.';
    if (ride.status === 'completed' || ride.status === 'cancelled') {
      return 'هذه الرحلة مغلقة بالفعل.';
    }
    if (!ride.driverId) return 'لا يوجد سائق مسجّل على هذه الرحلة.';

    const passenger = db.citizens.find((c) => c.id === ride.passengerId);
    const driver = db.citizens.find((c) => c.id === ride.driverId);
    if (!passenger || !driver) return 'تعذر العثور على بيانات الراكب أو السائق.';

    const isDriver = currentPhoneCitizen?.id === driver.id;
    const isAdmin = phoneSession?.kind === 'admin';
    if (!isDriver && !isAdmin) return 'فقط السائق المكلّف أو الإدارة يمكنه إنهاء الرحلة.';

    const passengerBal = passenger.balance ?? 0;
    const payable = Math.min(passengerBal, Math.max(0, ride.suggestedPrice));
    const nowIso = new Date().toISOString();
    const passengerNextBalance = Math.round((passengerBal - payable) * 100) / 100;
    const driverNextBalance = Math.round(((driver.balance ?? 0) + payable) * 100) / 100;

    const bankTx: BankTransaction | undefined =
      payable > 0 && passenger.id !== driver.id
        ? {
            id: generateId('btx'),
            type: 'transfer',
            fromCitizenId: passenger.id,
            fromName: ride.passengerName,
            fromNationalId: ride.passengerNationalId,
            toCitizenId: driver.id,
            toName: ride.driverName ?? getCitizenFullName(driver),
            toNationalId: ride.driverNationalId ?? driver.nationalId,
            amount: payable,
            reason: `أجرة توصيل: ${ride.pickupLocation} ← ${ride.destination}`,
            createdAt: nowIso,
          }
        : undefined;

    const log: OperationLog = {
      id: generateId('log'),
      action: 'إتمام رحلة توصيل',
      details: `${ride.driverName ?? getCitizenFullName(driver)} أوصل ${ride.passengerName} وحصّل ${formatCurrency(payable)}`,
      actorName: ride.driverName ?? getCitizenFullName(driver),
      actorAgency: 'admin',
      timestamp: nowIso,
    };

    try {
      await fsCompleteRideWithPayment({
        rideId: ride.id,
        passengerId: passenger.id,
        passengerNextBalance,
        driverId: driver.id,
        driverNextBalance,
        paidAmount: payable,
        updatedAt: nowIso,
        bankTx,
        log,
      });
    } catch (err) {
      console.error(err);
      return 'تعذر إتمام تسوية الرحلة في السحابة.';
    }
    mutateDb((prev) => ({
      ...prev,
      rideRequests: prev.rideRequests.map((r) =>
        r.id === ride.id
          ? { ...r, status: 'completed' as const, paidAmount: payable, updatedAt: nowIso }
          : r
      ),
      citizens: prev.citizens.map((c) => {
        if (c.id === passenger.id) return { ...c, balance: passengerNextBalance };
        if (c.id === driver.id) return { ...c, balance: driverNextBalance };
        return c;
      }),
      bankTransactions: bankTx ? [bankTx, ...prev.bankTransactions] : prev.bankTransactions,
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    addToast('success', `تم إكمال الرحلة وتحويل ${formatCurrency(payable)} تلقائياً!`);
    return null;
  };

  // ==================== 5. TAXI DRIVER APPLICATIONS ====================

  const handleSubmitTaxiDriverApplication = async (): Promise<string | null> => {
    if (phoneSession?.kind !== 'citizen' || !currentPhoneCitizen) {
      return 'تقديم طلب الانضمام متاح لحسابات المواطنين.';
    }
    const canonicalId = `tdrv_${currentPhoneCitizen.id}`;
    const existing = db.taxiDriverApplications.find(
      (a) => a.citizenId === currentPhoneCitizen.id || a.id === canonicalId
    );
    if (existing?.status === 'approved') {
      return 'أنت معتمد بالفعل كسائق تاكسي رسمي.';
    }
    if (existing?.status === 'pending') {
      return 'طلبك قيد المراجعة بالفعل من قبل الإدارة.';
    }

    const nowIso = new Date().toISOString();
    const payload: TaxiDriverApplication = {
      id: existing ? existing.id : canonicalId,
      citizenId: currentPhoneCitizen.id,
      citizenName: getCitizenFullName(currentPhoneCitizen),
      citizenNationalId: currentPhoneCitizen.nationalId,
      status: 'pending',
      createdAt: existing?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };

    try {
      await fsSubmitTaxiDriverApplication(payload, Boolean(existing));
    } catch (err) {
      console.error(err);
      return 'تعذر إرسال طلب الانضمام إلى السحابة.';
    }
    mutateDb((prev) => ({
      ...prev,
      taxiDriverApplications: mergeDocsById(prev.taxiDriverApplications, [payload]),
    }));
    addToast('success', 'تم إرسال طلبك بنجاح! الطلب قيد المراجعة من قبل الإدارة.');
    return null;
  };

  const handleReviewTaxiDriverApplication = async (params: {
    appId: string;
    status: TaxiDriverStatus;
    adminNote?: string;
  }): Promise<string | null> => {
    const isAdminActor = phoneSession?.kind === 'admin' || currentUser?.agency === 'admin';
    if (!isAdminActor) return 'غير مصرح لك بمراجعة طلبات سائقي التاكسي.';
    const targetApp = db.taxiDriverApplications.find((a) => a.id === params.appId);
    if (!targetApp) return 'الطلب غير موجود.';

    const nowIso = new Date().toISOString();
    const actor = phoneAdminAccount?.fullName ?? currentUser?.fullName ?? 'المسؤول العام';
    const actionLabel =
      params.status === 'approved'
        ? 'اعتماد سائق تاكسي'
        : params.status === 'rejected'
          ? 'رفض طلب سائق تاكسي'
          : params.status === 'revoked'
            ? 'سحب صلاحية سائق تاكسي'
            : 'تحديث طلب سائق تاكسي';

    const log: OperationLog = {
      id: generateId('log'),
      action: actionLabel,
      details: `${targetApp.citizenName} (#${targetApp.citizenNationalId})${params.adminNote ? ` — ${params.adminNote}` : ''}`,
      actorName: actor,
      actorAgency: 'admin',
      timestamp: nowIso,
    };

    try {
      await fsUpdateTaxiDriverApplicationStatus({
        appId: targetApp.id,
        status: params.status,
        adminNote: params.adminNote,
        reviewedBy: actor,
        reviewedAt: nowIso,
        log,
      });
    } catch (err) {
      console.error(err);
      return 'تعذر تحديث حالة طلب السائق في السحابة.';
    }
    mutateDb((prev) => ({
      ...prev,
      taxiDriverApplications: prev.taxiDriverApplications.map((a) =>
        a.id === targetApp.id
          ? {
              ...a,
              status: params.status,
              adminNote: params.adminNote ?? a.adminNote,
              reviewedBy: actor,
              reviewedAt: nowIso,
              updatedAt: nowIso,
            }
          : a
      ),
      logs: [log, ...prev.logs].slice(0, 250),
    }));
    addToast('success', `${actionLabel}: ${targetApp.citizenName}`);
    return null;
  };

  const handleDeleteTaxiDriverApplication = (appId: string) => {
    const isAdminActor = phoneSession?.kind === 'admin' || currentUser?.agency === 'admin';
    if (!isAdminActor) return;
    mutateDb((prev) => ({
      ...prev,
      taxiDriverApplications: prev.taxiDriverApplications.filter((a) => a.id !== appId),
    }));
    runCloudOp(
      fsDeleteTaxiDriverApplication(appId),
      'تعذر حذف سجل طلب السائق من السحابة.'
    );
    addToast('info', 'تم حذف سجل طلب سائق التاكسي.');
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
    const currentWallpaperId: PhoneWallpaperId = getWallpaperOption(
      isAdminPhone
        ? db.settings.adminWallpaperId
        : phoneSession?.kind === 'citizen'
          ? currentPhoneCitizen?.wallpaperId
          : lastWallpaperId
    ).id;
    const installedApps: InstallableAppId[] = isAdminPhone
      ? [
          'mdt',
          'taghreeda',
          'tikbook',
          'gang_tablet',
          'investments',
          'market',
          'bills',
          'jobs_center',
          'rides',
          'taxi_driver',
          'notes',
        ]
      : Array.isArray(currentPhoneCitizen?.installedApps)
        ? currentPhoneCitizen.installedApps
        : currentPhoneCitizen?.mdtInstalled
          ? ['mdt']
          : [];
    const isMdtInstalledForPhone = !isAdminPhone && installedApps.includes('mdt');
    const openReportsCount = isAdminPhone
      ? db.emergencyReports.filter((r) => r.status !== 'مغلق').length
      : db.emergencyReports.filter(
          (r) =>
            r.reporterCitizenId === currentPhoneCitizen?.id && r.status !== 'مغلق'
        ).length;

    const phoneTheme: PhoneThemeMode = 'dark';
    const phoneLanguage: PhoneLanguage = isAdminPhone
      ? db.settings.adminPhoneLanguage ?? 'ar'
      : currentPhoneCitizen?.phoneLanguage ?? 'ar';
    const expectedPhonePin = isAdminPhone
      ? db.settings.adminPhonePin || '0000'
      : currentPhoneCitizen?.phonePin || '0000';
    const phoneOwnerName = isAdminPhone
      ? phoneAdminAccount?.fullName ?? 'المسؤول العام'
      : getCitizenFullName(currentPhoneCitizen);
    const phoneOwnerNationalId = isAdminPhone
      ? 'ADMIN'
      : currentPhoneCitizen?.nationalId ?? '000000';
    const needsPhoneSetup =
      Boolean(phoneSession) &&
      !isAdminPhone &&
      Boolean(currentPhoneCitizen) &&
      (!currentPhoneCitizen?.phoneSetupCompleted || !currentPhoneCitizen?.phonePin);

    const unreadMessagesCount = currentPhoneCitizen
      ? db.messages.filter(
          (m) => m.receiverId === currentPhoneCitizen.id && !m.readAt && !m.isDeleted
        ).length
      : 0;

    const unpaidBillsCount = currentPhoneCitizen
      ? db.cityBills.filter(
          (b) => b.citizenId === currentPhoneCitizen.id && b.status === 'unpaid'
        ).length +
        db.records.filter(
          (r) =>
            r.citizenId === currentPhoneCitizen.id &&
            r.type === 'citation' &&
            r.fineAmount > 0 &&
            r.status === 'غير مدفوعة'
        ).length
      : isAdminPhone
        ? db.cityBills.filter((b) => b.status === 'unpaid').length
        : 0;

    const currentCitizenTaxiDriverApp = currentPhoneCitizen
      ? db.taxiDriverApplications.find(
          (a) => a.citizenId === currentPhoneCitizen.id || a.id === `tdrv_${currentPhoneCitizen.id}`
        ) ?? null
      : null;

    const isApprovedCitizenTaxiDriver = Boolean(
      isAdminPhone || currentCitizenTaxiDriverApp?.status === 'approved'
    );

    const activeRidesCount = currentPhoneCitizen
      ? db.rideRequests.filter(
          (r) =>
            r.passengerId === currentPhoneCitizen.id &&
            ['pending', 'accepted', 'en_route', 'in_progress'].includes(r.status)
        ).length
      : db.rideRequests.filter((r) =>
          ['pending', 'accepted', 'en_route', 'in_progress'].includes(r.status)
        ).length;

    const activeDriverRidesCount = isApprovedCitizenTaxiDriver
      ? db.rideRequests.filter((r) => {
          if (r.status === 'pending') {
            return !currentPhoneCitizen || r.passengerId !== currentPhoneCitizen.id;
          }
          if (['accepted', 'en_route', 'in_progress'].includes(r.status)) {
            return isAdminPhone || (currentPhoneCitizen && r.driverId === currentPhoneCitizen.id);
          }
          return false;
        }).length
      : 0;

    const phoneCitizenAgencyAcc = currentPhoneCitizen
      ? db.accounts.find((a) => a.citizenId === currentPhoneCitizen.id && a.active)
      : undefined;
    const isPhonePolice = Boolean(
      currentPhoneCitizen &&
        (phoneCitizenAgencyAcc?.agency === 'police' ||
          db.policeRoster.some((o) => o.citizenId === currentPhoneCitizen.id))
    );
    const isPhoneHealth = Boolean(
      currentPhoneCitizen &&
        (phoneCitizenAgencyAcc?.agency === 'health' ||
          db.healthRoster.some((o) => o.citizenId === currentPhoneCitizen.id))
    );
    const isPhoneJustice = phoneCitizenAgencyAcc?.agency === 'justice';
    const canIssuePhoneBills =
      isAdminPhone || isPhonePolice || isPhoneHealth || isPhoneJustice;
    const phoneBillsIssuerLabel = isAdminPhone
      ? phoneLanguage === 'en'
        ? 'City Administration'
        : 'الإدارة العامة للمدينة'
      : isPhonePolice
        ? phoneLanguage === 'en'
          ? 'Police Dept'
          : 'الشرطة'
        : isPhoneHealth
          ? phoneLanguage === 'en'
            ? 'EMS / Hospital'
            : 'الصحة / المستشفى'
          : isPhoneJustice
            ? phoneLanguage === 'en'
              ? 'Justice Dept'
              : 'العدل'
            : phoneLanguage === 'en'
              ? 'City Official'
              : 'جهة رسمية';

    const isPhoneHackedBlocked = isPhoneHackedActiveForCitizen;
    const isPhoneCitizenJailed = isPhoneCitizenCurrentlyJailed;

    const handleNotificationClick = (notif: PhoneNotificationItem) => {
      if (notif.kind === 'toast') {
        setActiveBannerNotif(null);
        if (
          notif.navigateOnClick &&
          phoneSession &&
          !needsPhoneSetup &&
          !isPhoneLocked &&
          !isPhoneHackedBlocked &&
          !isPhoneCitizenJailed
        ) {
          if (notif.appId === 'gang_tablet') setGangTabletSupervisorLaunch(false);
          setActivePhoneApp(notif.appId);
        }
        return;
      }
      setPhoneNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
      );
      setActiveBannerNotif(null);
      if (
        phoneSession &&
        !needsPhoneSetup &&
        !isPhoneLocked &&
        !isPhoneHackedBlocked &&
        !isPhoneCitizenJailed
      ) {
        if (notif.appId === 'ministry_bulletins') {
          if (currentUser && currentUser.agency !== 'admin') {
            setActiveTab('announcements');
            setDeviceMode('tablet');
          }
          return;
        }
        if (notif.appId === 'gang_tablet') setGangTabletSupervisorLaunch(false);
        setActivePhoneApp(notif.appId);
      }
    };

    if (
      phoneSession &&
      !needsPhoneSetup &&
      !isPhoneLocked &&
      isAdminPhone &&
      activePhoneApp === 'admin_app'
    ) {
      return (
        <div
          className="min-h-screen flex flex-col items-center justify-center lg:p-4 xl:p-6 bg-[#04060D]"
          dir="rtl"
        >
          <div className="w-full max-w-[1440px] flex-1 min-h-screen lg:min-h-[calc(100vh-3rem)] lg:max-h-[940px] lg:rounded-[28px] lg:border-[6px] shadow-2xl overflow-hidden flex flex-col relative lg:border-slate-800 bg-[#070B14]">
            <PhoneAdminApp
              adminName={phoneAdminAccount?.fullName ?? 'المسؤول العام'}
              adminUsername={phoneAdminAccount?.username ?? EXCLUSIVE_ADMIN_USERNAME}
              theme={phoneTheme}
              language={phoneLanguage}
              onBack={() => {
                setSelectedCitizenId(null);
                setActivePhoneApp('home');
              }}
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
              onDeleteCitizen={handleDeleteCitizen}
              onOpenCitizen={(id) => setSelectedCitizenId(id)}
              onSetCitizenJail={handleSetCitizenJail}
              onTogglePhonesHacked={handleTogglePhonesHacked}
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
              actorName={phoneAdminAccount?.fullName ?? 'المسؤول العام'}
              gangs={db.gangs}
              gangRanks={db.gangRanks}
              gangMembers={db.gangMembers}
              turfZones={db.turfZones}
              onSaveGang={handleSaveGang}
              onDeleteGang={handleDeleteGang}
              onSaveGangRank={handleSaveGangRank}
              onDeleteGangRank={handleDeleteGangRank}
              onAddGangMember={handleAddGangMember}
              onUpdateGangMemberRank={handleUpdateGangMemberRank}
              onRemoveGangMember={handleRemoveGangMember}
              onSaveTurfZone={handleSaveTurfZone}
              onDeleteTurfZone={handleDeleteTurfZone}
              gangSupervisors={db.gangSupervisors}
              gangBroadcastLogs={db.gangBroadcastLogs}
              onSaveGangSupervisor={handleSaveGangSupervisor}
              onDeleteGangSupervisor={handleDeleteGangSupervisor}
              entityAccounts={db.entityAccounts}
              entityTransactions={db.entityTransactions}
              onSaveEntityAccount={handleSaveEntityAccount}
              onDeleteEntityAccount={handleDeleteEntityAccount}
              onAdminAdjustEntityAccount={handleAdminAdjustEntityAccount}
              tikbookLiveStreams={db.tikbookLiveStreams}
              tikbookLiveSpeechLogs={db.tikbookLiveSpeechLogs}
              tikbookLiveGiftRecords={db.tikbookLiveGiftRecords}
              tikbookLiveBans={db.tikbookLiveBans}
              onAdminStopLiveStream={handleAdminStopLiveStream}
              onToggleTikbookLiveBan={handleToggleTikbookLiveBan}
              mapPins={db.mapPins}
              onUpdateCityMapUrl={handleUpdateCityMapUrl}
              onSaveMapPin={handleSaveMapPin}
              onDeleteMapPin={handleDeleteMapPin}
              onAdminUpdateCitizenPin={handleAdminUpdateCitizenPin}
              cryptoAssets={db.cryptoAssets}
              cryptoSettings={db.cryptoSettings}
              cryptoNews={db.cryptoNews}
              cryptoHoldings={db.cryptoHoldings}
              cryptoTransactions={db.cryptoTransactions}
              onAdminSetCryptoPrice={handleAdminSetCryptoPrice}
              onAdminTriggerCryptoWave={handleAdminTriggerCryptoWave}
              onAdminUpdateCryptoSettings={handleAdminUpdateCryptoSettings}
              onAdminCreateCryptoNews={handleAdminCreateCryptoNews}
              onAdminDeleteCryptoNews={handleAdminDeleteCryptoNews}
              jobApplications={db.jobApplications}
              onUpdateJobApplicationStatus={handleUpdateJobApplicationStatus}
              onDeleteJobApplication={handleDeleteJobApplication}
              cityBills={db.cityBills}
              onAdminCreateCityBill={(payload) =>
                handleCreateCityBill({ ...payload, forceAgency: 'admin' })
              }
              onAdminDeleteCityBill={handleDeleteCityBill}
              taxiDriverApplications={db.taxiDriverApplications}
              onReviewTaxiDriverApplication={handleReviewTaxiDriverApplication}
              onDeleteTaxiDriverApplication={handleDeleteTaxiDriverApplication}
            />
          </div>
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
              currentAgency="admin"
              canManageCitizens={true}
              canManageAssets={true}
              canIssueCitations={true}
              canManageVerdicts={true}
              canManageWarrants={true}
              canIssuePoliceWarrant={true}
              canDeleteRecords={true}
              canManageHealthReports={true}
              canManageJail={true}
              onSetCitizenJail={handleSetCitizenJail}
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
              onAddCityBill={(payload) => handleCreateCityBill({ ...payload, forceAgency: 'admin' })}
              onSaveCitizenAvatar={(citId, avatarUrl) => {
                const nextAvatar = avatarUrl.trim();
                mutateDb((prev) => ({
                  ...prev,
                  citizens: prev.citizens.map((c) =>
                    c.id === citId ? { ...c, avatarUrl: nextAvatar } : c
                  ),
                }));
                runCloudOp(
                  fsUpdateCitizen(citId, { avatarUrl: nextAvatar }),
                  'تعذر تحديث صورة المواطن في السحابة.'
                );
                addToast('success', 'تم تحديث صورة المواطن الشخصية.');
              }}
              onNotify={(type, text) => addToast(type, text)}
            />
          )}
          <ToastContainer
            toasts={toasts}
            onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
          />
        </div>
      );
    }

    if (
      phoneSession &&
      !needsPhoneSetup &&
      !isPhoneLocked &&
      !isPhoneHackedBlocked &&
      !isPhoneCitizenJailed &&
      activePhoneApp === 'gang_tablet'
    ) {
      return (
        <div
          className="min-h-screen bg-[#04060D] flex flex-col items-center justify-center lg:p-4 xl:p-6"
          dir={phoneLanguage === 'en' ? 'ltr' : 'rtl'}
        >
          <div className="w-full max-w-[1360px] flex-1 min-h-screen lg:min-h-[calc(100vh-3rem)] lg:max-h-[920px] lg:rounded-[28px] lg:border-[6px] lg:border-slate-800 bg-[#06080F] shadow-2xl overflow-hidden flex flex-col relative">
            <PhoneGangTabletApp
              key={`gang-tablet-${gangTabletSupervisorLaunch ? 'sup' : 'std'}`}
              currentCitizen={currentPhoneCitizen}
              isAdminSession={isAdminPhone}
              adminAccountId={phoneAdminAccount?.id}
              citizens={db.citizens}
              gangs={db.gangs}
              gangRanks={db.gangRanks}
              gangMembers={db.gangMembers}
              gangMessages={db.gangMessages}
              gangAnnouncements={db.gangAnnouncements}
              gangSupervisors={db.gangSupervisors}
              gangBroadcastLogs={db.gangBroadcastLogs}
              initialSupervisorPortal={gangTabletSupervisorLaunch}
              turfZones={db.turfZones}
              cityMapUrl={db.settings.cityMapUrl}
              mapPins={db.mapPins}
              darkWebPosts={db.darkWebPosts}
              darkWebComments={db.darkWebComments}
              darkWebReactions={db.darkWebReactions}
              entityAccounts={db.entityAccounts}
              entityTransactions={db.entityTransactions}
              onBack={() => {
                setGangTabletSupervisorLaunch(false);
                setActivePhoneApp('home');
              }}
              onSendGangMessage={handleSendGangMessage}
              onDeleteGangMessage={handleDeleteGangMessage}
              onCreateAnnouncement={handleCreateGangAnnouncement}
              onDeleteAnnouncement={handleDeleteGangAnnouncement}
              onSendGangBroadcast={handleSendGangBroadcast}
              onCreateDarkWebPost={handleCreateDarkWebPost}
              onDeleteDarkWebPost={handleDeleteDarkWebPost}
              onCreateDarkWebComment={handleCreateDarkWebComment}
              onDeleteDarkWebComment={handleDeleteDarkWebComment}
              onToggleDarkWebReaction={handleToggleDarkWebReaction}
              onAddGangMember={handleAddGangMember}
              onUpdateGangMemberRank={handleUpdateGangMemberRank}
              onRemoveGangMember={handleRemoveGangMember}
              onSaveGangRank={handleSaveGangRank}
              onDeleteGangRank={handleDeleteGangRank}
            />
          </div>
          <ToastContainer
            toasts={toasts}
            onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
          />
        </div>
      );
    }

    const showBrowserNotifPrompt =
      Boolean(
        phoneSession &&
          !needsPhoneSetup &&
          !isPhoneLocked &&
          !isPhoneHackedBlocked &&
          !isPhoneCitizenJailed
      ) &&
      isBrowserNotificationsSupported() &&
      browserNotifPerm === 'default' &&
      !dismissedNotifBanner;

    const noteOwnerId = isAdminPhone
      ? phoneAdminAccount?.id ?? 'acc-admin'
      : currentPhoneCitizen?.id ?? '';
    const noteOwnerType: 'citizen' | 'admin' = isAdminPhone ? 'admin' : 'citizen';
    const ownerNotes = db.citizenNotes.filter(
      (n) => n.ownerId === noteOwnerId && n.ownerType === noteOwnerType
    );

    return (
      <>
        {showBrowserNotifPrompt && (
          <div
            dir={phoneLanguage === 'ar' ? 'rtl' : 'ltr'}
            className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-md rounded-2xl border backdrop-blur-xl px-3.5 py-2.5 shadow-2xl flex items-center justify-between gap-2.5 bg-slate-900/95 border-white/15 text-white"
          >
            <div className="min-w-0">
              <p className="text-xs font-extrabold truncate">
                {phoneLanguage === 'en'
                  ? 'Enable Browser Alerts'
                  : 'تفعيل تنبيهات المتصفح الفورية'}
              </p>
              <p className="text-[10.5px] truncate text-slate-300">
                {phoneLanguage === 'en'
                  ? 'Get instant alerts for new messages & live streams.'
                  : 'استلم إشعارات الرسائل والبثوث حتى عند تصغير النافذة.'}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleEnableBrowserNotifications}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold transition-colors"
              >
                {phoneLanguage === 'en' ? 'Allow' : 'تفعيل'}
              </button>
              <button
                type="button"
                onClick={() => setDismissedNotifBanner(true)}
                className="px-2 py-1.5 rounded-xl text-[11px] font-bold text-slate-400 hover:bg-white/10"
              >
                {phoneLanguage === 'en' ? 'Later' : 'لاحقاً'}
              </button>
            </div>
          </div>
        )}
        <SmartphoneFrame
          cityName={db.settings.cityName}
          showHomeBar={Boolean(
            phoneSession &&
              !needsPhoneSetup &&
              !isPhoneLocked &&
              (!isPhoneHackedBlocked || activePhoneApp === 'dark_chat') &&
              !isPhoneCitizenJailed
          )}
          wideLayout={Boolean(
            phoneSession &&
              !needsPhoneSetup &&
              !isPhoneLocked &&
              !isPhoneHackedBlocked &&
              !isPhoneCitizenJailed &&
              activePhoneApp === 'investments'
          )}
          theme={phoneTheme}
          language={phoneLanguage}
          timeFormat={phoneTimeFormat}
          notifications={isPhoneHackedBlocked || isPhoneCitizenJailed ? [] : phoneNotifications}
          activeBanner={isPhoneHackedBlocked || isPhoneCitizenJailed ? null : activeBannerNotif}
          onDismissBanner={() => setActiveBannerNotif(null)}
          onClickNotification={handleNotificationClick}
          onClearNotifications={() => setPhoneNotifications([])}
          onLockDevice={
            phoneSession && !needsPhoneSetup ? () => setIsPhoneLocked(true) : undefined
          }
          onPressHome={() => {
            setInitialTikbookVideoId(null);
            setGangTabletSupervisorLaunch(false);
            setActivePhoneApp('home');
          }}
        >
          {!phoneSession ? (
            <SmartphoneLoginScreen
              cityName={db.settings.cityName}
              cityLogoUrl={db.settings.cityLogoUrl}
              wallpaperId={lastWallpaperId}
              phonesHacked={Boolean(db.settings.phonesHacked)}
              onOpenHackerTerminal={() => {
                setHackerReturnMode('phone');
                setDeviceMode('hacker_pc');
              }}
              onCitizenLogin={handlePhoneCitizenLogin}
              onAdminLogin={handlePhoneAdminLogin}
            />
          ) : needsPhoneSetup && currentPhoneCitizen ? (
            <PhoneSetupWizard
              cityName={db.settings.cityName}
              cityLogoUrl={db.settings.cityLogoUrl}
              ownerName={phoneOwnerName}
              initialTheme={phoneTheme}
              initialLanguage={phoneLanguage}
              onComplete={handleCompletePhoneSetup}
            />
          ) : isPhoneLocked ? (
            <PhoneLockScreen
              cityName={db.settings.cityName}
              cityLogoUrl={db.settings.cityLogoUrl}
              ownerName={phoneOwnerName}
              ownerNationalId={phoneOwnerNationalId}
              expectedPin={expectedPhonePin}
              avatarUrl={currentAvatarUrl}
              wallpaperId={currentWallpaperId}
              theme={phoneTheme}
              language={phoneLanguage}
              timeFormat={phoneTimeFormat}
              onUnlock={() => {
                void handlePhonePinUnlock();
              }}
              onNotYouLogout={handlePhoneLogout}
            />
          ) : isPhoneCitizenJailed && currentPhoneCitizen ? (
            <PhoneJailedScreen
              citizen={currentPhoneCitizen}
              cityName={db.settings.cityName}
              onLogout={handlePhoneLogout}
            />
          ) : isPhoneHackedBlocked && activePhoneApp === 'dark_chat' ? (
            <PhoneDarkChatApp
              localScopeKey={noteOwnerId || 'anon'}
              language={phoneLanguage}
              onBack={() => setActivePhoneApp('home')}
              onNotify={(type, text) => addToast(type, text)}
            />
          ) : isPhoneHackedBlocked ? (
            <PhoneHackedScreen
              cityName={db.settings.cityName}
              ownerNationalId={phoneOwnerNationalId}
              hackedAt={db.settings.phonesHackedAt}
              onOpenDarkChat={() => setActivePhoneApp('dark_chat')}
              onOpenHackerTerminal={() => {
                setHackerReturnMode('phone');
                setDeviceMode('hacker_pc');
              }}
              onLogout={handlePhoneLogout}
            />
          ) : activePhoneApp === 'home' ? (
            <PhoneHomeScreen
              cityName={db.settings.cityName}
              session={phoneSession}
              citizen={currentPhoneCitizen}
              adminAccount={phoneAdminAccount}
              avatarUrl={currentAvatarUrl}
              wallpaperId={currentWallpaperId}
              theme={phoneTheme}
              language={phoneLanguage}
              installedApps={installedApps}
              mdtInstalled={isMdtInstalledForPhone}
              openReportsCount={openReportsCount}
              unreadMessagesCount={unreadMessagesCount}
              unpaidBillsCount={unpaidBillsCount}
              activeRidesCount={activeRidesCount}
              activeDriverRidesCount={activeDriverRidesCount}
              activeGangSupervisor={activePhoneGangSupervisor}
              assignedSupervisorGangsCount={assignedSupervisorGangsCount}
              onOpenApp={(app) => {
                if (app !== 'tikbook') setInitialTikbookVideoId(null);
                if (app === 'gang_tablet') setGangTabletSupervisorLaunch(false);
                setActivePhoneApp(app);
              }}
              onOpenMdtTablet={handleOpenMdtTablet}
              onOpenGangSupervisorPortal={() => {
                setGangTabletSupervisorLaunch(true);
                setActivePhoneApp('gang_tablet');
              }}
              onUninstallApp={handleUninstallPhoneApp}
              onLogout={handlePhoneLogout}
            />
          ) : activePhoneApp === 'bank' ? (
            <PhoneBankApp
              currentCitizen={currentPhoneCitizen}
              isAdminSession={isAdminPhone}
              citizens={db.citizens}
              transactions={db.bankTransactions}
              entityAccounts={db.entityAccounts}
              entityTransactions={db.entityTransactions}
              onBack={() => setActivePhoneApp('home')}
              onTransfer={handlePhoneTransfer}
              onAdminAdjustBalance={handleAdminAdjustBalance}
              onAdminDisburseSalary={(amount, reason) =>
                handleAdminDisburseSalary('all', amount, reason)
              }
              onEntityDeposit={handleCitizenEntityDeposit}
              onEntityWithdraw={handleCitizenEntityWithdraw}
              theme={phoneTheme}
              language={phoneLanguage}
            />
          ) : activePhoneApp === 'investments' ? (
            <PhoneInvestmentsApp
              currentCitizen={currentPhoneCitizen}
              isAdminSession={isAdminPhone}
              assets={db.cryptoAssets}
              settings={db.cryptoSettings}
              holdings={db.cryptoHoldings}
              news={db.cryptoNews}
              transactions={db.cryptoTransactions}
              theme={phoneTheme}
              language={phoneLanguage}
              onBack={() => setActivePhoneApp('home')}
              onBuyCrypto={handleBuyCrypto}
              onSellCrypto={handleSellCrypto}
            />
          ) : activePhoneApp === 'market' ? (
            <PhoneMarketApp
              currentCitizen={currentPhoneCitizen}
              isAdminSession={isAdminPhone}
              listings={db.marketListings}
              theme={phoneTheme}
              language={phoneLanguage}
              onBack={() => setActivePhoneApp('home')}
              onCreateListing={handleCreateMarketListing}
              onBuyFixed={handleBuyMarketFixed}
              onPlaceBid={handlePlaceMarketBid}
              onSettleAuction={handleSettleMarketAuction}
              onDeleteListing={handleDeleteMarketListing}
            />
          ) : activePhoneApp === 'bills' ? (
            <PhoneBillsApp
              currentCitizen={currentPhoneCitizen}
              isAdminSession={isAdminPhone}
              canIssueBills={canIssuePhoneBills}
              issuerAgencyLabel={phoneBillsIssuerLabel}
              citizens={db.citizens}
              bills={db.cityBills}
              records={db.records}
              theme={phoneTheme}
              language={phoneLanguage}
              onBack={() => setActivePhoneApp('home')}
              onPayBill={handlePayCityBill}
              onPayCitation={handlePayCitationRecord}
              onCreateBill={(payload) => handleCreateCityBill(payload)}
            />
          ) : activePhoneApp === 'jobs_center' ? (
            <PhoneJobsCenterApp
              jobs={db.jobs}
              theme={phoneTheme}
              language={phoneLanguage}
              onBack={() => setActivePhoneApp('home')}
            />
          ) : activePhoneApp === 'rides' ? (
            <PhoneRidesApp
              currentCitizen={currentPhoneCitizen}
              isAdminSession={isAdminPhone}
              rides={db.rideRequests}
              theme={phoneTheme}
              language={phoneLanguage}
              onBack={() => setActivePhoneApp('home')}
              onCreateRide={handleCreateRideRequest}
              onCancelRide={(rideId) => handleUpdateRideStatus(rideId, 'cancelled')}
              onNegotiateRide={handleNegotiateRideOffer}
              onSendRideChat={handleSendRideChatMessage}
              onExpireRide={handleExpireRideRequest}
            />
          ) : activePhoneApp === 'taxi_driver' ? (
            <PhoneTaxiDriverApp
              currentCitizen={currentPhoneCitizen}
              isAdminSession={isAdminPhone}
              driverApplication={currentCitizenTaxiDriverApp}
              rides={db.rideRequests}
              theme={phoneTheme}
              language={phoneLanguage}
              onBack={() => setActivePhoneApp('home')}
              onSubmitDriverApplication={handleSubmitTaxiDriverApplication}
              onUpdateRideStatus={handleUpdateRideStatus}
              onCompleteRide={handleCompleteRideWithPayment}
              onNegotiateRide={handleNegotiateRideOffer}
              onSendRideChat={handleSendRideChatMessage}
              onExpireRide={handleExpireRideRequest}
            />
          ) : activePhoneApp === 'messages' ? (
            <PhoneMessagesApp
              currentCitizen={currentPhoneCitizen}
              citizens={db.citizens}
              messages={db.messages}
              chatGroups={db.chatGroups}
              chatGroupMessages={db.chatGroupMessages}
              chatPresence={db.chatPresence}
              theme={phoneTheme}
              language={phoneLanguage}
              onBack={() => setActivePhoneApp('home')}
              onSendMessage={handleSendPhoneMessage}
              onEditMessage={handleEditPhoneMessage}
              onToggleReaction={handleTogglePhoneReaction}
              onDeleteMessage={handleDeletePhoneMessage}
              onCreateGroup={handleCreateChatGroup}
              onLeaveGroup={handleLeaveChatGroup}
              onSendGroupMessage={handleSendGroupMessage}
              onEditGroupMessage={handleEditGroupMessage}
              onToggleGroupReaction={handleToggleGroupReaction}
              onDeleteGroupMessage={handleDeleteGroupMessage}
              onTypingActivity={handleTypingActivity}
              onMarkMessagesRead={handleMarkDirectMessagesRead}
              onSelectChat={(target) => {
                if (!target) return;
                if (target.kind === 'direct') {
                  void fetchWhatsAppConversationMessages(target.conversationId)
                    .then((msgs) => {
                      if (msgs.length > 0) {
                        mutateDb((prev) => ({
                          ...prev,
                          messages: mergeDocsById(prev.messages, msgs),
                        }));
                      }
                    })
                    .catch(() => {});
                } else {
                  void fetchWhatsAppGroupMessagesOnce(target.groupId)
                    .then((gmsgs) => {
                      if (gmsgs.length > 0) {
                        mutateDb((prev) => ({
                          ...prev,
                          chatGroupMessages: mergeDocsById(prev.chatGroupMessages, gmsgs),
                        }));
                      }
                    })
                    .catch(() => {});
                }
              }}
              onOpenTikbookVideo={(videoId) => {
                setInitialTikbookVideoId(videoId);
                setActivePhoneApp('tikbook');
              }}
            />
          ) : activePhoneApp === 'notes' ? (
            <PhoneNotesApp
              notes={ownerNotes}
              ownerId={noteOwnerId}
              ownerType={noteOwnerType}
              theme={phoneTheme}
              language={phoneLanguage}
              onBack={() => setActivePhoneApp('home')}
              onSaveNote={handleSaveCitizenNote}
              onDeleteNote={handleDeleteCitizenNote}
            />
          ) : activePhoneApp === 'dark_chat' ? (
            <PhoneDarkChatApp
              localScopeKey={noteOwnerId || 'anon'}
              language={phoneLanguage}
              onBack={() => setActivePhoneApp('home')}
              onNotify={(type, text) => addToast(type, text)}
            />
          ) : activePhoneApp === 'reports' ? (
            <PhoneReportsApp
              currentCitizen={currentPhoneCitizen}
              isAdminSession={isAdminPhone}
              provinces={db.provinces}
              reports={db.emergencyReports}
              onBack={() => setActivePhoneApp('home')}
              onCreateReport={handleCreateEmergencyReport}
              theme={phoneTheme}
              language={phoneLanguage}
            />
          ) : activePhoneApp === 'maps' ? (
            <PhoneMapsApp
              cityName={db.settings.cityName}
              cityMapUrl={db.settings.cityMapUrl}
              mapPins={db.mapPins}
              theme={phoneTheme}
              language={phoneLanguage}
              onBack={() => setActivePhoneApp('home')}
            />
          ) : activePhoneApp === 'store' ? (
            <PhoneStoreApp
              cityName={db.settings.cityName}
              installedApps={installedApps}
              isAdminSession={isAdminPhone}
              theme={phoneTheme}
              language={phoneLanguage}
              onBack={() => setActivePhoneApp('home')}
              onInstallApp={handleInstallPhoneApp}
              onUninstallApp={handleUninstallPhoneApp}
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
              currentPin={expectedPhonePin}
              currentTheme={phoneTheme}
              currentLanguage={phoneLanguage}
              timeFormat={phoneTimeFormat}
              soundNotificationsEnabled={
                isAdminPhone
                  ? db.settings.adminSoundNotificationsEnabled !== false
                  : currentPhoneCitizen?.soundNotificationsEnabled !== false
              }
              browserNotifPerm={browserNotifPerm}
              onBrowserNotifPermChange={setBrowserNotifPerm}
              onBack={() => setActivePhoneApp('home')}
              onSaveAvatar={handleSavePhoneAvatar}
              onSaveWallpaper={handleSavePhoneWallpaper}
              onSaveTimeFormat={handleSavePhoneTimeFormat}
              onSavePreferences={handleUpdatePhonePreferences}
            />
          ) : activePhoneApp === 'taghreeda' ? (
            <PhoneTaghreedaApp
              isAdminSession={isAdminPhone}
              citizen={currentPhoneCitizen}
              adminAccount={phoneAdminAccount}
              profiles={db.taghreedaProfiles}
              tweets={db.tweets}
              likes={db.tweetLikes}
              comments={db.tweetComments}
              follows={db.taghreedaFollows}
              theme={phoneTheme}
              language={phoneLanguage}
              onBack={() => setActivePhoneApp('home')}
              onSaveProfile={(payload, isNew) =>
                handleSaveSocialProfile('taghreeda', payload, isNew)
              }
              onCreateTweet={handleCreateTweet}
              onDeleteTweet={handleDeleteTweet}
              onToggleLike={handleToggleTweetLike}
              onCreateComment={handleCreateTweetComment}
              onDeleteComment={handleDeleteTweetComment}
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
              comments={db.tikbookComments}
              commentLikes={db.tikbookCommentLikes}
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
              onCreateComment={handleCreateTikbookComment}
              onDeleteComment={handleDeleteTikbookComment}
              onToggleCommentLike={handleToggleTikbookCommentLike}
              onToggleFollow={handleToggleTikbookFollow}
              onAdminToggleVerify={(profileId, verified) =>
                handleAdminVerifySocialProfile('tikbook', profileId, verified)
              }
              onShareToChat={handleShareTikbookToChat}
              onNotify={(type, text) => addToast(type, text)}
              liveStreams={db.tikbookLiveStreams}
              liveMessages={db.tikbookLiveMessages}
              liveBans={db.tikbookLiveBans}
              liveViewers={db.tikbookLiveViewers}
              onStartLiveStream={handleStartLiveStream}
              onEndLiveStream={handleEndLiveStream}
              onSendLiveSpeech={handleSendLiveSpeech}
              onSendLiveChatMessage={handleSendLiveChatMessage}
              onTapLiveLike={handleTapLiveLike}
              onSendLiveGift={handleSendLiveGift}
              onSendLivePkInvite={handleSendLivePkInvite}
              onCancelLivePkInvite={handleCancelLivePkInvite}
              onRespondLivePkInvite={handleRespondLivePkInvite}
              onSetLivePkMultiplier={handleSetLivePkMultiplier}
              onEndLivePkBattle={handleEndLivePkBattle}
              onClearLivePkResult={handleClearLivePkResult}
              onJoinLiveStream={handleJoinLiveStream}
              onLeaveLiveStream={handleLeaveLiveStream}
              onActiveLiveStreamChange={setActiveTikbookLiveStreamId}
              onRefreshLiveStreams={() => {
                void loadDomains(['tikbook_live_list'], true);
              }}
              theme={phoneTheme}
              language={phoneLanguage}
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
              theme={phoneTheme}
              language={phoneLanguage}
            />
          )}
        </SmartphoneFrame>
      </>
    );
  }

  // ==================== HACKER PC TERMINAL MODE ====================
  if (deviceMode === 'hacker_pc') {
    const isHackActive = Boolean(db.settings.phonesHacked);
    return (
      <>
        {!isHackActive || !cyberSession ? (
          <HackerTerminalLoginScreen
            cityName={db.settings.cityName}
            phonesHacked={isHackActive}
            accounts={db.accounts}
            onAuthenticated={(session) => setCyberSession(session)}
            onBack={() => setDeviceMode(hackerReturnMode)}
          />
        ) : (
          <HackerPcTerminalApp
            cityName={db.settings.cityName}
            cityMapUrl={db.settings.cityMapUrl}
            phonesHacked={isHackActive}
            session={cyberSession}
            onRestorePhonesGrid={handleRestorePhonesGridFromCyberTerminal}
            onSwitchSession={() => setCyberSession(null)}
            onBack={() => setDeviceMode(hackerReturnMode)}
          />
        )}
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  // ==================== LANDSCAPE TABLET MDT MODE ====================

  if (!currentUser || currentUser.agency === 'admin') {
    return (
      <div className="min-h-screen bg-[#060911] lg:p-4 xl:p-6 flex items-stretch justify-center">
        <div className="w-full max-w-[1440px] lg:rounded-[28px] lg:border-[6px] lg:border-slate-800 lg:shadow-[0_32px_90px_-15px_rgba(0,0,0,0.9)] overflow-hidden bg-[#0B0F19]">
          <LoginScreen
            cityName={db.settings.cityName}
            cityLogoUrl={db.settings.cityLogoUrl}
            phonesHacked={Boolean(db.settings.phonesHacked)}
            onLogin={handleLogin}
            onBackToPhone={() => setDeviceMode('phone')}
            onOpenHackerTerminal={() => {
              setHackerReturnMode('tablet');
              setDeviceMode('hacker_pc');
            }}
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
  }[currentUser.agency];

  const pendingReportsCount = db.emergencyReports.filter((r) => {
    if (r.status === 'مغلق') return false;
    if (isPolice) return r.agency === 'police';
    if (isHealth) return r.agency === 'health';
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
      visible: isPolice || isHealth,
      badge: pendingReportsCount,
    },
    {
      id: 'announcements',
      label: 'التعميمات الوزارية',
      icon: <Megaphone className="w-4 h-4" />,
      visible: isPolice || isHealth || isJustice,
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
      visible: isPolice || isJustice,
    },
    {
      id: 'warrants',
      label: 'نظام المطلوبين',
      icon: <Siren className="w-4 h-4" />,
      visible: isPolice || isJustice,
    },
    {
      id: 'roster',
      label: 'قائمة العساكر',
      icon: <CityEmblem variant="police" size={18} />,
      visible: isPolice,
    },
    {
      id: 'health_roster',
      label: 'كادر وزارة الصحة',
      icon: <CityEmblem variant="health" size={18} />,
      visible: isHealth,
    },
    {
      id: 'health_reports',
      label: 'التقارير الصحية',
      icon: <HeartPulse className="w-4 h-4" />,
      visible: isHealth,
    },
    {
      id: 'live_support_ledger',
      label: 'سجل دعم البثوث',
      icon: <Gift className="w-4 h-4" />,
      visible: isJustice,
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
                  entityAccounts={db.entityAccounts}
                  entityTransactions={db.entityTransactions}
                  canManageWarrants={canManageWarrants}
                  onOpenCitizen={(id) => setSelectedCitizenId(id)}
                  onUpdateWarrantStatus={handleUpdateWarrantStatus}
                  onNavigate={(tab) => setActiveTab(tab)}
                />
              )}

              {activeTab === 'reports' && (isPolice || isHealth) && (
                <IncomingReportsView
                  currentAgency={currentUser.agency}
                  reports={db.emergencyReports}
                  citizens={db.citizens}
                  onOpenCitizen={(id) => setSelectedCitizenId(id)}
                  onUpdateReportStatus={handleUpdateEmergencyReportStatus}
                />
              )}

              {activeTab === 'announcements' && (isPolice || isHealth || isJustice) && (
                <MinistryAnnouncementsView
                  cityName={db.settings.cityName}
                  currentAgency={
                    isHealth ? 'health' : isJustice ? 'justice' : 'police'
                  }
                  announcements={db.ministryAnnouncements}
                  defaultSenderName={currentUser.fullName}
                  defaultSenderRank={currentRankName}
                  canPublish={
                    (isPolice && commandMode) ||
                    (isHealth && healthCommandMode) ||
                    (isJustice && (judgePerms.manageVerdicts || judgePerms.manageWarrants))
                  }
                  canDelete={
                    (isPolice && commandMode) ||
                    (isHealth && healthCommandMode) ||
                    (isJustice && judgePerms.deleteRecords)
                  }
                  onCreateAnnouncement={handleCreateMinistryAnnouncement}
                  onDeleteAnnouncement={handleDeleteMinistryAnnouncement}
                />
              )}

              {activeTab === 'citizens' && (
                <CitizensView
                  citizens={db.citizens}
                  provinces={db.provinces}
                  jobs={db.jobs}
                  canManageCitizens={canManageCitizens}
                  onOpenCitizen={(id) => setSelectedCitizenId(id)}
                  onCreateCitizen={handleCreateCitizen}
                  onUpdateCitizen={handleUpdateCitizen}
                  onDeleteCitizen={handleDeleteCitizen}
                />
              )}

              {activeTab === 'records' && (isPolice || isJustice) && (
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

              {activeTab === 'warrants' && (isPolice || isJustice) && (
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

              {activeTab === 'roster' && isPolice && (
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

              {activeTab === 'health_roster' && isHealth && (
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

              {activeTab === 'health_reports' && isHealth && (
                <HealthReportsView
                  healthReports={db.healthReports}
                  citizens={db.citizens}
                  canDeleteReports={healthCommandMode}
                  onOpenCitizen={(id) => setSelectedCitizenId(id)}
                  onCreateHealthReport={handleCreateHealthReport}
                  onDeleteHealthReport={handleDeleteHealthReport}
                />
              )}

              {activeTab === 'live_support_ledger' && isJustice && (
                <LiveSupportLedgerView giftRecords={db.tikbookLiveGiftRecords} />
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
            canManageJail={isJustice}
            onSetCitizenJail={handleSetCitizenJail}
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
            onAddCityBill={(payload) => handleCreateCityBill(payload)}
            onSaveCitizenAvatar={(citId, avatarUrl) => {
              const nextAvatar = avatarUrl.trim();
              mutateDb((prev) => ({
                ...prev,
                citizens: prev.citizens.map((c) =>
                  c.id === citId ? { ...c, avatarUrl: nextAvatar } : c
                ),
              }));
              runCloudOp(
                fsUpdateCitizen(citId, { avatarUrl: nextAvatar }),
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
