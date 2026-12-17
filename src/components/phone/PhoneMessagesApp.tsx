import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MessageSquare,
  ArrowRight,
  Plus,
  Search,
  Send,
  Clapperboard,
  Play,
  X,
  Trash2,
  Ban,
  Smile,
  SmilePlus,
  Users,
  CheckCheck,
  LogOut,
  Check,
  AlertCircle,
  Reply,
  Pencil,
  UserPlus,
} from 'lucide-react';
import {
  ChatGroup,
  ChatGroupMessage,
  ChatMessage,
  Citizen,
  CitizenPresence,
  PhoneLanguage,
  PhoneThemeMode,
} from '../../types/mdt';
import { formatTimeOnly, getCitizenFullName, getConversationId } from '../../utils/mdtHelpers';
import { AvatarBadge } from './AvatarBadge';

interface ReplyTargetPayload {
  id: string;
  senderName: string;
  text: string;
}

interface PhoneMessagesAppProps {
  currentCitizen: Citizen | null;
  citizens: Citizen[];
  messages: ChatMessage[];
  chatGroups?: ChatGroup[];
  chatGroupMessages?: ChatGroupMessage[];
  chatPresence?: CitizenPresence[];
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
  onBack: () => void;
  onSendMessage: (
    receiverCitizenId: string,
    text: string,
    replyTo?: ReplyTargetPayload
  ) => void;
  onEditMessage?: (messageId: string, nextText: string) => void;
  onToggleReaction?: (messageId: string, emoji: string) => void;
  onDeleteMessage?: (messageId: string) => void;
  onCreateGroup?: (
    name: string,
    memberIds: string[]
  ) => ChatGroup | null | Promise<ChatGroup | null>;
  onLeaveGroup?: (groupId: string) => void | Promise<void>;
  onSendGroupMessage?: (
    groupId: string,
    text: string,
    replyTo?: ReplyTargetPayload
  ) => void | Promise<void>;
  onEditGroupMessage?: (messageId: string, nextText: string) => void | Promise<void>;
  onToggleGroupReaction?: (messageId: string, emoji: string) => void | Promise<void>;
  onDeleteGroupMessage?: (messageId: string) => void | Promise<void>;
  onTypingActivity?: (targetId: string, targetType: 'direct' | 'group' | '') => void;
  onMarkMessagesRead?: (messageIds: string[]) => void;
  onOpenTikbookVideo?: (videoId: string) => void;
  onSelectChat?: (
    target:
      | { kind: 'direct'; conversationId: string; peerId: string }
      | { kind: 'group'; groupId: string }
      | null
  ) => void;
}

const TIKBOOK_SHARE_PREFIX = '#tikbook:';
const MAX_GROUP_MEMBERS = 5;
const REACTION_EMOJIS = ['❤️', '😂', '👍', '🔥', '😮', '🙏'];
const QUICK_EMOJIS = [
  '😊',
  '😄',
  '😂',
  '❤️',
  '🔥',
  '👍',
  '🙏',
  '😍',
  '🤔',
  '🎉',
  '💯',
  '👀',
  '🤝',
  '💀',
  '🚀',
  '✅',
  '❌',
  '💬',
  '👋',
  '🥳',
  '😭',
  '👏',
  '🚓',
  '💼',
  '💰',
];

const GROUP_SENDER_COLOR_CLASSES_DARK = [
  'text-emerald-400',
  'text-sky-400',
  'text-amber-400',
  'text-pink-400',
  'text-violet-400',
];

const GROUP_SENDER_COLOR_CLASSES_LIGHT = [
  'text-emerald-700',
  'text-sky-700',
  'text-amber-700',
  'text-pink-700',
  'text-violet-700',
];

function getSenderColorClass(senderId: string, isLight: boolean): string {
  let hash = 0;
  for (let i = 0; i < senderId.length; i += 1) {
    hash = (hash * 31 + senderId.charCodeAt(i)) >>> 0;
  }
  const palette = isLight ? GROUP_SENDER_COLOR_CLASSES_LIGHT : GROUP_SENDER_COLOR_CLASSES_DARK;
  return palette[hash % palette.length];
}

function parseTikbookShare(text: string): {
  videoId: string;
  authorName: string;
  caption: string;
} | null {
  if (!text.startsWith(TIKBOOK_SHARE_PREFIX)) return null;
  const raw = text.slice(TIKBOOK_SHARE_PREFIX.length);
  const parts = raw.split('::');
  const videoId = (parts[0] ?? '').trim();
  if (!videoId) return null;
  return {
    videoId,
    authorName: (parts[1] ?? 'صانع محتوى').trim(),
    caption: (parts[2] ?? 'مقطع فيديو من التيك بوك').trim(),
  };
}

type SelectedChat =
  | { kind: 'direct'; peerId: string }
  | { kind: 'group'; groupId: string };

type CombinedListItem =
  | {
      kind: 'direct';
      sortKey: string;
      peer: Citizen;
      lastMessage: ChatMessage;
    }
  | {
      kind: 'group';
      sortKey: string;
      group: ChatGroup;
      lastMessage: ChatGroupMessage | null;
    };

export const PhoneMessagesApp: React.FC<PhoneMessagesAppProps> = ({
  currentCitizen,
  citizens,
  messages,
  chatGroups = [],
  chatGroupMessages = [],
  chatPresence = [],
  theme = 'dark',
  language = 'ar',
  onBack,
  onSendMessage,
  onEditMessage,
  onToggleReaction,
  onDeleteMessage,
  onCreateGroup,
  onLeaveGroup,
  onSendGroupMessage,
  onEditGroupMessage,
  onToggleGroupReaction,
  onDeleteGroupMessage,
  onTypingActivity,
  onMarkMessagesRead,
  onOpenTikbookVideo,
  onSelectChat,
}) => {
  const isLight = theme === 'light';
  const [selectedChat, setSelectedChat] = useState<SelectedChat | null>(null);
  const [listSearch, setListSearch] = useState('');
  const [showNewChatPicker, setShowNewChatPicker] = useState(false);
  const [directorySearch, setDirectorySearch] = useState('');
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupNationalIdInput, setGroupNationalIdInput] = useState('');
  const [groupMemberSearch, setGroupMemberSearch] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [groupError, setGroupError] = useState('');
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [confirmLeaveGroup, setConfirmLeaveGroup] = useState(false);
  const [draft, setDraft] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [replyTarget, setReplyTarget] = useState<ReplyTargetPayload | null>(null);
  const [editingTarget, setEditingTarget] = useState<{ id: string; originalText: string } | null>(
    null
  );
  const [reactionPickerMsgId, setReactionPickerMsgId] = useState<string | null>(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const endRef = useRef<HTMLDivElement>(null);
  const draftInputRef = useRef<HTMLInputElement>(null);
  const messageRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const lastTypingEmitRef = useRef<number>(0);
  const typingClearTimerRef = useRef<number | null>(null);

  const onSelectChatRef = useRef(onSelectChat);
  onSelectChatRef.current = onSelectChat;

  useEffect(() => {
    if (!selectedChat) {
      onSelectChatRef.current?.(null);
      return;
    }
    if (selectedChat.kind === 'group') {
      onSelectChatRef.current?.({ kind: 'group', groupId: selectedChat.groupId });
      return;
    }
    if (currentCitizen) {
      onSelectChatRef.current?.({
        kind: 'direct',
        peerId: selectedChat.peerId,
        conversationId: getConversationId(currentCitizen.id, selectedChat.peerId),
      });
    }
  }, [selectedChat, currentCitizen?.id]);

  // Refresh clock every 15s for typing/online expiry display
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const presenceMap = useMemo(() => {
    const map = new Map<string, CitizenPresence>();
    chatPresence.forEach((p) => {
      map.set(p.citizenId, p);
    });
    return map;
  }, [chatPresence]);

  const isCitizenOnline = (citizenId: string): boolean => {
    const p = presenceMap.get(citizenId);
    if (!p || !p.isOnline) return false;
    const updatedMs = Date.parse(p.updatedAt);
    if (Number.isNaN(updatedMs)) return false;
    return nowTick - updatedMs < 150_000;
  };

  const getLastSeenText = (citizenId: string): string | null => {
    const p = presenceMap.get(citizenId);
    if (!p) return null;
    if (isCitizenOnline(citizenId)) return 'متصل الآن';
    if (p.lastSeenAt) return `آخر ظهور ${formatTimeOnly(p.lastSeenAt)}`;
    return null;
  };

  const isTypingDirectToMe = (peerId: string): boolean => {
    if (!currentCitizen) return false;
    const p = presenceMap.get(peerId);
    if (!p || p.typingTargetType !== 'direct' || p.typingTargetId !== currentCitizen.id) {
      return false;
    }
    const ts = Date.parse(p.typingUpdatedAt);
    return !Number.isNaN(ts) && nowTick - ts < 6500;
  };

  const getGroupTypingNames = (groupId: string): string[] => {
    if (!currentCitizen) return [];
    const names: string[] = [];
    chatPresence.forEach((p) => {
      if (p.citizenId === currentCitizen.id) return;
      if (p.typingTargetType === 'group' && p.typingTargetId === groupId) {
        const ts = Date.parse(p.typingUpdatedAt);
        if (!Number.isNaN(ts) && nowTick - ts < 6500) {
          const cit = citizens.find((c) => c.id === p.citizenId);
          if (cit) names.push(cit.firstName);
        }
      }
    });
    return names;
  };

  const otherCitizens = useMemo(
    () => citizens.filter((c) => c.id !== currentCitizen?.id),
    [citizens, currentCitizen]
  );

  // User's groups
  const myGroups = useMemo(() => {
    if (!currentCitizen) return [];
    return chatGroups.filter((g) => g.memberIds.includes(currentCitizen.id));
  }, [chatGroups, currentCitizen]);

  // Combined 1-on-1 & Group conversation items sorted by newest activity
  const combinedConversations = useMemo<CombinedListItem[]>(() => {
    if (!currentCitizen) return [];
    const items: CombinedListItem[] = [];

    const peerMap = new Map<string, { peer: Citizen; lastMessage: ChatMessage }>();
    const sortedDirect = [...messages].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    for (const msg of sortedDirect) {
      if (msg.senderId !== currentCitizen.id && msg.receiverId !== currentCitizen.id) {
        continue;
      }
      const peerId = msg.senderId === currentCitizen.id ? msg.receiverId : msg.senderId;
      if (peerMap.has(peerId)) continue;
      const peer = citizens.find((c) => c.id === peerId);
      if (peer) {
        peerMap.set(peerId, { peer, lastMessage: msg });
      }
    }
    peerMap.forEach(({ peer, lastMessage }) => {
      items.push({
        kind: 'direct',
        sortKey: lastMessage.createdAt,
        peer,
        lastMessage,
      });
    });

    const latestGroupMsgMap = new Map<string, ChatGroupMessage>();
    const sortedGroupMsgs = [...chatGroupMessages].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    for (const gm of sortedGroupMsgs) {
      if (!latestGroupMsgMap.has(gm.groupId)) {
        latestGroupMsgMap.set(gm.groupId, gm);
      }
    }

    for (const group of myGroups) {
      const lastMessage = latestGroupMsgMap.get(group.id) ?? null;
      const sortKey = lastMessage ? lastMessage.createdAt : group.updatedAt || group.createdAt;
      items.push({
        kind: 'group',
        sortKey,
        group,
        lastMessage,
      });
    }

    items.sort((a, b) => b.sortKey.localeCompare(a.sortKey));

    const q = listSearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      if (item.kind === 'direct') {
        return (
          getCitizenFullName(item.peer).toLowerCase().includes(q) ||
          item.peer.nationalId.includes(q)
        );
      }
      return item.group.name.toLowerCase().includes(q);
    });
  }, [messages, chatGroupMessages, citizens, currentCitizen, myGroups, listSearch]);

  const activePeer = useMemo(() => {
    if (selectedChat?.kind !== 'direct') return null;
    return citizens.find((c) => c.id === selectedChat.peerId) ?? null;
  }, [citizens, selectedChat]);

  const activeGroup = useMemo(() => {
    if (selectedChat?.kind !== 'group') return null;
    return myGroups.find((g) => g.id === selectedChat.groupId) ?? null;
  }, [myGroups, selectedChat]);

  const activeGroupMembers = useMemo(() => {
    if (!activeGroup) return [];
    return activeGroup.memberIds
      .map((id) => citizens.find((c) => c.id === id))
      .filter((c): c is Citizen => Boolean(c));
  }, [activeGroup, citizens]);

  const directThreadMessages = useMemo(() => {
    if (!currentCitizen || !activePeer) return [];
    const convId = getConversationId(currentCitizen.id, activePeer.id);
    return [...messages]
      .filter((m) => m.conversationId === convId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, [messages, currentCitizen, activePeer]);

  const groupThreadMessages = useMemo(() => {
    if (!currentCitizen || !activeGroup) return [];
    return [...chatGroupMessages]
      .filter((m) => m.groupId === activeGroup.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, [chatGroupMessages, currentCitizen, activeGroup]);

  const activeMessageCount =
    selectedChat?.kind === 'group' ? groupThreadMessages.length : directThreadMessages.length;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessageCount, selectedChat]);

  const onMarkMessagesReadRef = useRef(onMarkMessagesRead);
  useEffect(() => {
    onMarkMessagesReadRef.current = onMarkMessagesRead;
  }, [onMarkMessagesRead]);

  // Mark incoming direct messages as read when conversation is open
  useEffect(() => {
    if (!currentCitizen || selectedChat?.kind !== 'direct' || !onMarkMessagesReadRef.current) return;
    const unreadIds = directThreadMessages
      .filter((m) => m.senderId !== currentCitizen.id && !m.readAt && !m.isDeleted)
      .map((m) => m.id);
    if (unreadIds.length > 0) {
      onMarkMessagesReadRef.current(unreadIds);
    }
  }, [currentCitizen, directThreadMessages, selectedChat]);

  // Clear temporary UI & typing indicator when switching chats
  useEffect(() => {
    setShowEmojiPicker(false);
    setConfirmDeleteId(null);
    setShowGroupInfo(false);
    setConfirmLeaveGroup(false);
    setReplyTarget(null);
    setEditingTarget(null);
    setReactionPickerMsgId(null);
    if (typingClearTimerRef.current) {
      window.clearTimeout(typingClearTimerRef.current);
      typingClearTimerRef.current = null;
    }
    onTypingActivity?.('', '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedChat]);

  useEffect(() => {
    return () => {
      if (typingClearTimerRef.current) {
        window.clearTimeout(typingClearTimerRef.current);
      }
      onTypingActivity?.('', '');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredDirectory = useMemo(() => {
    const q = directorySearch.trim().toLowerCase();
    if (!q) return otherCitizens;
    return otherCitizens.filter(
      (c) =>
        getCitizenFullName(c).toLowerCase().includes(q) ||
        c.nationalId.includes(q) ||
        c.province.toLowerCase().includes(q)
    );
  }, [otherCitizens, directorySearch]);

  const filteredGroupCandidates = useMemo(() => {
    const q = groupMemberSearch.trim().toLowerCase();
    if (!q) return otherCitizens;
    return otherCitizens.filter(
      (c) =>
        getCitizenFullName(c).toLowerCase().includes(q) ||
        c.nationalId.includes(q) ||
        c.province.toLowerCase().includes(q)
    );
  }, [otherCitizens, groupMemberSearch]);

  const notifyTyping = (nextValue: string) => {
    if (!onTypingActivity || !selectedChat || editingTarget) return;
    if (!nextValue.trim()) {
      if (typingClearTimerRef.current) {
        window.clearTimeout(typingClearTimerRef.current);
        typingClearTimerRef.current = null;
      }
      lastTypingEmitRef.current = 0;
      onTypingActivity('', '');
      return;
    }

    const now = Date.now();
    if (now - lastTypingEmitRef.current >= 2500) {
      lastTypingEmitRef.current = now;
      if (selectedChat.kind === 'direct') {
        onTypingActivity(selectedChat.peerId, 'direct');
      } else {
        onTypingActivity(selectedChat.groupId, 'group');
      }
    }

    if (typingClearTimerRef.current) {
      window.clearTimeout(typingClearTimerRef.current);
    }
    typingClearTimerRef.current = window.setTimeout(() => {
      lastTypingEmitRef.current = 0;
      onTypingActivity('', '');
    }, 3200);
  };

  const handleInsertEmoji = (emoji: string) => {
    const next = `${draft}${emoji}`;
    setDraft(next);
    notifyTyping(next);
    draftInputRef.current?.focus();
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    if (typingClearTimerRef.current) {
      window.clearTimeout(typingClearTimerRef.current);
      typingClearTimerRef.current = null;
    }
    lastTypingEmitRef.current = 0;
    onTypingActivity?.('', '');

    if (editingTarget) {
      if (trimmed !== editingTarget.originalText) {
        if (activeGroup && onEditGroupMessage) {
          onEditGroupMessage(editingTarget.id, trimmed);
        } else if (activePeer && onEditMessage) {
          onEditMessage(editingTarget.id, trimmed);
        }
      }
      setEditingTarget(null);
      setDraft('');
      setShowEmojiPicker(false);
      return;
    }

    if (activePeer) {
      onSendMessage(activePeer.id, trimmed, replyTarget ?? undefined);
      setDraft('');
      setReplyTarget(null);
      setShowEmojiPicker(false);
    } else if (activeGroup && onSendGroupMessage) {
      onSendGroupMessage(activeGroup.id, trimmed, replyTarget ?? undefined);
      setDraft('');
      setReplyTarget(null);
      setShowEmojiPicker(false);
    }
  };

  const toggleGroupMember = (citizenId: string) => {
    setGroupError('');
    setSelectedMemberIds((prev) => {
      if (prev.includes(citizenId)) {
        return prev.filter((id) => id !== citizenId);
      }
      // Creator + up to 4 peers = MAX_GROUP_MEMBERS (5)
      if (1 + prev.length >= MAX_GROUP_MEMBERS) {
        setGroupError(`الحد الأقصى للمجموعة الواحدة هو ${MAX_GROUP_MEMBERS} أعضاء (بما فيهم أنت).`);
        return prev;
      }
      return [...prev, citizenId];
    });
  };

  const handleAddMemberByNationalId = () => {
    setGroupError('');
    const nid = groupNationalIdInput.trim();
    if (!nid) {
      setGroupError('أدخل الرقم الوطني المكوّن من 6 أرقام.');
      return;
    }
    if (currentCitizen && nid === currentCitizen.nationalId) {
      setGroupError('أنت مضاف تلقائياً بصفتك منشئ المجموعة.');
      return;
    }
    const found = otherCitizens.find((c) => c.nationalId === nid);
    if (!found) {
      setGroupError(`لم يتم العثور على مواطن بالرقم الوطني #${nid}.`);
      return;
    }
    if (selectedMemberIds.includes(found.id)) {
      setGroupError(`${getCitizenFullName(found)} مضاف بالفعل إلى المجموعة.`);
      return;
    }
    if (1 + selectedMemberIds.length >= MAX_GROUP_MEMBERS) {
      setGroupError(`الحد الأقصى للمجموعة هو ${MAX_GROUP_MEMBERS} أعضاء (بما فيهم أنت).`);
      return;
    }
    setSelectedMemberIds((prev) => [...prev, found.id]);
    setGroupNationalIdInput('');
  };

  const handleCreateGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateGroup) return;
    const cleanName = groupName.trim();
    if (!cleanName) {
      setGroupError('يرجى إدخال اسم المجموعة.');
      return;
    }
    if (selectedMemberIds.length === 0) {
      setGroupError('اختر مواطناً واحداً على الأقل لإضافته إلى المجموعة.');
      return;
    }
    if (1 + selectedMemberIds.length > MAX_GROUP_MEMBERS) {
      setGroupError(`الحد الأقصى للمجموعة هو ${MAX_GROUP_MEMBERS} أعضاء.`);
      return;
    }
    const created = await onCreateGroup(cleanName, selectedMemberIds);
    if (created) {
      setShowCreateGroup(false);
      setGroupName('');
      setGroupNationalIdInput('');
      setGroupMemberSearch('');
      setSelectedMemberIds([]);
      setGroupError('');
      setSelectedChat({ kind: 'group', groupId: created.id });
    }
  };

  const scrollToMessage = (targetId: string) => {
    const el = messageRefs.current[targetId];
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedMsgId(targetId);
    window.setTimeout(() => {
      setHighlightedMsgId((cur) => (cur === targetId ? null : cur));
    }, 1500);
  };

  if (!currentCitizen) {
    return (
      <div className={`flex-1 flex flex-col ${isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#0B141A]'}`}>
        <div
          className={`px-4 py-3 border-b flex items-center gap-2.5 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#202C33] border-[#2A3942]'
          }`}
        >
          <button
            type="button"
            onClick={onBack}
            className={`min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border ${
              isLight
                ? 'bg-slate-100 border-slate-200 text-slate-700'
                : 'bg-[#111B21] border-[#2A3942] text-slate-300'
            }`}
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <h2 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
            {language === 'en' ? 'Messages' : 'المحادثات'}
          </h2>
        </div>
        <div
          className={`flex-1 flex items-center justify-center p-6 text-center text-xs ${
            isLight ? 'text-slate-500' : 'text-slate-400'
          }`}
        >
          {language === 'en'
            ? 'Messages requires signing in with a citizen account.'
            : 'يتطلب تطبيق المحادثات تسجيل الدخول بحساب مواطن.'}
        </div>
      </div>
    );
  }

  // Active Thread View (1-on-1 OR Group)
  if (activePeer || activeGroup) {
    const isGroupThread = Boolean(activeGroup);
    const currentMessages = isGroupThread ? groupThreadMessages : directThreadMessages;
    const peerTyping = activePeer ? isTypingDirectToMe(activePeer.id) : false;
    const peerOnline = activePeer ? isCitizenOnline(activePeer.id) : false;
    const peerLastSeen = activePeer ? getLastSeenText(activePeer.id) : null;
    const groupTypingNames = activeGroup ? getGroupTypingNames(activeGroup.id) : [];

    return (
      <div
        className={`flex-1 flex flex-col overflow-hidden relative ${
          isLight ? 'bg-[#EFEAE2] text-slate-900' : 'bg-[#0B141A] text-white'
        }`}
      >
        {/* WhatsApp / iOS Thread Header */}
        <div
          className={`px-3 py-2.5 border-b flex items-center justify-between gap-2 shrink-0 ${
            isLight
              ? 'bg-white/95 border-slate-200 text-slate-900'
              : 'bg-[#202C33] border-[#2A3942] text-white'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedChat(null)}
              className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full transition-colors shrink-0 ${
                isLight
                  ? 'hover:bg-slate-100 text-slate-700'
                  : 'hover:bg-[#2A3942] text-slate-200'
              }`}
              aria-label="قائمة المحادثات"
            >
              <ArrowRight className="w-4 h-4" />
            </button>

            {isGroupThread && activeGroup ? (
              <button
                type="button"
                onClick={() => setShowGroupInfo(true)}
                className="flex items-center gap-2.5 min-w-0 text-right group"
              >
                <div
                  className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${
                    isLight
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                      : 'bg-[#00A884]/20 border-[#00A884]/40 text-[#00A884]'
                  }`}
                >
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-xs font-bold truncate transition-colors ${
                      isLight
                        ? 'text-slate-900 group-hover:text-emerald-700'
                        : 'text-white group-hover:text-[#00A884]'
                    }`}
                  >
                    {activeGroup.name}
                  </p>
                  {groupTypingNames.length > 0 ? (
                    <p
                      className={`text-[10px] font-bold truncate animate-pulse ${
                        isLight ? 'text-emerald-600' : 'text-[#00A884]'
                      }`}
                    >
                      {groupTypingNames[0]} يكتب الآن...
                    </p>
                  ) : (
                    <p className={`text-[10px] truncate ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      {activeGroup.memberIds.length} أعضاء ·{' '}
                      {activeGroupMembers
                        .slice(0, 3)
                        .map((m) => m.firstName)
                        .join('، ')}
                      {activeGroupMembers.length > 3 ? '...' : ''}
                    </p>
                  )}
                </div>
              </button>
            ) : activePeer ? (
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative shrink-0">
                  <AvatarBadge
                    avatarUrl={activePeer.avatarUrl}
                    name={getCitizenFullName(activePeer)}
                    sizeClass="w-9 h-9"
                    textClass="text-[10px]"
                  />
                  {peerOnline && (
                    <span
                      className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 ${
                        isLight ? 'border-white' : 'border-[#202C33]'
                      }`}
                      title="متصل الآن"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <p className={`text-xs font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    {getCitizenFullName(activePeer)}
                  </p>
                  {peerTyping ? (
                    <p
                      className={`text-[10px] font-bold animate-pulse ${
                        isLight ? 'text-emerald-600' : 'text-[#00A884]'
                      }`}
                    >
                      يكتب الآن...
                    </p>
                  ) : peerLastSeen ? (
                    <p
                      className={`text-[10px] font-medium truncate ${
                        peerOnline
                          ? isLight
                            ? 'text-emerald-600'
                            : 'text-emerald-400'
                          : isLight
                            ? 'text-slate-500'
                            : 'text-slate-400'
                      }`}
                    >
                      {peerLastSeen} · <span className="font-mono-tabular">#{activePeer.nationalId}</span>
                    </p>
                  ) : (
                    <p
                      className={`text-[10px] font-mono-tabular ${
                        isLight ? 'text-emerald-700' : 'text-[#00A884]'
                      }`}
                    >
                      #{activePeer.nationalId} · {activePeer.province}
                    </p>
                  )}
                </div>
              </div>
            ) : null}
          </div>

          {isGroupThread && activeGroup && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowGroupInfo(true)}
                className={`min-h-[34px] min-w-[34px] flex items-center justify-center rounded-full transition-colors ${
                  isLight
                    ? 'hover:bg-slate-100 text-slate-600 hover:text-slate-900'
                    : 'hover:bg-[#2A3942] text-slate-300 hover:text-white'
                }`}
                title="أعضاء المجموعة"
                aria-label="أعضاء المجموعة"
              >
                <Users className="w-4 h-4" />
              </button>
              {onLeaveGroup && (
                <button
                  type="button"
                  onClick={() => setConfirmLeaveGroup((v) => !v)}
                  className={`min-h-[34px] px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                    isLight
                      ? 'hover:bg-red-50 text-red-600'
                      : 'hover:bg-red-500/15 text-red-400'
                  }`}
                  title="مغادرة المجموعة"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>مغادرة</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Inline Leave Group Confirmation */}
        {isGroupThread && activeGroup && confirmLeaveGroup && onLeaveGroup && (
          <div
            className={`px-3.5 py-2.5 border-b flex items-center justify-between gap-2 shrink-0 ${
              isLight ? 'bg-rose-50 border-rose-200' : 'bg-[#182229] border-red-500/30'
            }`}
          >
            <p className={`text-[11px] font-medium ${isLight ? 'text-rose-800' : 'text-red-200'}`}>
              هل تريد مغادرة مجموعة «{activeGroup.name}»؟
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  await onLeaveGroup(activeGroup.id);
                  setConfirmLeaveGroup(false);
                  setSelectedChat(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-[11px] font-bold text-white"
              >
                تأكيد المغادرة
              </button>
              <button
                type="button"
                onClick={() => setConfirmLeaveGroup(false)}
                className={`px-2 py-1 rounded-lg text-[11px] ${
                  isLight
                    ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    : 'bg-[#2A3942] text-slate-300 hover:text-white'
                }`}
              >
                إلغاء
              </button>
            </div>
          </div>
        )}

        {/* Messages Feed */}
        <div
          className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5"
          style={{
            backgroundImage: isLight
              ? 'radial-gradient(rgba(15,23,42,0.06) 1px, transparent 0)'
              : 'radial-gradient(rgba(255,255,255,0.03) 1px, transparent 0)',
            backgroundSize: '18px 18px',
          }}
        >
          {currentMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 gap-2">
              <div
                className={`px-3.5 py-2 rounded-xl border text-[11px] max-w-[260px] ${
                  isLight
                    ? 'bg-white/95 border-slate-200 text-slate-700 shadow-sm'
                    : 'bg-[#182229] border-[#2A3942] text-slate-300'
                }`}
              >
                {isGroupThread && activeGroup
                  ? `مرحباً بك في مجموعة "${activeGroup.name}". جميع الرسائل متزامنة لحظياً بين الأعضاء.`
                  : `ابدأ المحادثة مع ${activePeer ? getCitizenFullName(activePeer) : ''} — الرسائل متزامنة لحظياً.`}
              </div>
            </div>
          ) : (
            currentMessages.map((msg) => {
              const isMine = msg.senderId === currentCitizen.id;
              const isDeleted = Boolean(msg.isDeleted);
              const sharedTikbook = !isDeleted ? parseTikbookShare(msg.text) : null;
              const confirmingDelete = confirmDeleteId === msg.id;
              const deleteHandler = isGroupThread ? onDeleteGroupMessage : onDeleteMessage;
              const editHandler = isGroupThread ? onEditGroupMessage : onEditMessage;
              const reactHandler = isGroupThread ? onToggleGroupReaction : onToggleReaction;

              const reactionCounts: Record<string, { count: number; mine: boolean }> = {};
              if (msg.reactions) {
                Object.entries(msg.reactions).forEach(([uid, emoji]) => {
                  if (!emoji) return;
                  if (!reactionCounts[emoji]) {
                    reactionCounts[emoji] = { count: 0, mine: false };
                  }
                  reactionCounts[emoji].count += 1;
                  if (uid === currentCitizen.id) reactionCounts[emoji].mine = true;
                });
              }
              const reactionEntries = Object.entries(reactionCounts);

              return (
                <div
                  key={msg.id}
                  ref={(el) => {
                    messageRefs.current[msg.id] = el;
                  }}
                  className={`flex flex-col transition-all duration-300 rounded-2xl ${
                    isMine ? 'items-start' : 'items-end'
                  } ${highlightedMsgId === msg.id ? 'ring-2 ring-[#00A884] bg-[#00A884]/10 p-1' : ''}`}
                >
                  {isDeleted ? (
                    <div
                      className={`max-w-[84%] px-3 py-2 rounded-2xl border border-dashed text-[11px] flex items-center gap-1.5 italic ${
                        isMine
                          ? isLight
                            ? 'bg-[#D9FDD3]/80 border-emerald-400/50 text-slate-600 rounded-tr-sm'
                            : 'bg-[#004237]/70 border-[#00A884]/30 text-slate-300 rounded-tr-sm'
                          : isLight
                            ? 'bg-white/80 border-slate-300 text-slate-500 rounded-tl-sm'
                            : 'bg-[#202C33]/75 border-[#2A3942] text-slate-400 rounded-tl-sm'
                      }`}
                    >
                      <Ban className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        {isMine
                          ? 'قمت بحذف هذه الرسالة'
                          : `قام ${msg.deletedBy || msg.senderName} بحذف رسالته`}
                      </span>
                    </div>
                  ) : sharedTikbook ? (
                    <div
                      className={`max-w-[84%] p-2.5 rounded-2xl border space-y-2 shadow-sm ${
                        isMine
                          ? isLight
                            ? 'bg-[#D9FDD3] border-[#B8E9B1] text-slate-900 rounded-tr-sm'
                            : 'bg-[#005C4B] border-[#00A884]/40 rounded-tr-sm'
                          : isLight
                            ? 'bg-white border-pink-200 text-slate-900 rounded-tl-sm'
                            : 'bg-[#202C33] border-pink-500/35 rounded-tl-sm'
                      }`}
                    >
                      {isGroupThread && !isMine && (
                        <p className={`text-[11px] font-bold ${getSenderColorClass(msg.senderId, isLight)}`}>
                          {msg.senderName}
                        </p>
                      )}
                      {msg.replyToId && msg.replyToText && (
                        <button
                          type="button"
                          onClick={() => scrollToMessage(msg.replyToId!)}
                          className={`w-full text-right px-2 py-1 rounded-lg border-r-2 border-[#00A884] text-[10px] space-y-0.5 ${
                            isLight
                              ? 'bg-black/5 hover:bg-black/10'
                              : 'bg-black/30 hover:bg-black/40'
                          }`}
                        >
                          <p className={`font-bold truncate ${isLight ? 'text-emerald-700' : 'text-[#00A884]'}`}>
                            {msg.replyToSenderName || 'رسالة'}
                          </p>
                          <p className={`truncate ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                            {msg.replyToText}
                          </p>
                        </button>
                      )}
                      <div
                        className={`flex items-center gap-2 text-[11px] font-bold ${
                          isLight ? 'text-pink-600' : 'text-pink-300'
                        }`}
                      >
                        <Clapperboard className="w-3.5 h-3.5 shrink-0" />
                        <span>مقطع من التيك بوك</span>
                      </div>
                      <div
                        className={`p-2 rounded-xl border space-y-1 ${
                          isLight ? 'bg-slate-50 border-slate-200' : 'bg-black/40 border-white/10'
                        }`}
                      >
                        <p className={`text-[11px] font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                          {sharedTikbook.authorName}
                        </p>
                        <p className={`text-[11px] line-clamp-2 ${isLight ? 'text-slate-600' : 'text-slate-200'}`}>
                          {sharedTikbook.caption}
                        </p>
                      </div>
                      {onOpenTikbookVideo && (
                        <button
                          type="button"
                          onClick={() => onOpenTikbookVideo(sharedTikbook.videoId)}
                          className="w-full py-1.5 px-3 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-[11px] font-bold text-white flex items-center justify-center gap-1.5"
                        >
                          <Play className="w-3 h-3 fill-white" />
                          <span>مشاهدة في التيك بوك</span>
                        </button>
                      )}
                      <div className="flex items-center justify-end gap-1 pt-0.5">
                        <span
                          className={`text-[10px] font-mono-tabular ${
                            isLight ? 'text-slate-500' : 'text-white/70'
                          }`}
                        >
                          {formatTimeOnly(msg.createdAt)}
                        </span>
                        {isMine &&
                          (() => {
                            if (isGroupThread) {
                              return (
                                <CheckCheck
                                  className={`w-3.5 h-3.5 ${
                                    isLight ? 'text-slate-500' : 'text-white/60'
                                  }`}
                                />
                              );
                            }
                            const chatMsg = msg as ChatMessage;
                            if (chatMsg.readAt) {
                              return <CheckCheck className="w-3.5 h-3.5 text-[#34B7F1]" />;
                            }
                            const peerPres = activePeer ? presenceMap.get(activePeer.id) : undefined;
                            const isDelivered = Boolean(
                              peerPres?.isOnline ||
                                (peerPres?.lastSeenAt && peerPres.lastSeenAt >= chatMsg.createdAt)
                            );
                            return isDelivered ? (
                              <CheckCheck
                                className={`w-3.5 h-3.5 ${
                                  isLight ? 'text-slate-500' : 'text-white/65'
                                }`}
                              />
                            ) : (
                              <Check
                                className={`w-3.5 h-3.5 ${
                                  isLight ? 'text-slate-500' : 'text-white/65'
                                }`}
                              />
                            );
                          })()}
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`max-w-[84%] px-3 py-1.5 rounded-2xl text-xs leading-relaxed shadow-sm ${
                        isMine
                          ? isLight
                            ? 'bg-[#D9FDD3] border border-[#B8E9B1] text-slate-900 rounded-tr-sm'
                            : 'bg-[#005C4B] text-[#E9EDEF] rounded-tr-sm'
                          : isLight
                            ? 'bg-white border border-slate-200 text-slate-900 rounded-tl-sm'
                            : 'bg-[#202C33] border border-[#2A3942]/80 text-[#E9EDEF] rounded-tl-sm'
                      }`}
                    >
                      {isGroupThread && !isMine && (
                        <p
                          className={`text-[11px] font-bold mb-0.5 ${getSenderColorClass(
                            msg.senderId,
                            isLight
                          )}`}
                        >
                          {msg.senderName}
                        </p>
                      )}
                      {msg.replyToId && msg.replyToText && (
                        <button
                          type="button"
                          onClick={() => scrollToMessage(msg.replyToId!)}
                          className={`w-full text-right mb-1 px-2 py-1 rounded-lg border-r-2 border-[#00A884] text-[10px] space-y-0.5 ${
                            isLight
                              ? 'bg-black/5 hover:bg-black/10'
                              : 'bg-black/25 hover:bg-black/35'
                          }`}
                        >
                          <p className={`font-bold truncate ${isLight ? 'text-emerald-700' : 'text-[#00A884]'}`}>
                            {msg.replyToSenderName || 'رسالة'}
                          </p>
                          <p className={`truncate ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                            {msg.replyToText}
                          </p>
                        </button>
                      )}
                      <p className="break-words whitespace-pre-wrap">{msg.text}</p>
                      <div className="flex items-center justify-end gap-1 mt-0.5">
                        {msg.isEdited && (
                          <span className={`text-[9px] ${isLight ? 'text-slate-500' : 'text-white/60'}`}>
                            تم التعديل
                          </span>
                        )}
                        <span
                          className={`text-[9.5px] font-mono-tabular ${
                            isLight ? 'text-slate-500' : 'text-white/65'
                          }`}
                        >
                          {formatTimeOnly(msg.createdAt)}
                        </span>
                        {isMine &&
                          (() => {
                            if (isGroupThread) {
                              return (
                                <CheckCheck
                                  className={`w-3.5 h-3.5 ${
                                    isLight ? 'text-slate-500' : 'text-white/60'
                                  }`}
                                />
                              );
                            }
                            const chatMsg = msg as ChatMessage;
                            if (chatMsg.readAt) {
                              return <CheckCheck className="w-3.5 h-3.5 text-[#34B7F1]" />;
                            }
                            const peerPres = activePeer ? presenceMap.get(activePeer.id) : undefined;
                            const isDelivered = Boolean(
                              peerPres?.isOnline ||
                                (peerPres?.lastSeenAt && peerPres.lastSeenAt >= chatMsg.createdAt)
                            );
                            return isDelivered ? (
                              <CheckCheck
                                className={`w-3.5 h-3.5 ${
                                  isLight ? 'text-slate-500' : 'text-white/65'
                                }`}
                              />
                            ) : (
                              <Check
                                className={`w-3.5 h-3.5 ${
                                  isLight ? 'text-slate-500' : 'text-white/65'
                                }`}
                              />
                            );
                          })()}
                      </div>
                    </div>
                  )}

                  {/* Message Reaction Pills */}
                  {!isDeleted && reactionEntries.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 mt-1 px-1">
                      {reactionEntries.map(([emoji, info]) => (
                        <button
                          key={`${msg.id}-rx-${emoji}`}
                          type="button"
                          onClick={() => reactHandler?.(msg.id, emoji)}
                          className={`px-1.5 py-0.5 rounded-full text-[10.5px] font-mono-tabular inline-flex items-center gap-1 border transition-colors ${
                            info.mine
                              ? isLight
                                ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                                : 'bg-[#00A884]/25 border-[#00A884]/60 text-white'
                              : isLight
                                ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                : 'bg-[#202C33] border-[#2A3942] text-slate-200 hover:bg-[#2A3942]'
                          }`}
                        >
                          <span>{emoji}</span>
                          {info.count > 1 && <span>{info.count}</span>}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Quick Reaction Tray */}
                  {!isDeleted && reactionPickerMsgId === msg.id && reactHandler && (
                    <div
                      className={`mt-1 px-2 py-1 rounded-full border shadow-lg flex items-center gap-1 ${
                        isLight ? 'bg-white border-slate-200' : 'bg-[#202C33] border-[#2A3942]'
                      }`}
                    >
                      {REACTION_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => {
                            reactHandler(msg.id, emoji);
                            setReactionPickerMsgId(null);
                          }}
                          className={`w-7 h-7 rounded-full active:scale-90 text-sm flex items-center justify-center transition-transform ${
                            isLight ? 'hover:bg-slate-100' : 'hover:bg-[#2A3942]'
                          }`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Message Action Controls (Reply, React, Edit, Delete) */}
                  {!isDeleted && (
                    <div className="flex items-center gap-2 mt-0.5 px-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTarget(null);
                          setReplyTarget({
                            id: msg.id,
                            senderName: msg.senderId === currentCitizen.id ? 'أنت' : msg.senderName,
                            text: sharedTikbook ? 'مقطع من التيك بوك' : msg.text,
                          });
                          draftInputRef.current?.focus();
                        }}
                        className="p-0.5 rounded text-slate-500 hover:text-[#00A884] transition-colors"
                        title="رد على الرسالة"
                        aria-label="رد على الرسالة"
                      >
                        <Reply className="w-3 h-3" />
                      </button>

                      {reactHandler && (
                        <button
                          type="button"
                          onClick={() =>
                            setReactionPickerMsgId((cur) => (cur === msg.id ? null : msg.id))
                          }
                          className="p-0.5 rounded text-slate-500 hover:text-amber-300 transition-colors"
                          title="تفاعل"
                          aria-label="تفاعل"
                        >
                          <SmilePlus className="w-3 h-3" />
                        </button>
                      )}

                      {isMine && !sharedTikbook && editHandler && (
                        <button
                          type="button"
                          onClick={() => {
                            setReplyTarget(null);
                            setEditingTarget({ id: msg.id, originalText: msg.text });
                            setDraft(msg.text);
                            draftInputRef.current?.focus();
                          }}
                          className="p-0.5 rounded text-slate-500 hover:text-sky-400 transition-colors"
                          title="تعديل الرسالة"
                          aria-label="تعديل الرسالة"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      )}

                      {isMine && deleteHandler && (
                        <>
                          {confirmingDelete ? (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteHandler(msg.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-1.5 py-0.5 rounded bg-red-600 hover:bg-red-500 text-[10px] font-bold text-white"
                              >
                                تأكيد الحذف
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className={`px-1.5 py-0.5 rounded text-[10px] ${
                                  isLight
                                    ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                    : 'bg-[#202C33] text-slate-300 hover:text-white'
                                }`}
                              >
                                إلغاء
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(msg.id)}
                              className="p-0.5 rounded text-slate-500 hover:text-red-400 transition-colors"
                              title="حذف الرسالة"
                              aria-label="حذف الرسالة"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        {/* Emoji Picker Popover */}
        {showEmojiPicker && (
          <div
            className={`px-3 py-2.5 border-t shrink-0 ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#202C33] border-[#2A3942]'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className={`text-[11px] font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                اختر إيموجي
              </span>
              <button
                type="button"
                onClick={() => setShowEmojiPicker(false)}
                className={`p-1 rounded-lg ${
                  isLight ? 'text-slate-500 hover:text-slate-900' : 'text-slate-400 hover:text-white'
                }`}
                aria-label="إغلاق الإيموجي"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-8 gap-1">
              {QUICK_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleInsertEmoji(emoji)}
                  className={`h-9 rounded-xl active:scale-95 text-lg flex items-center justify-center transition-all ${
                    isLight ? 'hover:bg-slate-100' : 'hover:bg-[#2A3942]'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Reply / Edit Context Banner above Compose Bar */}
        {(replyTarget || editingTarget) && (
          <div
            className={`px-3 py-2 border-t flex items-center justify-between gap-2 shrink-0 ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#182229] border-[#2A3942]'
            }`}
          >
            <div className="min-w-0 flex-1 border-r-2 border-[#00A884] pr-2.5">
              <p className={`text-[10.5px] font-bold truncate ${isLight ? 'text-emerald-700' : 'text-[#00A884]'}`}>
                {editingTarget
                  ? 'تعديل رسالتك'
                  : `الرد على ${replyTarget?.senderName}`}
              </p>
              <p className={`text-[11px] truncate ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                {editingTarget ? editingTarget.originalText : replyTarget?.text}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (editingTarget) setDraft('');
                setEditingTarget(null);
                setReplyTarget(null);
              }}
              className={`p-1 rounded-full shrink-0 ${
                isLight
                  ? 'hover:bg-slate-200 text-slate-500 hover:text-slate-800'
                  : 'hover:bg-[#2A3942] text-slate-400 hover:text-white'
              }`}
              aria-label="إلغاء"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* WhatsApp / iOS Compose Bar */}
        <form
          onSubmit={handleSend}
          className={`px-2.5 py-2 border-t flex items-center gap-2 shrink-0 ${
            isLight ? 'bg-white/95 border-slate-200' : 'bg-[#202C33] border-[#2A3942]'
          }`}
        >
          <button
            type="button"
            onClick={() => setShowEmojiPicker((v) => !v)}
            className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full transition-colors shrink-0 ${
              showEmojiPicker
                ? 'bg-[#00A884]/20 text-[#00A884]'
                : isLight
                  ? 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                  : 'text-slate-300 hover:bg-[#2A3942] hover:text-white'
            }`}
            aria-label="إدراج إيموجي"
            title="إدراج إيموجي"
          >
            <Smile className="w-5 h-5" />
          </button>

          <input
            ref={draftInputRef}
            type="text"
            value={draft ?? ''}
            onChange={(e) => {
              setDraft(e.target.value);
              notifyTyping(e.target.value);
            }}
            onBlur={() => {
              if (typingClearTimerRef.current) {
                window.clearTimeout(typingClearTimerRef.current);
                typingClearTimerRef.current = null;
              }
              lastTypingEmitRef.current = 0;
              onTypingActivity?.('', '');
            }}
            placeholder={editingTarget ? 'اكتب النص الجديد...' : 'اكتب رسالة...'}
            className={`flex-1 min-h-[40px] px-4 py-2 rounded-full text-xs focus:outline-none focus:ring-1 focus:ring-[#00A884] ${
              isLight
                ? 'bg-slate-100 border border-slate-200 text-slate-900 placeholder:text-slate-400'
                : 'bg-[#2A3942] text-[#E9EDEF] placeholder:text-slate-400'
            }`}
          />

          <button
            type="submit"
            disabled={!draft.trim()}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-[#00A884] hover:bg-[#029676] disabled:opacity-40 text-white transition-colors shrink-0"
            aria-label={editingTarget ? 'حفظ التعديل' : 'إرسال'}
          >
            {editingTarget ? <Check className="w-4 h-4" /> : <Send className="w-4 h-4" />}
          </button>
        </form>

        {/* Group Info / Members Overlay */}
        {isGroupThread && activeGroup && showGroupInfo && (
          <div
            className={`absolute inset-0 z-30 flex flex-col ${
              isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#0B141A] text-white'
            }`}
          >
            <div
              className={`px-4 py-3 border-b flex items-center justify-between ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#202C33] border-[#2A3942]'
              }`}
            >
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#00A884]" />
                <h3 className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  معلومات المجموعة
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGroupInfo(false)}
                className={`min-h-[34px] min-w-[34px] flex items-center justify-center rounded-full ${
                  isLight ? 'hover:bg-slate-100 text-slate-600' : 'hover:bg-[#2A3942] text-slate-300'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className={`p-4 border-b flex items-center gap-3 ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#111B21] border-[#2A3942]'
              }`}
            >
              <div className="w-12 h-12 rounded-full bg-[#00A884]/20 border border-[#00A884]/40 flex items-center justify-center text-[#00A884] shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className={`text-sm font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  {activeGroup.name}
                </p>
                <p className="text-[11px] text-[#00A884] font-semibold">
                  مجموعة خاصة · {activeGroup.memberIds.length} / {MAX_GROUP_MEMBERS} أعضاء
                </p>
              </div>
            </div>

            <div
              className={`flex-1 overflow-y-auto divide-y ${
                isLight ? 'divide-slate-200' : 'divide-[#2A3942]/60'
              }`}
            >
              {activeGroupMembers.map((member) => {
                const isMe = member.id === currentCitizen.id;
                const isCreator = member.id === activeGroup.createdByCitizenId;
                const online = isCitizenOnline(member.id);
                return (
                  <div
                    key={member.id}
                    className={`px-4 py-3 flex items-center justify-between gap-2 ${
                      isLight ? 'bg-white/70' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative shrink-0">
                        <AvatarBadge
                          avatarUrl={member.avatarUrl}
                          name={getCitizenFullName(member)}
                          sizeClass="w-9 h-9"
                          textClass="text-[10px]"
                        />
                        {online && (
                          <span
                            className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 ${
                              isLight ? 'border-white' : 'border-[#0B141A]'
                            }`}
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className={`text-xs font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                            {getCitizenFullName(member)}
                          </p>
                          {isMe && (
                            <span className="text-[10px] font-bold text-[#00A884]">(أنت)</span>
                          )}
                          {isCreator && (
                            <span
                              className={`text-[10px] font-bold ${
                                isLight ? 'text-amber-600' : 'text-amber-300'
                              }`}
                            >
                              · المنشئ
                            </span>
                          )}
                        </div>
                        <p className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                          {online ? 'متصل الآن' : member.province}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
                      #{member.nationalId}
                    </span>
                  </div>
                );
              })}
            </div>

            {onLeaveGroup && (
              <div
                className={`p-3 border-t ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#111B21] border-[#2A3942]'
                }`}
              >
                {confirmLeaveGroup ? (
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold ${
                        isLight ? 'text-rose-700' : 'text-red-300'
                      }`}
                    >
                      تأكيد المغادرة؟
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await onLeaveGroup(activeGroup.id);
                          setConfirmLeaveGroup(false);
                          setShowGroupInfo(false);
                          setSelectedChat(null);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white"
                      >
                        مغادرة الآن
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmLeaveGroup(false)}
                        className={`px-3 py-1.5 rounded-xl text-xs ${
                          isLight ? 'bg-slate-200 text-slate-700' : 'bg-[#2A3942] text-slate-200'
                        }`}
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmLeaveGroup(true)}
                    className={`w-full py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 ${
                      isLight
                        ? 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-600'
                        : 'bg-red-500/15 hover:bg-red-500/25 border-red-500/30 text-red-400'
                    }`}
                  >
                    <LogOut className="w-4 h-4" />
                    <span>مغادرة المجموعة</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // WhatsApp-style Main Conversations & Groups List
  return (
    <div
      className={`flex-1 flex flex-col overflow-hidden relative ${
        isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#0B141A] text-white'
      }`}
    >
      {/* Top Bar */}
      <div
        className={`px-3.5 py-3 border-b flex items-center justify-between gap-2 shrink-0 ${
          isLight ? 'bg-white/95 border-slate-200' : 'bg-[#202C33] border-[#2A3942]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full border shrink-0 ${
              isLight
                ? 'bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-900'
                : 'bg-[#111B21] border-[#2A3942] text-slate-300 hover:text-white'
            }`}
            aria-label="رجوع"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className={`text-sm font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
              {language === 'en' ? 'Messages' : 'المحادثات'}
            </h2>
            <p className={`text-[10px] font-semibold truncate ${isLight ? 'text-emerald-700' : 'text-[#00A884]'}`}>
              متصل · فوري ومجموعات حتى 5 أعضاء
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onCreateGroup && (
            <button
              type="button"
              onClick={() => {
                setGroupName('');
                setGroupNationalIdInput('');
                setGroupMemberSearch('');
                setSelectedMemberIds([]);
                setGroupError('');
                setShowCreateGroup(true);
              }}
              className={`min-h-[34px] px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                isLight
                  ? 'bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700'
                  : 'bg-[#2A3942] hover:bg-[#374752] text-[#00A884]'
              }`}
              title="إنشاء مجموعة جديدة (حتى 5 أعضاء)"
            >
              <Users className="w-3.5 h-3.5" />
              <span>مجموعة</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setDirectorySearch('');
              setShowNewChatPicker(true);
            }}
            className="min-h-[34px] px-2.5 rounded-full bg-[#00A884] hover:bg-[#029676] text-[11px] font-bold text-white inline-flex items-center gap-1 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>جديد</span>
          </button>
        </div>
      </div>

      {/* Quick Filter Search */}
      <div
        className={`px-3 py-2 border-b shrink-0 ${
          isLight ? 'bg-white border-slate-200' : 'bg-[#111B21] border-[#2A3942]/70'
        }`}
      >
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={listSearch ?? ''}
            onChange={(e) => setListSearch(e.target.value)}
            placeholder="ابحث في المحادثات والمجموعات..."
            className={`w-full min-h-[36px] pr-9 pl-3 py-1.5 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[#00A884] ${
              isLight
                ? 'bg-slate-100 border border-slate-200 text-slate-900 placeholder:text-slate-400'
                : 'bg-[#202C33] text-[#E9EDEF] placeholder:text-slate-400'
            }`}
          />
        </div>
      </div>

      {/* Combined List */}
      <div
        className={`flex-1 overflow-y-auto divide-y ${
          isLight ? 'divide-slate-200' : 'divide-[#202C33]'
        }`}
      >
        {combinedConversations.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto text-[#00A884] ${
                isLight ? 'bg-emerald-50 border border-emerald-200' : 'bg-[#202C33]'
              }`}
            >
              <MessageSquare className="w-6 h-6" />
            </div>
            <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              {listSearch.trim()
                ? 'لا توجد نتائج مطابقة للبحث.'
                : 'لا توجد محادثات أو مجموعات نشطة حالياً.'}
            </p>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowNewChatPicker(true)}
                className="px-3.5 py-2 rounded-full bg-[#00A884] hover:bg-[#029676] text-xs font-bold text-white"
              >
                محادثة جديدة
              </button>
              {onCreateGroup && (
                <button
                  type="button"
                  onClick={() => {
                    setGroupName('');
                    setGroupNationalIdInput('');
                    setGroupMemberSearch('');
                    setSelectedMemberIds([]);
                    setGroupError('');
                    setShowCreateGroup(true);
                  }}
                  className={`px-3.5 py-2 rounded-full border text-xs font-bold ${
                    isLight
                      ? 'bg-white hover:bg-slate-50 border-slate-200 text-emerald-700'
                      : 'bg-[#202C33] hover:bg-[#2A3942] border-[#2A3942] text-[#00A884]'
                  }`}
                >
                  إنشاء مجموعة
                </button>
              )}
            </div>
          </div>
        ) : (
          combinedConversations.map((item) => {
            if (item.kind === 'group') {
              const { group, lastMessage } = item;
              const isDeletedLast = Boolean(lastMessage?.isDeleted);
              const typingNames = getGroupTypingNames(group.id);
              const shared =
                lastMessage && !isDeletedLast ? parseTikbookShare(lastMessage.text) : null;
              const previewText = !lastMessage
                ? 'تم إنشاء المجموعة — ابدأ المحادثة'
                : isDeletedLast
                  ? 'تم حذف الرسالة'
                  : shared
                    ? 'شارك مقطع فيديو من التيك بوك'
                    : lastMessage.text;

              return (
                <button
                  key={`grp-${group.id}`}
                  type="button"
                  onClick={() => setSelectedChat({ kind: 'group', groupId: group.id })}
                  className={`w-full px-3.5 py-3 text-right transition-colors flex items-center justify-between gap-3 ${
                    isLight ? 'bg-white/80 hover:bg-slate-100' : 'hover:bg-[#202C33]/75'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-full border flex items-center justify-center shrink-0 ${
                        isLight
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                          : 'bg-[#00A884]/20 border-[#00A884]/40 text-[#00A884]'
                      }`}
                    >
                      <Users className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className={`text-xs font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                          {group.name}
                        </p>
                        <span
                          className={`text-[10px] font-mono-tabular shrink-0 ${
                            isLight ? 'text-emerald-700' : 'text-[#00A884]'
                          }`}
                        >
                          · {group.memberIds.length} أعضاء
                        </span>
                      </div>
                      {typingNames.length > 0 ? (
                        <p
                          className={`text-[11px] font-bold truncate mt-0.5 animate-pulse ${
                            isLight ? 'text-emerald-600' : 'text-[#00A884]'
                          }`}
                        >
                          {typingNames[0]} يكتب الآن...
                        </p>
                      ) : (
                        <p
                          className={`text-[11px] truncate mt-0.5 ${
                            isDeletedLast
                              ? 'italic text-slate-400'
                              : isLight
                                ? 'text-slate-500'
                                : 'text-slate-400'
                          }`}
                        >
                          {lastMessage && !isDeletedLast
                            ? lastMessage.senderId === currentCitizen.id
                              ? 'أنت: '
                              : `${lastMessage.senderName.split(' ')[0]}: `
                            : ''}
                          {previewText}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono-tabular text-slate-400 shrink-0">
                    {formatTimeOnly(lastMessage?.createdAt ?? group.updatedAt)}
                  </span>
                </button>
              );
            }

            const { peer, lastMessage } = item;
            const isDeletedLast = Boolean(lastMessage.isDeleted);
            const isMineLast = lastMessage.senderId === currentCitizen.id;
            const peerOnline = isCitizenOnline(peer.id);
            const peerTyping = isTypingDirectToMe(peer.id);
            const shared = !isDeletedLast ? parseTikbookShare(lastMessage.text) : null;
            const previewText = isDeletedLast
              ? 'قام بحذف رسالته'
              : shared
                ? 'شارك مقطع فيديو من التيك بوك'
                : lastMessage.text;

            return (
              <button
                key={`peer-${peer.id}`}
                type="button"
                onClick={() => setSelectedChat({ kind: 'direct', peerId: peer.id })}
                className={`w-full px-3.5 py-3 text-right transition-colors flex items-center justify-between gap-3 ${
                  isLight ? 'bg-white/80 hover:bg-slate-100' : 'hover:bg-[#202C33]/75'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <AvatarBadge
                      avatarUrl={peer.avatarUrl}
                      name={getCitizenFullName(peer)}
                      sizeClass="w-11 h-11"
                      textClass="text-xs"
                    />
                    {peerOnline && (
                      <span
                        className={`absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 ${
                          isLight ? 'border-white' : 'border-[#0B141A]'
                        }`}
                        title="متصل الآن"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className={`text-xs font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        {getCitizenFullName(peer)}
                      </p>
                      <span className="text-[10px] font-mono-tabular text-slate-400">
                        #{peer.nationalId}
                      </span>
                    </div>
                    {peerTyping ? (
                      <p
                        className={`text-[11px] font-bold truncate mt-0.5 animate-pulse ${
                          isLight ? 'text-emerald-600' : 'text-[#00A884]'
                        }`}
                      >
                        يكتب الآن...
                      </p>
                    ) : (
                      <p
                        className={`text-[11px] truncate mt-0.5 flex items-center gap-1 ${
                          isDeletedLast
                            ? 'italic text-slate-400'
                            : isLight
                              ? 'text-slate-500'
                              : 'text-slate-400'
                        }`}
                      >
                        {!isDeletedLast && isMineLast && (
                          <CheckCheck className="w-3.5 h-3.5 text-[#34B7F1] shrink-0" />
                        )}
                        <span className="truncate">{previewText}</span>
                      </p>
                    )}
                  </div>
                </div>
                <span className="text-[10px] font-mono-tabular text-slate-400 shrink-0">
                  {formatTimeOnly(lastMessage.createdAt)}
                </span>
              </button>
            );
          })
        )}
      </div>

      {/* Direct Chat Citizens Directory Overlay */}
      {showNewChatPicker && (
        <div
          className={`absolute inset-0 z-20 flex flex-col ${
            isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#0B141A] text-white'
          }`}
        >
          <div
            className={`px-4 py-3 border-b flex items-center justify-between ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#202C33] border-[#2A3942]'
            }`}
          >
            <h3 className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
              دليل المواطنين المسجلين ({otherCitizens.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowNewChatPicker(false)}
              className={`min-h-[34px] min-w-[34px] flex items-center justify-center rounded-full ${
                isLight ? 'hover:bg-slate-100 text-slate-600' : 'hover:bg-[#2A3942] text-slate-300'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div
            className={`p-3 border-b ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#111B21] border-[#2A3942]'
            }`}
          >
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={directorySearch ?? ''}
                onChange={(e) => setDirectorySearch(e.target.value)}
                placeholder="ابحث بالاسم أو الرقم الوطني..."
                className={`w-full min-h-[40px] pr-9 pl-3 py-2 rounded-xl border text-xs focus:outline-none focus:ring-1 focus:ring-[#00A884] ${
                  isLight
                    ? 'bg-slate-100 border-slate-200 text-slate-900 placeholder:text-slate-400'
                    : 'bg-[#202C33] border-[#2A3942] text-white'
                }`}
              />
            </div>
          </div>
          <div
            className={`flex-1 overflow-y-auto divide-y ${
              isLight ? 'divide-slate-200' : 'divide-[#202C33]'
            }`}
          >
            {filteredDirectory.map((c) => {
              const online = isCitizenOnline(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedChat({ kind: 'direct', peerId: c.id });
                    setShowNewChatPicker(false);
                  }}
                  className={`w-full p-3.5 text-right flex items-center justify-between gap-2 ${
                    isLight ? 'bg-white/80 hover:bg-slate-100' : 'hover:bg-[#202C33]/75'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative shrink-0">
                      <AvatarBadge
                        avatarUrl={c.avatarUrl}
                        name={getCitizenFullName(c)}
                        sizeClass="w-9 h-9"
                        textClass="text-[10px]"
                      />
                      {online && (
                        <span
                          className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 ${
                            isLight ? 'border-white' : 'border-[#0B141A]'
                          }`}
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className={`text-xs font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        {getCitizenFullName(c)}
                      </p>
                      <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                        {online ? 'متصل الآن' : c.province}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-mono-tabular font-bold shrink-0 ${
                      isLight ? 'text-emerald-700' : 'text-[#00A884]'
                    }`}
                  >
                    #{c.nationalId}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Create Group Overlay */}
      {showCreateGroup && (
        <form
          onSubmit={handleCreateGroupSubmit}
          className={`absolute inset-0 z-20 flex flex-col ${
            isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#0B141A] text-white'
          }`}
        >
          <div
            className={`px-4 py-3 border-b flex items-center justify-between shrink-0 ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#202C33] border-[#2A3942]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#00A884]" />
              <h3 className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                إنشاء مجموعة جديدة
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateGroup(false)}
              className={`min-h-[34px] min-w-[34px] flex items-center justify-center rounded-full ${
                isLight ? 'hover:bg-slate-100 text-slate-600' : 'hover:bg-[#2A3942] text-slate-300'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            className={`p-3 border-b space-y-2.5 shrink-0 ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#111B21] border-[#2A3942]'
            }`}
          >
            <div>
              <label
                className={`block text-[11px] font-semibold mb-1 ${
                  isLight ? 'text-slate-700' : 'text-slate-300'
                }`}
              >
                اسم المجموعة
              </label>
              <input
                type="text"
                autoFocus
                value={groupName ?? ''}
                onChange={(e) => {
                  setGroupName(e.target.value);
                  setGroupError('');
                }}
                maxLength={60}
                placeholder="مثال: شلة الديرة، فريق الدوريات..."
                className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:ring-1 focus:ring-[#00A884] ${
                  isLight
                    ? 'bg-slate-100 border-slate-200 text-slate-900 placeholder:text-slate-400'
                    : 'bg-[#202C33] border-[#2A3942] text-white'
                }`}
              />
            </div>

            {/* Direct National ID Add */}
            <div>
              <label
                className={`block text-[11px] font-semibold mb-1 ${
                  isLight ? 'text-slate-700' : 'text-slate-300'
                }`}
              >
                إضافة سريعة بالرقم الوطني
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={groupNationalIdInput ?? ''}
                  onChange={(e) => {
                    setGroupNationalIdInput(e.target.value.replace(/\D/g, ''));
                    setGroupError('');
                  }}
                  placeholder="أدخل الرقم الوطني (6 أرقام)"
                  className={`flex-1 min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-mono-tabular focus:outline-none focus:ring-1 focus:ring-[#00A884] ${
                    isLight
                      ? 'bg-slate-100 border-slate-200 text-slate-900 placeholder:text-slate-400'
                      : 'bg-[#202C33] border-[#2A3942] text-white'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleAddMemberByNationalId}
                  disabled={1 + selectedMemberIds.length >= MAX_GROUP_MEMBERS}
                  className="min-h-[36px] px-3 rounded-xl bg-[#00A884] hover:bg-[#029676] disabled:opacity-40 text-[11px] font-bold text-white inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>إضافة</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span className={isLight ? 'text-slate-500' : 'text-slate-400'}>
                اختر الأعضاء (الحد الأقصى 4 + أنت)
              </span>
              <span
                className={`font-bold font-mono-tabular ${
                  1 + selectedMemberIds.length >= MAX_GROUP_MEMBERS
                    ? isLight
                      ? 'text-amber-600'
                      : 'text-amber-300'
                    : isLight
                      ? 'text-emerald-700'
                      : 'text-[#00A884]'
                }`}
              >
                {1 + selectedMemberIds.length} / {MAX_GROUP_MEMBERS} أعضاء
              </span>
            </div>

            {selectedMemberIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedMemberIds.map((id) => {
                  const cit = citizens.find((c) => c.id === id);
                  if (!cit) return null;
                  return (
                    <span
                      key={id}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-bold ${
                        isLight
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-[#00A884]/20 border-[#00A884]/40 text-white'
                      }`}
                    >
                      <span>{cit.firstName}</span>
                      <button
                        type="button"
                        onClick={() => toggleGroupMember(id)}
                        className={isLight ? 'text-emerald-700 hover:text-emerald-950' : 'text-slate-300 hover:text-white'}
                        aria-label={`إزالة ${cit.firstName}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {1 + selectedMemberIds.length >= MAX_GROUP_MEMBERS && (
              <div
                className={`px-2.5 py-1.5 rounded-lg border text-[10.5px] flex items-center gap-1.5 ${
                  isLight
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                }`}
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>تم الوصول للحد الأقصى ({MAX_GROUP_MEMBERS} أعضاء في المجموعة).</span>
              </div>
            )}

            {groupError && (
              <div
                className={`px-2.5 py-1.5 rounded-lg border text-[10.5px] ${
                  isLight
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-red-500/15 border-red-500/30 text-red-300'
                }`}
              >
                {groupError}
              </div>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={groupMemberSearch ?? ''}
                onChange={(e) => setGroupMemberSearch(e.target.value)}
                placeholder="أو ابحث بالاسم لاختيار الأعضاء..."
                className={`w-full min-h-[36px] pr-9 pl-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:ring-1 focus:ring-[#00A884] ${
                  isLight
                    ? 'bg-slate-100 border-slate-200 text-slate-900 placeholder:text-slate-400'
                    : 'bg-[#202C33] border-[#2A3942] text-white'
                }`}
              />
            </div>
          </div>

          <div
            className={`flex-1 overflow-y-auto divide-y ${
              isLight ? 'divide-slate-200' : 'divide-[#202C33]'
            }`}
          >
            {filteredGroupCandidates.map((c) => {
              const isSelected = selectedMemberIds.includes(c.id);
              const limitReached =
                !isSelected && 1 + selectedMemberIds.length >= MAX_GROUP_MEMBERS;

              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={limitReached}
                  onClick={() => toggleGroupMember(c.id)}
                  className={`w-full px-3.5 py-2.5 text-right flex items-center justify-between gap-2 transition-colors ${
                    isSelected
                      ? 'bg-[#00A884]/10'
                      : limitReached
                        ? 'opacity-45 cursor-not-allowed'
                        : isLight
                          ? 'bg-white/80 hover:bg-slate-100'
                          : 'hover:bg-[#202C33]/75'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AvatarBadge
                      avatarUrl={c.avatarUrl}
                      name={getCitizenFullName(c)}
                      sizeClass="w-8 h-8"
                      textClass="text-[10px]"
                    />
                    <div className="min-w-0">
                      <p className={`text-xs font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        {getCitizenFullName(c)}
                      </p>
                      <p className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                        #{c.nationalId} · {c.province}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#00A884] border-[#00A884] text-white'
                        : isLight
                          ? 'border-slate-300 bg-white'
                          : 'border-slate-600 bg-[#202C33]'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            className={`p-3 border-t shrink-0 ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#202C33] border-[#2A3942]'
            }`}
          >
            <button
              type="submit"
              disabled={!groupName.trim() || selectedMemberIds.length === 0}
              className="w-full py-2.5 rounded-xl bg-[#00A884] hover:bg-[#029676] disabled:opacity-40 text-xs font-bold text-white transition-colors"
            >
              إنشاء المجموعة ({1 + selectedMemberIds.length} أعضاء)
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
