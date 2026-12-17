import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Edit3,
  EyeOff,
  Globe,
  KeyRound,
  Landmark,
  LogOut,
  Map as MapIcon,
  Megaphone,
  MessageSquare,
  Plus,
  Send,
  Shield,
  ShieldCheck,
  Skull,
  Terminal,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Citizen,
  DarkWebCategory,
  DarkWebComment,
  DarkWebIdentityMode,
  DarkWebPost,
  DarkWebReaction,
  EntityAccount,
  EntityTransaction,
  Gang,
  GangAnnouncement,
  GangAnnouncementPriority,
  GangBroadcastLog,
  GangMember,
  GangMessage,
  GangRank,
  GangRankPermissions,
  GangSupervisor,
  TurfZone,
} from '../../types/mdt';
import {
  formatCurrency,
  formatDateTime,
  formatTimeOnly,
  getCitizenFullName,
} from '../../utils/mdtHelpers';
import { TurfMapCanvas } from '../TurfMapCanvas';

interface PhoneGangTabletAppProps {
  currentCitizen: Citizen | null;
  isAdminSession: boolean;
  adminAccountId?: string;
  citizens: Citizen[];
  gangs: Gang[];
  gangRanks: GangRank[];
  gangMembers: GangMember[];
  gangMessages: GangMessage[];
  gangAnnouncements: GangAnnouncement[];
  gangSupervisors: GangSupervisor[];
  gangBroadcastLogs: GangBroadcastLog[];
  initialSupervisorPortal?: boolean;
  turfZones: TurfZone[];
  darkWebPosts: DarkWebPost[];
  darkWebComments: DarkWebComment[];
  darkWebReactions: DarkWebReaction[];
  entityAccounts: EntityAccount[];
  entityTransactions: EntityTransaction[];
  cityMapUrl?: string;
  mapPins?: import('../../types/mdt').MapPin[];
  onBack: () => void;
  onSendGangMessage: (gangId: string, text: string, rankName: string) => Promise<void> | void;
  onDeleteGangMessage: (msgId: string) => Promise<void> | void;
  onCreateAnnouncement: (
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
  ) => Promise<void> | void;
  onDeleteAnnouncement: (annId: string) => Promise<void> | void;
  onSendGangBroadcast: (params: {
    supervisor: GangSupervisor;
    targetGangIds: string[];
    targetMode: 'all_assigned' | 'selected';
    title: string;
    content: string;
    priority: GangAnnouncementPriority;
  }) => Promise<void> | void;
  onCreateDarkWebPost: (params: {
    gang: Gang;
    identityMode: DarkWebIdentityMode;
    category: DarkWebCategory;
    content: string;
  }) => Promise<void> | void;
  onDeleteDarkWebPost: (postId: string) => Promise<void> | void;
  onCreateDarkWebComment: (params: {
    postId: string;
    gang: Gang;
    identityMode: DarkWebIdentityMode;
    content: string;
  }) => Promise<void> | void;
  onDeleteDarkWebComment: (commentId: string) => Promise<void> | void;
  onToggleDarkWebReaction: (postId: string, emoji: string, userId: string) => Promise<void> | void;
  onAddGangMember: (gangId: string, citizen: Citizen, rankId: string) => Promise<string | null> | string | null;
  onUpdateGangMemberRank: (memberId: string, rankId: string) => Promise<void> | void;
  onRemoveGangMember: (memberId: string) => Promise<void> | void;
  onSaveGangRank: (rank: GangRank, isNew: boolean) => Promise<void> | void;
  onDeleteGangRank: (rankId: string) => Promise<void> | void;
}

type GangTab = 'chat' | 'announcements' | 'map' | 'darkweb' | 'manage' | 'finance';

const EMOJI_OPTIONS = ['🔥', '💀', '👍', '👁️', '💰'] as const;

const CATEGORY_BADGES: Record<DarkWebCategory, string> = {
  تهديد: 'bg-rose-950/75 text-rose-300 border-rose-500/45',
  صفقة: 'bg-emerald-950/75 text-emerald-300 border-emerald-500/45',
  رسالة: 'bg-cyan-950/75 text-cyan-300 border-cyan-500/45',
};

const PERM_LABELS: { key: keyof GangRankPermissions; label: string }[] = [
  { key: 'manageMembersAndRanks', label: 'إدارة الأعضاء والرتب' },
  { key: 'publishAnnouncements', label: 'نشر التعميمات' },
  { key: 'sendEmergencyAlerts', label: 'تنبيهات الطوارئ' },
  { key: 'postDarkWeb', label: 'النشر بالدارك ويب' },
  { key: 'viewFinance', label: 'عرض مالية العصابة' },
];

const PRIORITY_META: Record<
  GangAnnouncementPriority,
  { label: string; badgeClass: string; buttonClass: string }
> = {
  normal: {
    label: 'عادي',
    badgeClass: 'bg-[#091810] border-emerald-500/35 text-emerald-200',
    buttonClass: 'bg-emerald-700 border-emerald-400 text-white',
  },
  important: {
    label: 'هام',
    badgeClass: 'bg-amber-500/20 border-amber-500/50 text-amber-300',
    buttonClass: 'bg-amber-600 border-amber-400 text-white',
  },
  urgent: {
    label: 'عاجل',
    badgeClass: 'bg-rose-600/25 border-rose-500/65 text-rose-200',
    buttonClass: 'bg-rose-600 border-rose-400 text-white',
  },
};

const CYBER_MATRIX_BG: React.CSSProperties = {
  backgroundColor: '#030805',
  backgroundImage:
    'linear-gradient(rgba(16, 185, 129, 0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(16, 185, 129, 0.045) 1px, transparent 1px), repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.22) 0px, rgba(0, 0, 0, 0.22) 1px, transparent 1px, transparent 3px)',
  backgroundSize: '24px 24px, 24px 24px, 100% 4px',
};

export const PhoneGangTabletApp: React.FC<PhoneGangTabletAppProps> = ({
  currentCitizen,
  isAdminSession,
  adminAccountId,
  citizens,
  gangs,
  gangRanks,
  gangMembers,
  gangMessages,
  gangAnnouncements,
  gangSupervisors,
  gangBroadcastLogs,
  initialSupervisorPortal = false,
  turfZones,
  darkWebPosts,
  darkWebComments,
  darkWebReactions,
  entityAccounts,
  entityTransactions,
  cityMapUrl,
  mapPins = [],
  onBack,
  onSendGangMessage,
  onDeleteGangMessage,
  onCreateAnnouncement,
  onDeleteAnnouncement,
  onSendGangBroadcast,
  onCreateDarkWebPost,
  onDeleteDarkWebPost,
  onCreateDarkWebComment,
  onDeleteDarkWebComment,
  onToggleDarkWebReaction,
  onAddGangMember,
  onUpdateGangMemberRank,
  onRemoveGangMember,
  onSaveGangRank,
  onDeleteGangRank,
}) => {
  const mySupervisorRecord = useMemo(() => {
    if (isAdminSession || !currentCitizen) return null;
    return (
      gangSupervisors.find(
        (s) =>
          s.active &&
          (s.citizenId === currentCitizen.id || s.id === `gsup-${currentCitizen.id}`)
      ) ?? null
    );
  }, [isAdminSession, currentCitizen, gangSupervisors]);

  const assignedGangsForSupervisor = useMemo(() => {
    if (!mySupervisorRecord) return [];
    return gangs.filter((g) => mySupervisorRecord.assignedGangIds.includes(g.id));
  }, [gangs, mySupervisorRecord]);

  const [portalMode, setPortalMode] = useState<'member' | 'supervisor'>(() =>
    !isAdminSession && initialSupervisorPortal && Boolean(mySupervisorRecord)
      ? 'supervisor'
      : 'member'
  );
  const [accessMode, setAccessMode] = useState<'admin' | 'member' | 'supervisor'>(() =>
    isAdminSession ? 'admin' : 'member'
  );

  // Broadcast form state (Supervisor Portal)
  const [bcTitle, setBcTitle] = useState('');
  const [bcContent, setBcContent] = useState('');
  const [bcPriority, setBcPriority] = useState<GangAnnouncementPriority>('normal');
  const [bcTargetMode, setBcTargetMode] = useState<'all_assigned' | 'selected'>('all_assigned');
  const [bcSelectedGangIds, setBcSelectedGangIds] = useState<string[]>([]);
  const [bcSending, setBcSending] = useState(false);
  const [bcFeedback, setBcFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [supSectionTab, setSupSectionTab] = useState<'gangs' | 'broadcast' | 'history'>('gangs');

  const [authedGangId, setAuthedGangId] = useState<string | null>(() =>
    isAdminSession ? gangs[0]?.id ?? null : null
  );
  const [authNationalId, setAuthNationalId] = useState<string>(
    currentCitizen?.nationalId ?? ''
  );
  const [authSecretCode, setAuthSecretCode] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<GangTab>('chat');

  // Chat state
  const [chatText, setChatText] = useState('');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Announcements state
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annUrgent, setAnnUrgent] = useState(false);

  // DarkWeb state
  const [dwFilter, setDwFilter] = useState<'all' | DarkWebCategory>('all');
  const [dwCategory, setDwCategory] = useState<DarkWebCategory>('رسالة');
  const [dwIdentity, setDwIdentity] = useState<DarkWebIdentityMode>('gang');
  const [dwContent, setDwContent] = useState('');
  const [expandedCommentsPostId, setExpandedCommentsPostId] = useState<string | null>(null);
  const [dwCommentInputs, setDwCommentInputs] = useState<Record<string, string>>({});
  const [dwCommentIdentities, setDwCommentIdentities] = useState<Record<string, DarkWebIdentityMode>>({});

  // Management tab state
  const [mgmtSub, setMgmtSub] = useState<'members' | 'ranks'>('members');
  const [addMemNatId, setAddMemNatId] = useState('');
  const [addMemRankId, setAddMemRankId] = useState('');
  const [addMemErr, setAddMemErr] = useState<string | null>(null);
  const [confirmKickId, setConfirmKickId] = useState<string | null>(null);
  const [rankFormOpen, setRankFormOpen] = useState(false);
  const [editingRank, setEditingRank] = useState<GangRank | null>(null);
  const [rankNameInput, setRankNameInput] = useState('');
  const [rankOrderInput, setRankOrderInput] = useState(1);
  const [rankPermsInput, setRankPermsInput] = useState<GangRankPermissions>({
    manageMembersAndRanks: false,
    publishAnnouncements: false,
    sendEmergencyAlerts: false,
    postDarkWeb: false,
    viewFinance: false,
  });

  const actorUserId = isAdminSession
    ? adminAccountId ?? 'acc-admin'
    : currentCitizen?.id ?? '';

  const activeGang = useMemo(
    () => (authedGangId ? gangs.find((g) => g.id === authedGangId) ?? null : null),
    [gangs, authedGangId]
  );

  const isSupervisorSession = !isAdminSession && accessMode === 'supervisor' && Boolean(mySupervisorRecord);

  const currentMember = useMemo(() => {
    if (isAdminSession || isSupervisorSession || !activeGang || !currentCitizen) return null;
    return (
      gangMembers.find(
        (m) => m.gangId === activeGang.id && m.citizenId === currentCitizen.id
      ) ?? null
    );
  }, [isAdminSession, isSupervisorSession, activeGang, currentCitizen, gangMembers]);

  const activeGangRanks = useMemo(
    () =>
      activeGang
        ? gangRanks.filter((r) => r.gangId === activeGang.id).sort((a, b) => a.order - b.order)
        : [],
    [gangRanks, activeGang]
  );

  const currentRank = useMemo(
    () =>
      currentMember
        ? activeGangRanks.find((r) => r.id === currentMember.rankId) ?? null
        : null,
    [currentMember, activeGangRanks]
  );

  const perms: GangRankPermissions = useMemo(() => {
    if (isAdminSession) {
      return {
        manageMembersAndRanks: true,
        publishAnnouncements: true,
        sendEmergencyAlerts: true,
        postDarkWeb: true,
        viewFinance: true,
      };
    }
    if (isSupervisorSession) {
      return {
        manageMembersAndRanks: true,
        publishAnnouncements: true,
        sendEmergencyAlerts: true,
        postDarkWeb: false,
        viewFinance: true,
      };
    }
    return (
      currentRank?.permissions ?? {
        manageMembersAndRanks: false,
        publishAnnouncements: false,
        sendEmergencyAlerts: false,
        postDarkWeb: false,
        viewFinance: false,
      }
    );
  }, [isAdminSession, isSupervisorSession, currentRank]);

  // Keep selected broadcast gangs valid when assigned gangs change
  useEffect(() => {
    const validSet = new Set(assignedGangsForSupervisor.map((g) => g.id));
    setBcSelectedGangIds((prev) => prev.filter((id) => validSet.has(id)));
  }, [assignedGangsForSupervisor]);

  // Live kick / gang deletion / supervisor revocation enforcement
  useEffect(() => {
    if (!isAdminSession && !mySupervisorRecord && portalMode === 'supervisor') {
      setPortalMode('member');
    }
    if (!authedGangId) return;
    if (!activeGang) {
      setAuthedGangId(isAdminSession ? gangs[0]?.id ?? null : null);
      return;
    }
    if (!isAdminSession && accessMode === 'supervisor') {
      if (!mySupervisorRecord || !mySupervisorRecord.assignedGangIds.includes(activeGang.id)) {
        setAuthedGangId(null);
        setAccessMode('member');
        setPortalMode(mySupervisorRecord ? 'supervisor' : 'member');
        setAuthError(
          mySupervisorRecord
            ? 'تمت إزالة هذه العصابة من نطاق إشرافك بواسطة المسؤول العام.'
            : 'تم إيقاف أو سحب صلاحية مسؤول العصابات.'
        );
      }
      return;
    }
    if (!isAdminSession && !currentMember) {
      setAuthedGangId(null);
      setAuthError('تم إنهاء جلستك: لم تعد عضواً في هذه العصابة.');
    }
  }, [
    authedGangId,
    activeGang,
    isAdminSession,
    accessMode,
    mySupervisorRecord,
    portalMode,
    currentMember,
    gangs,
  ]);

  useEffect(() => {
    if (activeGangRanks.length > 0 && !activeGangRanks.some((r) => r.id === addMemRankId)) {
      setAddMemRankId(activeGangRanks[activeGangRanks.length - 1].id);
    }
  }, [activeGangRanks, addMemRankId]);

  useEffect(() => {
    if (activeTab === 'chat') {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [gangMessages.length, activeTab, authedGangId]);

  const handleGangLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const nat = (currentCitizen?.nationalId || authNationalId).trim();
    const code = authSecretCode.trim();
    if (!/^\d{6}$/.test(nat)) {
      setAuthError('يرجى إدخال رقم وطني مكون من 6 أرقام.');
      return;
    }
    if (!code) {
      setAuthError('يرجى إدخال الرمز السري للعصابة.');
      return;
    }
    const matchedGang = gangs.find((g) => g.secretCode === code);
    if (!matchedGang) {
      setAuthError('الرمز السري غير صحيح أو لا يطابق أي عصابة.');
      return;
    }
    const citizen = currentCitizen ?? citizens.find((c) => c.nationalId === nat);
    if (!citizen) {
      setAuthError('لم يتم العثور على ملف المواطن.');
      return;
    }
    const membership = gangMembers.find(
      (m) => m.gangId === matchedGang.id && m.citizenId === citizen.id
    );
    if (!membership) {
      setAuthError('حسابك غير مسجل كعضو في هذه العصابة. تواصل مع القائد أو المسؤول.');
      return;
    }
    setAccessMode('member');
    setAuthedGangId(matchedGang.id);
    setAuthSecretCode('');
    setActiveTab('chat');
  };

  // Filtered data for active gang
  const activeMessages = useMemo(
    () => (activeGang ? gangMessages.filter((m) => m.gangId === activeGang.id) : []),
    [gangMessages, activeGang]
  );

  const activeAnnouncements = useMemo(
    () => (activeGang ? gangAnnouncements.filter((a) => a.gangId === activeGang.id) : []),
    [gangAnnouncements, activeGang]
  );

  const activeGangMembersList = useMemo(
    () => (activeGang ? gangMembers.filter((m) => m.gangId === activeGang.id) : []),
    [gangMembers, activeGang]
  );

  const linkedEntityAccount = useMemo(
    () =>
      activeGang
        ? entityAccounts.find(
            (a) => a.type === 'gang' && a.linkedGangId === activeGang.id
          ) ?? null
        : null,
    [entityAccounts, activeGang]
  );

  const linkedAccountTransactions = useMemo(
    () =>
      linkedEntityAccount
        ? entityTransactions.filter((t) => t.accountId === linkedEntityAccount.id).slice(0, 40)
        : [],
    [entityTransactions, linkedEntityAccount]
  );

  const filteredDarkWebPosts = useMemo(
    () =>
      dwFilter === 'all'
        ? darkWebPosts
        : darkWebPosts.filter((p) => p.category === dwFilter),
    [darkWebPosts, dwFilter]
  );

  const availableTabs: { id: GangTab; label: string; icon: React.ReactNode; badge?: number }[] =
    useMemo(() => {
      const list: { id: GangTab; label: string; icon: React.ReactNode; badge?: number }[] = [
        {
          id: 'chat',
          label: 'الشات المشفر',
          icon: <MessageSquare className="w-4 h-4" />,
          badge: activeMessages.length,
        },
        {
          id: 'announcements',
          label: 'التعميمات',
          icon: <Megaphone className="w-4 h-4" />,
          badge: activeAnnouncements.length,
        },
        {
          id: 'map',
          label: 'خريطة النفوذ',
          icon: <MapIcon className="w-4 h-4" />,
          badge: turfZones.length,
        },
        {
          id: 'darkweb',
          label: 'الدارك ويب',
          icon: <Globe className="w-4 h-4" />,
          badge: darkWebPosts.length,
        },
      ];
      if (perms.viewFinance) {
        list.push({
          id: 'finance',
          label: 'حساب العصابة',
          icon: <Landmark className="w-4 h-4" />,
        });
      }
      if (perms.manageMembersAndRanks) {
        list.push({
          id: 'manage',
          label: 'إدارة العصابة والرتب',
          icon: <Users className="w-4 h-4" />,
          badge: activeGangMembersList.length,
        });
      }
      return list;
    }, [
      perms,
      activeMessages.length,
      activeAnnouncements.length,
      turfZones.length,
      darkWebPosts.length,
      activeGangMembersList.length,
    ]);

  useEffect(() => {
    if (!availableTabs.some((t) => t.id === activeTab)) {
      setActiveTab('chat');
    }
  }, [availableTabs, activeTab]);

  const myBroadcastHistory = useMemo(() => {
    if (!currentCitizen) return [];
    return [...gangBroadcastLogs]
      .filter((l) => l.supervisorCitizenId === currentCitizen.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [gangBroadcastLogs, currentCitizen]);

  const visibleMapGangs = useMemo(
    () => (isSupervisorSession ? assignedGangsForSupervisor : gangs),
    [isSupervisorSession, assignedGangsForSupervisor, gangs]
  );

  const visibleMapZones = useMemo(() => {
    if (!isSupervisorSession || !mySupervisorRecord) return turfZones;
    return turfZones.filter((z) => mySupervisorRecord.assignedGangIds.includes(z.gangId));
  }, [isSupervisorSession, mySupervisorRecord, turfZones]);

  const handleSupervisorEnterGang = (gangId: string) => {
    if (!mySupervisorRecord || !mySupervisorRecord.assignedGangIds.includes(gangId)) {
      return;
    }
    setAuthError(null);
    setAccessMode('supervisor');
    setAuthedGangId(gangId);
    setActiveTab('chat');
  };

  const handleSendMassBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setBcFeedback(null);
    if (!mySupervisorRecord) return;
    if (!bcContent.trim()) {
      setBcFeedback({ type: 'error', text: 'يرجى كتابة نص التعميم الجماعي أولاً.' });
      return;
    }
    const targetIds =
      bcTargetMode === 'all_assigned'
        ? assignedGangsForSupervisor.map((g) => g.id)
        : bcSelectedGangIds.filter((id) =>
            assignedGangsForSupervisor.some((g) => g.id === id)
          );
    if (targetIds.length === 0) {
      setBcFeedback({
        type: 'error',
        text: 'يرجى اختيار عصابة واحدة على الأقل من العصابات التابعة لك.',
      });
      return;
    }
    setBcSending(true);
    try {
      await onSendGangBroadcast({
        supervisor: mySupervisorRecord,
        targetGangIds: targetIds,
        targetMode: bcTargetMode,
        title: bcTitle.trim(),
        content: bcContent.trim(),
        priority: bcPriority,
      });
      setBcTitle('');
      setBcContent('');
      setBcPriority('normal');
      setBcFeedback({
        type: 'success',
        text: `تم إرسال التعميم الجماعي بنجاح إلى ${targetIds.length} عصابة.`,
      });
    } finally {
      setBcSending(false);
    }
  };

  // 1) Auth Gate OR Gang Supervisor Portal (when no specific gang is opened)
  if (!activeGang) {
    const showSupervisorPortal =
      !isAdminSession && portalMode === 'supervisor' && Boolean(mySupervisorRecord);

    if (showSupervisorPortal && mySupervisorRecord) {
      return (
        <div
          className="flex-1 flex flex-col text-emerald-50 min-h-0 overflow-hidden"
          style={CYBER_MATRIX_BG}
          dir="rtl"
        >
          {/* Supervisor Top Bar */}
          <div className="px-4 sm:px-6 py-3 bg-[#050D08]/95 border-b border-amber-500/40 flex items-center justify-between gap-3 shrink-0 backdrop-blur-md">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#08150E] border border-emerald-500/35 text-xs font-bold text-emerald-300 hover:bg-emerald-500/15 hover:text-emerald-100 shrink-0 transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
                <span className="hidden sm:inline">العودة للهاتف</span>
              </button>
              <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-400/50 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(245,158,11,0.25)]">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm sm:text-base font-black text-emerald-50 truncate">
                    قسم مسؤول العصابات
                  </p>
                  <span className="hidden md:inline font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300">
                    [OVERSEER_TERMINAL]
                  </span>
                </div>
                <p className="text-[11px] font-mono text-amber-300/95 truncate">
                  {mySupervisorRecord.citizenName} (#{mySupervisorRecord.nationalId}) //{' '}
                  {assignedGangsForSupervisor.length} عصابة تابعة
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPortalMode('member')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#091810] hover:bg-emerald-500/20 border border-emerald-500/45 text-[11px] font-bold text-emerald-300 shrink-0 transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">دخول بالرمز السري</span>
            </button>
          </div>

          {/* Sub Navigation */}
          <div className="px-3 sm:px-6 py-2.5 bg-[#040B07]/95 border-b border-emerald-500/25 flex items-center gap-2 overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => setSupSectionTab('gangs')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                supSectionTab === 'gangs'
                  ? 'bg-amber-600/90 border-amber-400 text-white shadow-[0_0_12px_rgba(245,158,11,0.3)]'
                  : 'bg-[#08150E] border-emerald-500/25 text-emerald-300/75 hover:text-emerald-100'
              }`}
            >
              <Skull className="w-4 h-4" />
              <span>العصابات التابعة لي ({assignedGangsForSupervisor.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSupSectionTab('broadcast')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                supSectionTab === 'broadcast'
                  ? 'bg-amber-600/90 border-amber-400 text-white shadow-[0_0_12px_rgba(245,158,11,0.3)]'
                  : 'bg-[#08150E] border-emerald-500/25 text-emerald-300/75 hover:text-emerald-100'
              }`}
            >
              <Megaphone className="w-4 h-4" />
              <span>تعميم جماعي</span>
            </button>
            <button
              type="button"
              onClick={() => setSupSectionTab('history')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                supSectionTab === 'history'
                  ? 'bg-amber-600/90 border-amber-400 text-white shadow-[0_0_12px_rgba(245,158,11,0.3)]'
                  : 'bg-[#08150E] border-emerald-500/25 text-emerald-300/75 hover:text-emerald-100'
              }`}
            >
              <Bell className="w-4 h-4" />
              <span>سجل التعميمات الجماعية ({myBroadcastHistory.length})</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="max-w-5xl mx-auto space-y-5">
              {authError && (
                <div className="p-3.5 rounded-lg bg-rose-950/60 border border-rose-500/45 text-xs text-rose-200 font-semibold">
                  {authError}
                </div>
              )}

              {/* 1. Assigned Gangs Grid */}
              {supSectionTab === 'gangs' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-black text-emerald-50">
                        العصابات المصرح لك بالإشراف عليها
                      </h2>
                      <p className="text-xs text-emerald-300/70 mt-0.5">
                        يظهر هنا فقط العصابات المحددة لك من المسؤول العام ولا يمكنك الوصول لغيرها.
                      </p>
                    </div>
                    {assignedGangsForSupervisor.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSupSectionTab('broadcast')}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 border border-amber-400 text-xs font-extrabold text-white shrink-0"
                      >
                        <Megaphone className="w-4 h-4" />
                        <span>إرسال تعميم جماعي</span>
                      </button>
                    )}
                  </div>

                  {assignedGangsForSupervisor.length === 0 ? (
                    <div className="p-10 rounded-xl bg-[#06110B] border border-emerald-500/25 text-center space-y-2">
                      <ShieldCheck className="w-10 h-10 text-amber-400/70 mx-auto" />
                      <p className="text-sm font-bold text-emerald-100">
                        لا توجد عصابات مضافة في قائمتك حالياً
                      </p>
                      <p className="text-xs text-emerald-300/65">
                        اطلب من المسؤول العام ربط العصابات المخصصة لك عبر لوحة التحكم.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {assignedGangsForSupervisor.map((gang) => {
                        const membersCount = gangMembers.filter((m) => m.gangId === gang.id).length;
                        const annCount = gangAnnouncements.filter((a) => a.gangId === gang.id).length;
                        const zoneCount = turfZones.filter((z) => z.gangId === gang.id).length;
                        return (
                          <div
                            key={gang.id}
                            className="p-4 rounded-xl bg-[#06110B] border flex flex-col justify-between gap-4 shadow-[0_0_24px_rgba(16,185,129,0.08)]"
                            style={{ borderColor: `${gang.color}70` }}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className="w-12 h-12 rounded-xl border bg-black flex items-center justify-center overflow-hidden shrink-0"
                                style={{ borderColor: gang.color }}
                              >
                                {gang.logoUrl ? (
                                  <img
                                    src={gang.logoUrl}
                                    alt={gang.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Skull className="w-6 h-6" style={{ color: gang.color }} />
                                )}
                              </div>
                              <div className="min-w-0">
                                <h3 className="text-sm font-black text-emerald-50 truncate">
                                  {gang.name}
                                </h3>
                                <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-300/75 mt-0.5">
                                  <span>{membersCount} عضو</span>
                                  <span>•</span>
                                  <span>{annCount} تعميم</span>
                                  <span>•</span>
                                  <span>{zoneCount} منطقة</span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleSupervisorEnterGang(gang.id)}
                              style={{ backgroundColor: gang.color }}
                              className="w-full min-h-[40px] rounded-lg text-xs font-extrabold text-white flex items-center justify-center gap-2 shadow hover:opacity-90 transition-opacity"
                            >
                              <ShieldCheck className="w-4 h-4" />
                              <span>دخول العصابة للإشراف</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 2. Mass Broadcast Composer */}
              {supSectionTab === 'broadcast' && (
                <form
                  onSubmit={handleSendMassBroadcast}
                  className="p-5 rounded-xl bg-[#06110B] border border-amber-500/40 space-y-4 max-w-3xl mx-auto shadow-[0_0_30px_rgba(245,158,11,0.08)]"
                >
                  <div className="flex items-center gap-2.5 pb-3 border-b border-emerald-500/20">
                    <Megaphone className="w-5 h-5 text-amber-400" />
                    <div>
                      <h2 className="text-sm sm:text-base font-black text-emerald-50">
                        إرسال تعميم جماعي للعصابات
                      </h2>
                      <p className="text-[11px] text-emerald-300/70">
                        يظهر التعميم مباشرة في تبويب "التعميمات" داخل كل عصابة محددة بتوقيع مسؤول العصابات.
                      </p>
                    </div>
                  </div>

                  {/* Scope Selector */}
                  <div className="space-y-2.5">
                    <label className="block text-xs font-bold text-emerald-200">
                      نطاق الإرسال
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setBcTargetMode('all_assigned')}
                        className={`p-3 rounded-lg border text-right text-xs font-bold transition-colors ${
                          bcTargetMode === 'all_assigned'
                            ? 'bg-amber-600/20 border-amber-400 text-white'
                            : 'bg-[#08160E] border-emerald-500/25 text-emerald-300/75'
                        }`}
                      >
                        جميع العصابات التابعة لي ({assignedGangsForSupervisor.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setBcTargetMode('selected')}
                        className={`p-3 rounded-lg border text-right text-xs font-bold transition-colors ${
                          bcTargetMode === 'selected'
                            ? 'bg-amber-600/20 border-amber-400 text-white'
                            : 'bg-[#08160E] border-emerald-500/25 text-emerald-300/75'
                        }`}
                      >
                        تحديد عصابات معينة من قائمتي
                      </button>
                    </div>

                    {bcTargetMode === 'selected' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 max-h-48 overflow-y-auto">
                        {assignedGangsForSupervisor.map((gang) => {
                          const checked = bcSelectedGangIds.includes(gang.id);
                          return (
                            <button
                              key={gang.id}
                              type="button"
                              onClick={() =>
                                setBcSelectedGangIds((prev) =>
                                  prev.includes(gang.id)
                                    ? prev.filter((id) => id !== gang.id)
                                    : [...prev, gang.id]
                                )
                              }
                              className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 text-xs font-bold ${
                                checked
                                  ? 'bg-amber-500/15 border-amber-400 text-white'
                                  : 'bg-[#08160E] border-emerald-500/25 text-emerald-300/75'
                              }`}
                            >
                              <span className="flex items-center gap-2 truncate">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: gang.color }}
                                />
                                <span className="truncate">{gang.name}</span>
                              </span>
                              <span className="text-[11px] font-mono font-bold">
                                {checked ? '[✓]' : '[ ]'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Priority + Optional Title */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-emerald-200 mb-1.5">
                        عنوان التعميم (اختياري)
                      </label>
                      <input
                        type="text"
                        maxLength={160}
                        value={bcTitle}
                        onChange={(e) => setBcTitle(e.target.value)}
                        placeholder="مثال: تنبيه تنظيمي عام..."
                        className="w-full min-h-[42px] px-3.5 rounded-lg bg-[#030A06] border border-emerald-500/35 text-xs text-emerald-50 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-emerald-200 mb-1.5">
                        مستوى الأهمية
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['normal', 'important', 'urgent'] as GangAnnouncementPriority[]).map(
                          (pr) => (
                            <button
                              key={pr}
                              type="button"
                              onClick={() => setBcPriority(pr)}
                              className={`min-h-[42px] rounded-lg border text-xs font-extrabold transition-colors ${
                                bcPriority === pr
                                  ? PRIORITY_META[pr].buttonClass
                                  : 'bg-[#08160E] border-emerald-500/25 text-emerald-300/75 hover:text-white'
                              }`}
                            >
                              {PRIORITY_META[pr].label}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Message Body */}
                  <div>
                    <label className="block text-xs font-bold text-emerald-200 mb-1.5">
                      نص التعميم الجماعي
                    </label>
                    <textarea
                      rows={5}
                      required
                      maxLength={1200}
                      value={bcContent}
                      onChange={(e) => setBcContent(e.target.value)}
                      placeholder="اكتب التوجيه أو التعميم المراد بثه إلى العصابات المحددة..."
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#030A06] border border-emerald-500/35 text-xs sm:text-sm text-emerald-50 resize-none focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  {bcFeedback && (
                    <div
                      className={`p-3 rounded-lg border text-xs font-semibold ${
                        bcFeedback.type === 'success'
                          ? 'bg-emerald-950/60 border-emerald-500/45 text-emerald-300'
                          : 'bg-rose-950/60 border-rose-500/45 text-rose-300'
                      }`}
                    >
                      {bcFeedback.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={bcSending || assignedGangsForSupervisor.length === 0}
                    className="w-full min-h-[44px] rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-45 text-xs sm:text-sm font-extrabold text-white flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>{bcSending ? 'جارٍ الإرسال...' : 'بث التعميم الجماعي الآن'}</span>
                  </button>
                </form>
              )}

              {/* 3. Broadcast History */}
              {supSectionTab === 'history' && (
                <div className="space-y-3 max-w-4xl mx-auto">
                  {myBroadcastHistory.length === 0 ? (
                    <div className="p-10 rounded-xl bg-[#06110B] border border-emerald-500/25 text-center space-y-2">
                      <Bell className="w-10 h-10 text-emerald-500/35 mx-auto" />
                      <p className="text-xs text-emerald-300/70">
                        لم ترسل أي تعميمات جماعية بعد.
                      </p>
                    </div>
                  ) : (
                    myBroadcastHistory.map((log) => {
                      const pr = PRIORITY_META[log.priority] ?? PRIORITY_META.normal;
                      return (
                        <div
                          key={log.id}
                          className="p-4 rounded-xl bg-[#06110B] border border-emerald-500/30 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded border text-[10px] font-extrabold ${pr.badgeClass}`}
                              >
                                {pr.label}
                              </span>
                              <h4 className="text-sm font-extrabold text-emerald-50">
                                {log.title || 'تعميم مسؤول العصابات'}
                              </h4>
                            </div>
                            <span className="text-[11px] font-mono text-emerald-400/70">
                              {formatDateTime(log.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed whitespace-pre-wrap">
                            {log.content}
                          </p>
                          <div className="flex items-center gap-1.5 flex-wrap pt-1">
                            <span className="text-[11px] text-emerald-300/70">الجهات المستهدفة:</span>
                            {log.targetGangNames.map((gName, idx) => (
                              <span
                                key={`${log.id}-tg-${idx}`}
                                className="px-2 py-0.5 rounded bg-[#091810] border border-emerald-500/30 text-[11px] text-amber-300 font-bold"
                              >
                                {gName}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        className="flex-1 flex flex-col text-emerald-50 min-h-0"
        style={CYBER_MATRIX_BG}
        dir="rtl"
      >
        <div className="px-4 sm:px-6 py-3.5 bg-[#050D08]/95 border-b border-emerald-500/35 flex items-center justify-between shrink-0 backdrop-blur-md">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#08150E] border border-emerald-500/35 text-xs font-bold text-emerald-300 hover:bg-emerald-500/15 hover:text-emerald-100 transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للهاتف</span>
          </button>
          <span className="text-xs sm:text-sm font-mono font-extrabold text-emerald-400 tracking-wider">
            [SYS://DARKNET_TERMINAL]
          </span>
          <Terminal className="w-5 h-5 text-emerald-400" />
        </div>

        <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center gap-4">
          {!isAdminSession && mySupervisorRecord && (
            <button
              type="button"
              onClick={() => setPortalMode('supervisor')}
              className="w-full max-w-md px-4 py-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 flex items-center justify-between gap-2 text-xs font-extrabold text-amber-200 transition-colors"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>الدخول إلى قسم مسؤول العصابات ({assignedGangsForSupervisor.length})</span>
              </span>
              <ArrowRight className="w-4 h-4 rotate-180" />
            </button>
          )}

          {isAdminSession && gangs.length === 0 ? (
            <div className="w-full max-w-md p-6 rounded-xl bg-[#06110B] border border-emerald-500/35 text-center space-y-3 shadow-[0_0_32px_rgba(16,185,129,0.12)]">
              <Skull className="w-12 h-12 text-emerald-400 mx-auto" />
              <p className="text-base font-bold text-emerald-50">لا توجد عصابات منشأة بعد</p>
              <p className="text-xs text-emerald-300/70">
                انتقل إلى لوحة الأدمن &gt; إدارة العصابات والخريطة لإنشاء أول عصابة.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleGangLogin}
              className="w-full max-w-md rounded-2xl bg-[#06110B]/95 border border-emerald-500/45 p-6 sm:p-8 space-y-5 shadow-[0_0_40px_rgba(16,185,129,0.14)]"
            >
              <div className="flex items-center justify-between text-[10px] font-mono text-emerald-400/80 border-b border-emerald-500/25 pb-2.5">
                <span>[DARKNET_AUTH_NODE]</span>
                <span>ENC: AES-256 // OK</span>
              </div>

              <div className="text-center space-y-2.5">
                <div className="w-16 h-16 rounded-xl bg-emerald-950/70 border border-emerald-400/50 flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(16,185,129,0.25)]">
                  <Terminal className="w-8 h-8 text-emerald-400" />
                </div>
                <h2 className="text-lg font-black text-emerald-50">تابلت العصابات المشفر</h2>
                <p className="text-xs text-emerald-200/70 leading-relaxed">
                  أدخل رقمك الوطني والرمز السري الخاص بعصابتك للوصول إلى الشبكة السرية في وضع التابلت.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-emerald-300 mb-1.5">
                  &gt; الرقم الوطني
                </label>
                <input
                  type="text"
                  maxLength={6}
                  dir="ltr"
                  disabled={Boolean(currentCitizen)}
                  value={currentCitizen?.nationalId ?? authNationalId}
                  onChange={(e) => setAuthNationalId(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#030A06] border border-emerald-500/40 text-sm font-mono text-emerald-200 text-right disabled:opacity-75 focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-emerald-300 mb-1.5">
                  &gt; الرمز السري للعصابة (SECRET_KEY)
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-emerald-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    dir="ltr"
                    value={authSecretCode}
                    onChange={(e) => setAuthSecretCode(e.target.value)}
                    placeholder="GN-XX-0000"
                    className="w-full min-h-[44px] pr-10 pl-3.5 rounded-lg bg-[#030A06] border border-emerald-500/40 text-sm font-mono text-amber-300 text-right focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              {authError && (
                <p className="text-xs text-rose-300 bg-rose-950/60 border border-rose-500/45 rounded-lg px-3.5 py-2.5 font-semibold">
                  [ERR] {authError}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-lg bg-emerald-600 hover:bg-emerald-500 border border-emerald-400 text-sm font-extrabold text-white shadow-[0_0_24px_rgba(16,185,129,0.3)] transition-all"
              >
                فك التشفير والدخول للتابلت
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const rankLabel = isAdminSession
    ? 'مشرف النظام'
    : isSupervisorSession
      ? 'مسؤول العصابات'
      : currentRank?.name ?? 'عضو';
  const gangTurfCount = turfZones.filter((z) => z.gangId === activeGang.id).length;

  return (
    <div
      className="flex-1 flex flex-col text-emerald-50 min-h-0 overflow-hidden"
      style={CYBER_MATRIX_BG}
      dir="rtl"
    >
      {/* Cyber Terminal Top Bar */}
      <div
        className="px-4 sm:px-6 py-3 bg-[#050D08]/95 border-b flex items-center justify-between gap-3 shrink-0 backdrop-blur-md"
        style={{ borderBottomColor: `${activeGang.color}70` }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={
              isSupervisorSession
                ? () => {
                    setAuthedGangId(null);
                    setAccessMode('member');
                    setPortalMode('supervisor');
                  }
                : onBack
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#08150E] border border-emerald-500/35 text-xs font-bold text-emerald-300 hover:bg-emerald-500/15 hover:text-white shrink-0 transition-colors"
            title={isSupervisorSession ? 'العودة لقسم مسؤول العصابات' : 'العودة للهاتف'}
          >
            <ArrowRight className="w-4 h-4" />
            <span className="hidden sm:inline">
              {isSupervisorSession ? 'بوابة الإشراف' : 'العودة للهاتف'}
            </span>
          </button>

          <div
            className="w-10 h-10 rounded-lg border bg-black flex items-center justify-center overflow-hidden shrink-0"
            style={{ borderColor: activeGang.color }}
          >
            {activeGang.logoUrl ? (
              <img src={activeGang.logoUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <Skull className="w-5 h-5" style={{ color: activeGang.color }} />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="hidden sm:inline font-mono text-[10px] text-emerald-400 shrink-0">
                &gt; NODE:
              </span>
              {isAdminSession && gangs.length > 1 ? (
                <select
                  value={activeGang.id}
                  onChange={(e) => setAuthedGangId(e.target.value)}
                  className="bg-transparent text-sm sm:text-base font-black text-emerald-50 focus:outline-none truncate max-w-[220px]"
                >
                  {gangs.map((g) => (
                    <option key={g.id} value={g.id} className="bg-[#06110B] text-emerald-50">
                      {g.name}
                    </option>
                  ))}
                </select>
              ) : isSupervisorSession && assignedGangsForSupervisor.length > 1 ? (
                <select
                  value={activeGang.id}
                  onChange={(e) => setAuthedGangId(e.target.value)}
                  className="bg-transparent text-sm sm:text-base font-black text-emerald-50 focus:outline-none truncate max-w-[220px]"
                >
                  {assignedGangsForSupervisor.map((g) => (
                    <option key={g.id} value={g.id} className="bg-[#06110B] text-emerald-50">
                      {g.name}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-sm sm:text-base font-black text-emerald-50 truncate">
                  {activeGang.name}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <span
                className="font-bold truncate"
                style={{ color: isSupervisorSession ? '#fbbf24' : activeGang.color }}
              >
                {rankLabel}
              </span>
              {currentCitizen && (
                <span className="text-emerald-300/70 hidden sm:inline font-mono">
                  // {getCitizenFullName(currentCitizen)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isSupervisorSession ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/15 border border-amber-400/45 text-[10px] font-mono font-bold text-amber-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>وضع الإشراف</span>
            </span>
          ) : (
            <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/35 text-[10px] font-mono font-bold text-emerald-300">
              [SYS://GANG_NET // ENCRYPTED]
            </span>
          )}
          {!isAdminSession && (
            <button
              type="button"
              onClick={() => {
                setAuthedGangId(null);
                setAccessMode('member');
                if (isSupervisorSession) {
                  setPortalMode('supervisor');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#08150E] border border-emerald-500/30 text-xs font-bold text-emerald-300 hover:border-rose-500/50 hover:text-rose-300 transition-colors"
              title={isSupervisorSession ? 'الخروج من العصابة' : 'قفل التابلت'}
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">
                {isSupervisorSession ? 'خروج من العصابة' : 'قفل التابلت'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Compact Navigation Bar */}
      <div className="flex md:hidden px-2.5 py-2 bg-[#040B07]/95 border-b border-emerald-500/25 items-center gap-1.5 overflow-x-auto shrink-0">
        {availableTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={
                isActive
                  ? {
                      backgroundColor: `${activeGang.color}28`,
                      borderColor: activeGang.color,
                    }
                  : undefined
              }
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'text-white shadow'
                  : 'border-emerald-500/25 text-emerald-300/75 hover:text-emerald-100 bg-[#07130C]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tablet Split Workspace: Persistent Cyber Sidebar + Spacious Terminal Content */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Desktop / Tablet Sidebar */}
        <aside className="hidden md:flex md:w-64 lg:w-72 shrink-0 flex-col justify-between bg-[#050D08]/95 border-l border-emerald-500/30 p-3.5 overflow-y-auto">
          <div className="space-y-1.5">
            <p className="px-2.5 pb-1 text-[10px] font-mono font-extrabold text-emerald-400/75 uppercase tracking-wider">
              &gt; DIR // أقسام التابلت
            </p>
            {availableTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={
                    isActive
                      ? {
                          backgroundColor: `${activeGang.color}24`,
                          borderColor: activeGang.color,
                        }
                      : undefined
                  }
                  className={`w-full px-3.5 py-3 rounded-lg border text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                    isActive
                      ? 'text-white shadow-[0_0_16px_rgba(16,185,129,0.12)]'
                      : 'bg-transparent border-transparent text-emerald-200/70 hover:bg-[#091810] hover:border-emerald-500/30 hover:text-emerald-50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      style={isActive ? { color: activeGang.color } : undefined}
                      className="shrink-0"
                    >
                      {tab.icon}
                    </span>
                    <span className="truncate">{tab.label}</span>
                  </span>
                  {typeof tab.badge === 'number' && tab.badge > 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#030905] border border-emerald-500/30 text-[10px] font-mono text-emerald-300 shrink-0">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3.5 border-t border-emerald-500/25 space-y-2.5">
            <div className="p-3 rounded-lg bg-[#06110B] border border-emerald-500/30 space-y-2 text-[11px]">
              <p className="font-mono text-[10px] text-emerald-400/75 border-b border-emerald-500/20 pb-1">
                [TELEMETRY // LOCAL_NODE]
              </p>
              <div className="flex items-center justify-between text-emerald-200/75">
                <span>الأعضاء المسجلون</span>
                <span className="font-mono font-extrabold text-emerald-100">
                  {activeGangMembersList.length}
                </span>
              </div>
              <div className="flex items-center justify-between text-emerald-200/75">
                <span>مناطق نفوذ العصابة</span>
                <span className="font-mono font-extrabold text-emerald-100">
                  {gangTurfCount}
                </span>
              </div>
              {linkedEntityAccount && perms.viewFinance && (
                <div className="flex items-center justify-between text-emerald-200/75 pt-1 border-t border-emerald-500/20">
                  <span>رصيد الخزينة</span>
                  <span className="font-mono font-extrabold text-emerald-400">
                    {formatCurrency(linkedEntityAccount.balance)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Main Workspace Area */}
        <main className="flex-1 min-w-0 min-h-0 overflow-y-auto p-3.5 sm:p-5 lg:p-6">
          {/* 1. GANG CHAT */}
          {activeTab === 'chat' && (
            <div className="h-full min-h-[420px] max-w-4xl mx-auto flex flex-col justify-between gap-3 rounded-xl bg-[#06110B]/95 border border-emerald-500/35 p-3.5 sm:p-5 shadow-[0_0_28px_rgba(16,185,129,0.07)]">
              <div className="flex items-center justify-between text-[10px] font-mono text-emerald-400/80 pb-2 border-b border-emerald-500/20 shrink-0">
                <span>[CHANNEL://GANG_COMMS_ENCRYPTED]</span>
                <span>MSGS: {activeMessages.length}</span>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                {activeMessages.length === 0 ? (
                  <div className="py-20 text-center space-y-2.5">
                    <MessageSquare className="w-10 h-10 text-emerald-500/30 mx-auto" />
                    <p className="text-sm text-emerald-300/70 font-semibold">
                      لا توجد رسائل مشفرة بعد. ابدأ المحادثة مع أعضاء العصابة!
                    </p>
                  </div>
                ) : (
                  activeMessages.map((msg) => {
                    const isMine = msg.senderCitizenId === actorUserId;
                    return (
                      <div
                        key={msg.id}
                        className={`flex items-start gap-2.5 ${isMine ? 'flex-row-reverse' : ''}`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-[#0A1C12] border border-emerald-500/35 flex items-center justify-center overflow-hidden shrink-0 text-xs font-bold text-emerald-200">
                          {msg.senderAvatarUrl ? (
                            <img
                              src={msg.senderAvatarUrl}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{msg.senderName.slice(0, 1)}</span>
                          )}
                        </div>
                        <div
                          className={`max-w-[78%] sm:max-w-[68%] rounded-xl px-3.5 py-2.5 border ${
                            isMine
                              ? 'bg-[#0B2216] border-emerald-400/45'
                              : 'bg-[#07150E] border-emerald-500/25'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className="text-xs font-extrabold text-emerald-50">
                              {msg.senderName}
                            </span>
                            <span
                              className="px-1.5 py-0.5 rounded text-[10px] font-bold"
                              style={{
                                backgroundColor: `${activeGang.color}28`,
                                color: activeGang.color,
                              }}
                            >
                              {msg.rankName}
                            </span>
                            <span className="text-[10px] text-emerald-400/65 font-mono">
                              {formatTimeOnly(msg.createdAt)}
                            </span>
                            {(isMine || (!isSupervisorSession && perms.manageMembersAndRanks)) && (
                              <button
                                type="button"
                                onClick={() => onDeleteGangMessage(msg.id)}
                                className="text-emerald-400/60 hover:text-rose-400 mr-auto"
                                title="حذف"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed whitespace-pre-wrap break-words">
                            {msg.text}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatBottomRef} />
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!chatText.trim()) return;
                  const txt = chatText.trim();
                  setChatText('');
                  await onSendGangMessage(activeGang.id, txt, rankLabel);
                }}
                className="flex items-center gap-2.5 pt-3 border-t border-emerald-500/25 shrink-0"
              >
                <input
                  type="text"
                  maxLength={1000}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="> اكتب رسالة مشفرة للعصابة..."
                  className="flex-1 min-h-[44px] px-4 rounded-lg bg-[#030A06] border border-emerald-500/40 text-xs sm:text-sm text-emerald-50 placeholder:text-emerald-400/45 focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="submit"
                  disabled={!chatText.trim()}
                  style={{ backgroundColor: activeGang.color }}
                  className="w-11 h-11 rounded-lg flex items-center justify-center text-white disabled:opacity-40 shrink-0 shadow"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* 2. GANG ANNOUNCEMENTS & EMERGENCY ALERTS */}
          {activeTab === 'announcements' && (
            <div
              className={`max-w-5xl mx-auto ${
                perms.publishAnnouncements ? 'grid grid-cols-1 lg:grid-cols-12 gap-5' : 'space-y-3'
              }`}
            >
              {perms.publishAnnouncements && (
                <div className="lg:col-span-5">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!annTitle.trim() || !annContent.trim()) return;
                      await onCreateAnnouncement(
                        activeGang.id,
                        annTitle.trim(),
                        annContent.trim(),
                        perms.sendEmergencyAlerts ? annUrgent : false,
                        rankLabel,
                        isSupervisorSession
                          ? {
                              priority: annUrgent ? 'urgent' : 'normal',
                              isSupervisorBroadcast: true,
                              authorNationalId: currentCitizen?.nationalId,
                            }
                          : undefined
                      );
                      setAnnTitle('');
                      setAnnContent('');
                      setAnnUrgent(false);
                    }}
                    className="p-4 rounded-xl bg-[#06110B] border border-emerald-500/35 space-y-3 sticky top-0"
                  >
                    <p className="text-sm font-bold text-emerald-50 flex items-center gap-2">
                      <Megaphone className="w-4 h-4 text-amber-400" />
                      <span>نشر تعميم / تنبيه جديد</span>
                    </p>
                    <input
                      type="text"
                      required
                      maxLength={160}
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="عنوان التعميم..."
                      className="w-full min-h-[40px] px-3 rounded-lg bg-[#030A06] border border-emerald-500/35 text-xs text-emerald-50 focus:outline-none focus:border-emerald-400"
                    />
                    <textarea
                      rows={4}
                      required
                      maxLength={1200}
                      value={annContent}
                      onChange={(e) => setAnnContent(e.target.value)}
                      placeholder="تفاصيل التعميم أو التوجيه..."
                      className="w-full px-3 py-2.5 rounded-lg bg-[#030A06] border border-emerald-500/35 text-xs text-emerald-50 resize-none focus:outline-none focus:border-emerald-400"
                    />
                    <div className="flex items-center justify-between gap-2">
                      {perms.sendEmergencyAlerts ? (
                        <label className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={annUrgent}
                            onChange={(e) => setAnnUrgent(e.target.checked)}
                            className="accent-rose-500"
                          />
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>تنبيه طوارئ عاجل</span>
                        </label>
                      ) : (
                        <span />
                      )}
                      <button
                        type="submit"
                        style={{ backgroundColor: activeGang.color }}
                        className="px-4 py-2 rounded-lg text-xs font-extrabold text-white"
                      >
                        نشر الآن
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className={perms.publishAnnouncements ? 'lg:col-span-7 space-y-3' : 'space-y-3'}>
                {activeAnnouncements.length === 0 ? (
                  <div className="py-16 rounded-xl bg-[#06110B] border border-emerald-500/25 text-center space-y-2">
                    <Bell className="w-10 h-10 text-emerald-500/30 mx-auto" />
                    <p className="text-xs text-emerald-300/70">لا توجد تعميمات حالية في العصابة.</p>
                  </div>
                ) : (
                  activeAnnouncements.map((ann) => {
                    const effectivePriority: GangAnnouncementPriority =
                      ann.priority ?? (ann.isUrgent ? 'urgent' : 'normal');
                    const priorityMeta = PRIORITY_META[effectivePriority] ?? PRIORITY_META.normal;
                    const canDeleteAnn =
                      isAdminSession ||
                      (ann.isSupervisorBroadcast
                        ? ann.authorCitizenId === actorUserId
                        : !isSupervisorSession && perms.publishAnnouncements);
                    return (
                      <div
                        key={ann.id}
                        className={`p-4 rounded-xl border space-y-2 ${
                          ann.isUrgent || effectivePriority === 'urgent'
                            ? 'bg-rose-950/40 border-rose-500/65'
                            : ann.isSupervisorBroadcast
                              ? 'bg-amber-950/20 border-amber-500/50'
                              : 'bg-[#06110B] border-emerald-500/30'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            {ann.isSupervisorBroadcast && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/45 text-amber-300 text-[10px] font-extrabold">
                                <ShieldCheck className="w-3 h-3" />
                                تعميم مسؤول العصابات
                              </span>
                            )}
                            {(ann.isUrgent || effectivePriority !== 'normal') && (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-extrabold ${
                                  effectivePriority === 'urgent' || ann.isUrgent
                                    ? 'bg-rose-600 border-rose-400 text-white animate-pulse'
                                    : priorityMeta.badgeClass
                                }`}
                              >
                                {(effectivePriority === 'urgent' || ann.isUrgent) && (
                                  <AlertTriangle className="w-3 h-3" />
                                )}
                                {effectivePriority === 'urgent' || ann.isUrgent
                                  ? 'عاجل'
                                  : priorityMeta.label}
                              </span>
                            )}
                            <h4 className="text-sm font-extrabold text-emerald-50">{ann.title}</h4>
                          </div>
                          {canDeleteAnn && (
                            <button
                              type="button"
                              onClick={() => onDeleteAnnouncement(ann.id)}
                              className="text-emerald-400/60 hover:text-rose-400"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed whitespace-pre-wrap">
                          {ann.content}
                        </p>
                        <p className="text-[11px] font-mono text-emerald-300/70">
                          {ann.isSupervisorBroadcast ? (
                            <>
                              صادر عن <span className="text-amber-300 font-bold">مسؤول العصابات</span>:{' '}
                              {ann.authorName}
                              {ann.authorNationalId ? ` (#${ann.authorNationalId})` : ''} •{' '}
                              {formatDateTime(ann.createdAt)}
                            </>
                          ) : (
                            <>
                              بواسطة {ann.authorName} ({ann.rankName}) • {formatTimeOnly(ann.createdAt)}
                            </>
                          )}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* 3. INTERACTIVE TURF MAP */}
          {activeTab === 'map' && (
            <div className="max-w-6xl mx-auto rounded-xl bg-[#06110B] border border-emerald-500/35 p-3 sm:p-4 space-y-2.5 shadow-[0_0_28px_rgba(16,185,129,0.08)]">
              <div className="flex items-center justify-between text-[10px] font-mono text-emerald-400/80 border-b border-emerald-500/20 pb-2">
                <span>[GEO_TURF_GRID // LIVE]</span>
                <span>ZONES: {visibleMapZones.length}</span>
              </div>
              <TurfMapCanvas
                gangs={visibleMapGangs}
                turfZones={visibleMapZones}
                cityMapUrl={cityMapUrl}
                mapPins={mapPins}
                compact={false}
              />
            </div>
          )}

          {/* 4. DARKWEB SHARED NETWORK */}
          {activeTab === 'darkweb' && (
            <div className="max-w-5xl mx-auto space-y-4">
              {/* Category Filter */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {(['all', 'تهديد', 'صفقة', 'رسالة'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setDwFilter(cat)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border whitespace-nowrap transition-colors ${
                      dwFilter === cat
                        ? 'bg-emerald-600 border-emerald-400 text-white shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                        : 'bg-[#06110B] border-emerald-500/30 text-emerald-300/75 hover:text-emerald-100'
                    }`}
                  >
                    {cat === 'all' ? 'الكل' : cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Publish DarkWeb Post */}
                {perms.postDarkWeb && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!dwContent.trim()) return;
                      await onCreateDarkWebPost({
                        gang: activeGang,
                        identityMode: dwIdentity,
                        category: dwCategory,
                        content: dwContent.trim(),
                      });
                      setDwContent('');
                    }}
                    className="lg:col-span-5 p-4 rounded-xl bg-[#06110B] border border-emerald-500/40 space-y-3 lg:sticky lg:top-0 shadow-[0_0_24px_rgba(16,185,129,0.08)]"
                  >
                    <p className="text-[10px] font-mono text-emerald-400/80">
                      [DARKWEB_UPLINK // BROADCAST]
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        {(['تهديد', 'صفقة', 'رسالة'] as DarkWebCategory[]).map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setDwCategory(c)}
                            className={`px-2.5 py-1 rounded text-[11px] font-bold border ${
                              dwCategory === c
                                ? CATEGORY_BADGES[c]
                                : 'bg-[#030A06] border-emerald-500/25 text-emerald-300/70'
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1 bg-[#030A06] border border-emerald-500/30 rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => setDwIdentity('gang')}
                          className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                            dwIdentity === 'gang'
                              ? 'bg-emerald-600 text-white'
                              : 'text-emerald-300/70'
                          }`}
                        >
                          باسم العصابة
                        </button>
                        <button
                          type="button"
                          onClick={() => setDwIdentity('anonymous')}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold ${
                            dwIdentity === 'anonymous'
                              ? 'bg-emerald-950 border border-emerald-500/40 text-emerald-200'
                              : 'text-emerald-300/70'
                          }`}
                        >
                          <EyeOff className="w-3 h-3" />
                          <span>مجهول</span>
                        </button>
                      </div>
                    </div>

                    <textarea
                      rows={4}
                      required
                      maxLength={1000}
                      value={dwContent}
                      onChange={(e) => setDwContent(e.target.value)}
                      placeholder="&gt; أرسل رسالة مشفرة عبر شبكة الدارك ويب..."
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#030A06] border border-emerald-500/35 text-xs sm:text-sm text-emerald-50 resize-none focus:outline-none focus:border-emerald-400"
                    />

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={!dwContent.trim()}
                        className="w-full sm:w-auto px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-extrabold text-white"
                      >
                        بث في الدارك ويب
                      </button>
                    </div>
                  </form>
                )}

                {/* DarkWeb Posts Feed */}
                <div className={perms.postDarkWeb ? 'lg:col-span-7 space-y-3' : 'lg:col-span-12 space-y-3'}>
                  {filteredDarkWebPosts.length === 0 ? (
                    <div className="py-16 rounded-xl bg-[#06110B] border border-emerald-500/25 text-center space-y-2">
                      <Globe className="w-10 h-10 text-emerald-500/30 mx-auto" />
                      <p className="text-xs text-emerald-300/70">لا توجد منشورات في الدارك ويب حالياً.</p>
                    </div>
                  ) : (
                    filteredDarkWebPosts.map((post) => {
                      const isAnon = post.identityMode === 'anonymous';
                      const postComments = darkWebComments.filter((c) => c.postId === post.id);
                      const postReactions = darkWebReactions.filter((r) => r.postId === post.id);
                      const isExpanded = expandedCommentsPostId === post.id;
                      const canDeletePost =
                        isAdminSession || post.authorCitizenId === actorUserId;
                      const commentIdent = dwCommentIdentities[post.id] ?? 'gang';
                      const commentVal = dwCommentInputs[post.id] ?? '';

                      return (
                        <div
                          key={post.id}
                          className="p-4 rounded-xl bg-[#06110B] border border-emerald-500/30 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className="w-9 h-9 rounded-lg border bg-black flex items-center justify-center overflow-hidden shrink-0"
                                style={{
                                  borderColor: isAnon ? '#34d399' : post.authorGangColor,
                                }}
                              >
                                {isAnon ? (
                                  <EyeOff className="w-4 h-4 text-emerald-400" />
                                ) : post.authorGangLogoUrl ? (
                                  <img
                                    src={post.authorGangLogoUrl}
                                    alt=""
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Skull
                                    className="w-4 h-4"
                                    style={{ color: post.authorGangColor }}
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p
                                  className="text-xs sm:text-sm font-extrabold truncate"
                                  style={{ color: isAnon ? '#a7f3d0' : post.authorGangColor }}
                                >
                                  {isAnon ? 'مجهول — شبكة الظلام' : post.authorGangName}
                                </p>
                                <p className="text-[10px] text-emerald-400/65 font-mono">
                                  {formatTimeOnly(post.createdAt)}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`px-2 py-0.5 rounded border text-[10px] font-bold ${CATEGORY_BADGES[post.category]}`}
                              >
                                {post.category}
                              </span>
                              {canDeletePost && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteDarkWebPost(post.id)}
                                  className="p-1 text-emerald-400/60 hover:text-rose-400"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed whitespace-pre-wrap break-words">
                            {post.content}
                          </p>

                          {/* Reactions & Comments Toggle */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-500/20">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {EMOJI_OPTIONS.map((emoji) => {
                                const count = postReactions.filter((r) => r.emoji === emoji).length;
                                const reacted = postReactions.some(
                                  (r) => r.emoji === emoji && r.userId === actorUserId
                                );
                                return (
                                  <button
                                    key={emoji}
                                    type="button"
                                    onClick={() =>
                                      onToggleDarkWebReaction(post.id, emoji, actorUserId)
                                    }
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs border transition-colors ${
                                      reacted
                                        ? 'bg-emerald-600/35 border-emerald-400 text-white'
                                        : 'bg-[#030A06] border-emerald-500/25 text-emerald-200 hover:border-emerald-400/50'
                                    }`}
                                  >
                                    <span>{emoji}</span>
                                    {count > 0 && (
                                      <span className="text-[10px] font-mono">{count}</span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setExpandedCommentsPostId(isExpanded ? null : post.id)
                              }
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300/80 hover:text-emerald-200"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>التعليقات ({postComments.length})</span>
                            </button>
                          </div>

                          {/* Comments Thread */}
                          {isExpanded && (
                            <div className="pt-2.5 border-t border-emerald-500/20 space-y-2.5">
                              {postComments.map((c) => {
                                const cAnon = c.identityMode === 'anonymous';
                                const canDel = isAdminSession || c.authorCitizenId === actorUserId;
                                return (
                                  <div
                                    key={c.id}
                                    className="p-2.5 rounded-lg bg-[#030A06] border border-emerald-500/25 space-y-1"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span
                                        className="text-xs font-bold"
                                        style={{ color: cAnon ? '#6ee7b7' : c.authorGangColor }}
                                      >
                                        {cAnon ? 'مجهول' : c.authorGangName}
                                      </span>
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-[10px] font-mono text-emerald-400/60">
                                          {formatTimeOnly(c.createdAt)}
                                        </span>
                                        {canDel && (
                                          <button
                                            type="button"
                                            onClick={() => onDeleteDarkWebComment(c.id)}
                                            className="text-emerald-400/60 hover:text-rose-400"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                    <p className="text-xs text-emerald-100">{c.content}</p>
                                  </div>
                                );
                              })}

                              {perms.postDarkWeb && (
                                <form
                                  onSubmit={async (e) => {
                                    e.preventDefault();
                                    if (!commentVal.trim()) return;
                                    const text = commentVal.trim();
                                    setDwCommentInputs((p) => ({ ...p, [post.id]: '' }));
                                    await onCreateDarkWebComment({
                                      postId: post.id,
                                      gang: activeGang,
                                      identityMode: commentIdent,
                                      content: text,
                                    });
                                  }}
                                  className="space-y-2"
                                >
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDwCommentIdentities((p) => ({ ...p, [post.id]: 'gang' }))
                                      }
                                      className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                                        commentIdent === 'gang'
                                          ? 'bg-emerald-600 text-white'
                                          : 'bg-[#08150E] text-emerald-300/70'
                                      }`}
                                    >
                                      باسم العصابة
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDwCommentIdentities((p) => ({
                                          ...p,
                                          [post.id]: 'anonymous',
                                        }))
                                      }
                                      className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                                        commentIdent === 'anonymous'
                                          ? 'bg-emerald-950 border border-emerald-500/40 text-emerald-200'
                                          : 'bg-[#08150E] text-emerald-300/70'
                                      }`}
                                    >
                                      مجهول
                                    </button>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="text"
                                      maxLength={600}
                                      value={commentVal}
                                      onChange={(e) =>
                                        setDwCommentInputs((p) => ({
                                          ...p,
                                          [post.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="أضف رداً مشفراً..."
                                      className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#030A06] border border-emerald-500/35 text-xs text-emerald-50 focus:outline-none focus:border-emerald-400"
                                    />
                                    <button
                                      type="submit"
                                      disabled={!commentVal.trim()}
                                      className="px-3.5 min-h-[38px] rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-bold text-white"
                                    >
                                      إرسال
                                    </button>
                                  </div>
                                </form>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 5. GANG MANAGEMENT (MEMBERS & RANKS) */}
          {activeTab === 'manage' && perms.manageMembersAndRanks && (
            <div className="max-w-5xl mx-auto space-y-4">
              {isSupervisorSession && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/40 text-xs text-amber-200 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    وضع العرض الإشرافي: يمكنك الاطلاع على الأعضاء والرتب داخل العصابة دون المساس بصلاحيات قادة العصابة.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 bg-[#06110B] p-1.5 rounded-xl border border-emerald-500/30 max-w-md">
                <button
                  type="button"
                  onClick={() => setMgmtSub('members')}
                  className={`py-2 rounded-lg text-xs font-bold ${
                    mgmtSub === 'members'
                      ? 'bg-emerald-600 text-white'
                      : 'text-emerald-300/75 hover:text-emerald-100'
                  }`}
                >
                  الأعضاء ({activeGangMembersList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMgmtSub('ranks')}
                  className={`py-2 rounded-lg text-xs font-bold ${
                    mgmtSub === 'ranks'
                      ? 'bg-emerald-600 text-white'
                      : 'text-emerald-300/75 hover:text-emerald-100'
                  }`}
                >
                  الرتب والصلاحيات ({activeGangRanks.length})
                </button>
              </div>

              {mgmtSub === 'members' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {!isSupervisorSession && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setAddMemErr(null);
                        const nat = addMemNatId.trim();
                        const cit = citizens.find((c) => c.nationalId === nat);
                        if (!cit) {
                          setAddMemErr('لا يوجد مواطن مسجل بهذا الرقم الوطني.');
                          return;
                        }
                        const rankId = addMemRankId || activeGangRanks[0]?.id;
                        if (!rankId) {
                          setAddMemErr('أضف رتبة أولاً.');
                          return;
                        }
                        const err = await onAddGangMember(activeGang.id, cit, rankId);
                        if (err) {
                          setAddMemErr(err);
                          return;
                        }
                        setAddMemNatId('');
                      }}
                      className="lg:col-span-5 p-4 rounded-xl bg-[#06110B] border border-emerald-500/35 space-y-3"
                    >
                      <p className="text-sm font-bold text-emerald-50 flex items-center gap-2">
                        <UserPlus className="w-4 h-4 text-emerald-400" />
                        <span>تجنيد عضو بالرقم الوطني</span>
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          maxLength={6}
                          dir="ltr"
                          value={addMemNatId}
                          onChange={(e) => setAddMemNatId(e.target.value.replace(/\D/g, ''))}
                          placeholder="123456"
                          className="min-h-[40px] px-3 rounded-lg bg-[#030A06] border border-emerald-500/35 text-xs font-mono text-emerald-100 text-right focus:outline-none focus:border-emerald-400"
                        />
                        <select
                          value={addMemRankId}
                          onChange={(e) => setAddMemRankId(e.target.value)}
                          className="min-h-[40px] px-2.5 rounded-lg bg-[#030A06] border border-emerald-500/35 text-xs text-emerald-100 focus:outline-none focus:border-emerald-400"
                        >
                          {activeGangRanks.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      {addMemErr && <p className="text-xs text-rose-400">{addMemErr}</p>}
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                      >
                        إضافة للعصابة
                      </button>
                    </form>
                  )}

                  <div className={isSupervisorSession ? 'lg:col-span-12 space-y-2.5' : 'lg:col-span-7 space-y-2.5'}>
                    {activeGangMembersList.map((mem) => {
                      const cit = citizens.find((c) => c.id === mem.citizenId);
                      const memRank = activeGangRanks.find((r) => r.id === mem.rankId);
                      return (
                        <div
                          key={mem.id}
                          className="p-3 rounded-xl bg-[#06110B] border border-emerald-500/30 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-emerald-50 truncate">
                              {cit ? getCitizenFullName(cit) : mem.nationalId}
                            </p>
                            <p className="text-[11px] font-mono text-emerald-400/75">
                              #{mem.nationalId}
                            </p>
                          </div>
                          {isSupervisorSession ? (
                            <span className="px-2.5 py-1 rounded-lg bg-[#030A06] border border-emerald-500/30 text-xs font-bold text-emerald-200 shrink-0">
                              {memRank?.name ?? 'عضو'}
                            </span>
                          ) : (
                            <div className="flex items-center gap-2 shrink-0">
                              <select
                                value={mem.rankId}
                                onChange={(e) => onUpdateGangMemberRank(mem.id, e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#030A06] border border-emerald-500/35 text-xs text-emerald-100"
                              >
                                {activeGangRanks.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {r.name}
                                  </option>
                                ))}
                              </select>
                              {confirmKickId === mem.id ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onRemoveGangMember(mem.id);
                                    setConfirmKickId(null);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold"
                                >
                                  تأكيد
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmKickId(mem.id)}
                                  className="p-1.5 text-rose-400 hover:bg-rose-950/50 rounded-lg"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {!isSupervisorSession && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRank(null);
                        setRankNameInput('');
                        setRankOrderInput(activeGangRanks.length + 1);
                        setRankPermsInput({
                          manageMembersAndRanks: false,
                          publishAnnouncements: false,
                          sendEmergencyAlerts: false,
                          postDarkWeb: false,
                          viewFinance: false,
                        });
                        setRankFormOpen(true);
                      }}
                      className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إضافة رتبة جديدة</span>
                    </button>
                  )}

                  {!isSupervisorSession && rankFormOpen && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!rankNameInput.trim()) return;
                        await onSaveGangRank(
                          {
                            id: editingRank
                              ? editingRank.id
                              : `grank-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
                            gangId: activeGang.id,
                            name: rankNameInput.trim(),
                            order: Math.max(1, Number(rankOrderInput) || 1),
                            permissions: { ...rankPermsInput },
                            createdAt: editingRank
                              ? editingRank.createdAt
                              : new Date().toISOString(),
                          },
                          !editingRank
                        );
                        setRankFormOpen(false);
                      }}
                      className="p-4 rounded-xl bg-[#06110B] border border-emerald-500/45 space-y-3 max-w-xl"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-emerald-50">
                          {editingRank ? 'تعديل رتبة' : 'رتبة جديدة'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setRankFormOpen(false)}
                          className="text-emerald-300/70 hover:text-white"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          required
                          maxLength={80}
                          value={rankNameInput}
                          onChange={(e) => setRankNameInput(e.target.value)}
                          placeholder="اسم الرتبة"
                          className="col-span-2 px-3 py-2 rounded-lg bg-[#030A06] border border-emerald-500/35 text-xs text-emerald-50"
                        />
                        <input
                          type="number"
                          min={1}
                          value={rankOrderInput}
                          onChange={(e) => setRankOrderInput(Number(e.target.value) || 1)}
                          className="px-3 py-2 rounded-lg bg-[#030A06] border border-emerald-500/35 text-xs text-emerald-50"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {PERM_LABELS.map((pl) => (
                          <label
                            key={pl.key}
                            className="flex items-center gap-2 text-xs text-emerald-200 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={Boolean(rankPermsInput[pl.key])}
                              onChange={(e) =>
                                setRankPermsInput((p) => ({
                                  ...p,
                                  [pl.key]: e.target.checked,
                                }))
                              }
                              className="accent-emerald-500"
                            />
                            <span>{pl.label}</span>
                          </label>
                        ))}
                      </div>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-lg bg-emerald-600 text-xs font-bold text-white"
                      >
                        حفظ الرتبة
                      </button>
                    </form>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeGangRanks.map((r) => (
                      <div
                        key={r.id}
                        className="p-3.5 rounded-xl bg-[#06110B] border border-emerald-500/30 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs sm:text-sm font-bold text-emerald-50">
                            #{r.order} {r.name}
                          </span>
                          {!isSupervisorSession && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingRank(r);
                                  setRankNameInput(r.name);
                                  setRankOrderInput(r.order);
                                  setRankPermsInput({ ...r.permissions });
                                  setRankFormOpen(true);
                                }}
                                className="p-1.5 text-emerald-300/75 hover:text-white"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteGangRank(r.id)}
                                className="p-1.5 text-rose-400"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {PERM_LABELS.filter((pl) => r.permissions[pl.key]).map((pl) => (
                            <span
                              key={pl.key}
                              className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] text-emerald-300"
                            >
                              {pl.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 6. GANG FINANCE ACCOUNT */}
          {activeTab === 'finance' && perms.viewFinance && (
            <div className="max-w-4xl mx-auto space-y-4">
              {!linkedEntityAccount ? (
                <div className="p-10 rounded-xl bg-[#06110B] border border-emerald-500/30 text-center space-y-2">
                  <Landmark className="w-10 h-10 text-emerald-500/40 mx-auto" />
                  <p className="text-sm font-bold text-emerald-100">
                    لا يوجد حساب مالي مربوط بهذه العصابة بعد
                  </p>
                  <p className="text-xs text-emerald-300/65">
                    يمكن للأدمن إنشاء حساب مالي للعصابة وتحديد المدراء من لوحة التحكم.
                  </p>
                </div>
              ) : (
                <>
                  <div
                    className="p-5 rounded-xl border bg-gradient-to-br from-[#081A10] to-[#040B07] space-y-2 shadow-[0_0_28px_rgba(16,185,129,0.12)]"
                    style={{ borderColor: `${activeGang.color}70` }}
                  >
                    <div className="flex items-center justify-between text-xs text-emerald-300/75">
                      <span>{linkedEntityAccount.name}</span>
                      <span className="font-mono">
                        {linkedEntityAccount.accountNumber}
                      </span>
                    </div>
                    <p className="text-xs text-emerald-300/80">رصيد العصابة الحالي</p>
                    <p className="text-3xl sm:text-4xl font-black text-emerald-400 font-mono tracking-tight">
                      {formatCurrency(linkedEntityAccount.balance)}
                    </p>
                    <p className="text-[11px] text-emerald-300/60 pt-1">
                      الإيداع والسحب يتم عبر تطبيق البنك في الهاتف للمدراء المخولين فقط.
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-xs sm:text-sm font-bold text-emerald-200 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-emerald-400" />
                      <span>سجل حركات حساب العصابة ({linkedAccountTransactions.length})</span>
                    </p>
                    {linkedAccountTransactions.length === 0 ? (
                      <p className="text-xs text-emerald-400/60 text-center py-8">
                        لا توجد عمليات مالية مسجلة حتى الآن.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {linkedAccountTransactions.map((tx) => (
                          <div
                            key={tx.id}
                            className="p-3 rounded-xl bg-[#06110B] border border-emerald-500/30 flex items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-emerald-50 truncate">
                                {tx.direction === 'deposit'
                                  ? 'إيداع في حساب العصابة'
                                  : tx.direction === 'withdraw'
                                    ? 'سحب للحساب الشخصي'
                                    : 'تعديل إداري'}
                              </p>
                              <p className="text-[11px] text-emerald-300/70 truncate">
                                {tx.actorName} • {tx.reason || '—'}
                              </p>
                            </div>
                            <div className="text-left shrink-0">
                              <p
                                className={`text-xs font-extrabold font-mono ${
                                  tx.direction === 'withdraw' ? 'text-amber-400' : 'text-emerald-400'
                                }`}
                              >
                                {tx.direction === 'withdraw' ? '-' : '+'}
                                {formatCurrency(tx.amount)}
                              </p>
                              <p className="text-[10px] text-emerald-400/60 font-mono">
                                {formatTimeOnly(tx.createdAt)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
