import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Hash,
  KeyRound,
  Lock,
  LogIn,
  Plus,
  RefreshCw,
  Send,
  Shield,
  Terminal,
  Trash2,
} from 'lucide-react';
import { DarkChatMessage, PhoneLanguage } from '../../types/mdt';
import { copyTextToClipboard, formatTimeOnly } from '../../utils/mdtHelpers';
import {
  buildDarkChatRoomId,
  createDarkChatRoom,
  DarkChatLocalCache,
  DarkChatLocalRoomEntry,
  formatDarkChatCode,
  generateDarkChatAlias,
  joinDarkChatRoomByCode,
  loadDarkChatLocalCache,
  normalizeDarkChatCode,
  saveDarkChatLocalCache,
  sendDarkChatMessage,
  subscribeToDarkChatMessages,
} from '../../services/darkChatService';

interface PhoneDarkChatAppProps {
  localScopeKey: string;
  language?: PhoneLanguage;
  onBack: () => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

export const PhoneDarkChatApp: React.FC<PhoneDarkChatAppProps> = ({
  localScopeKey,
  language = 'ar',
  onBack,
  onNotify,
}) => {
  const isEn = language === 'en';
  const [cache, setCache] = useState<DarkChatLocalCache>(() =>
    loadDarkChatLocalCache(localScopeKey)
  );
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [copiedCodeRoomId, setCopiedCodeRoomId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Sync cache when localScopeKey changes (e.g., switched account)
  useEffect(() => {
    setCache(loadDarkChatLocalCache(localScopeKey));
    setActiveRoomId(null);
    setErrorBanner(null);
    setJoinCodeInput('');
    setMessageInput('');
  }, [localScopeKey]);

  const activeRoom: DarkChatLocalRoomEntry | null = useMemo(() => {
    if (!activeRoomId) return null;
    return cache.rooms.find((r) => r.roomId === activeRoomId) ?? null;
  }, [activeRoomId, cache.rooms]);

  const activeMessages: DarkChatMessage[] = useMemo(() => {
    if (!activeRoomId) return [];
    return cache.messagesByRoom[activeRoomId] ?? [];
  }, [activeRoomId, cache.messagesByRoom]);

  const currentAlias = activeRoom?.alias || cache.defaultAlias;

  // On-demand Firestore listener strictly for the active room only
  useEffect(() => {
    if (!activeRoomId) return;
    const unsubscribe = subscribeToDarkChatMessages(
      activeRoomId,
      (incomingMessages) => {
        setCache((prev) => {
          const lastMsg = incomingMessages[incomingMessages.length - 1];
          const updatedRooms = prev.rooms.map((r) =>
            r.roomId === activeRoomId
              ? {
                  ...r,
                  lastActivityAt: lastMsg?.createdAt ?? r.lastActivityAt,
                  lastMessagePreview: lastMsg?.text ?? r.lastMessagePreview,
                }
              : r
          );
          const next: DarkChatLocalCache = {
            ...prev,
            rooms: updatedRooms,
            messagesByRoom: {
              ...prev.messagesByRoom,
              [activeRoomId]: incomingMessages,
            },
          };
          saveDarkChatLocalCache(localScopeKey, next);
          return next;
        });
      },
      () => {
        setErrorBanner(
          isEn
            ? 'Sync paused. Showing locally cached encrypted messages.'
            : 'تعذر التحديث المباشر حالياً، يتم عرض الرسائل المحفوظة محلياً.'
        );
      }
    );

    return () => {
      unsubscribe();
    };
  }, [activeRoomId, isEn, localScopeKey]);

  useEffect(() => {
    if (activeRoomId) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeRoomId, activeMessages.length]);

  const handleRotateAlias = () => {
    const nextAlias = generateDarkChatAlias();
    setCache((prev) => {
      const updatedRooms = activeRoomId
        ? prev.rooms.map((r) => (r.roomId === activeRoomId ? { ...r, alias: nextAlias } : r))
        : prev.rooms;
      const next: DarkChatLocalCache = {
        ...prev,
        defaultAlias: nextAlias,
        rooms: updatedRooms,
      };
      saveDarkChatLocalCache(localScopeKey, next);
      return next;
    });
  };

  const handleCopyInviteCode = async (roomId: string, code: string) => {
    const formatted = formatDarkChatCode(code);
    const ok = await copyTextToClipboard(formatted);
    if (ok) {
      setCopiedCodeRoomId(roomId);
      window.setTimeout(() => {
        setCopiedCodeRoomId((curr) => (curr === roomId ? null : curr));
      }, 2200);
      onNotify?.(
        'success',
        isEn ? `Code copied: ${formatted}` : `تم نسخ كود الغرفة: ${formatted}`
      );
    } else {
      onNotify?.(
        'info',
        isEn ? `Room code: ${formatted}` : `كود الغرفة: ${formatted}`
      );
    }
  };

  const handleCreateRoom = async () => {
    if (isCreating) return;
    setErrorBanner(null);
    setIsCreating(true);
    const alias = cache.defaultAlias || generateDarkChatAlias();

    try {
      const res = await createDarkChatRoom(alias);
      if (!res.ok || !res.room) {
        const msg =
          res.error === 'quota'
            ? isEn
              ? 'Network read/write quota reached. Please try again later.'
              : 'تم الوصول للحد اليومي للخادم، يرجى المحاولة لاحقاً.'
            : res.error === 'offline'
              ? isEn
                ? 'Connection unavailable. Check network and retry.'
                : 'لا يوجد اتصال بالشبكة حالياً، تحقق من الاتصال وحاول مجدداً.'
              : isEn
                ? 'Could not create encrypted channel.'
                : 'تعذر إنشاء القناة المشفرة، حاول مجدداً.';
        setErrorBanner(msg);
        return;
      }

      const roomEntry: DarkChatLocalRoomEntry = {
        roomId: res.room.id,
        code: res.room.code,
        alias,
        joinedAt: res.room.createdAt,
        lastActivityAt: res.room.lastActivityAt,
        lastMessagePreview: res.initialMessage?.text,
      };

      setCache((prev) => {
        const filtered = prev.rooms.filter((r) => r.roomId !== roomEntry.roomId);
        const next: DarkChatLocalCache = {
          ...prev,
          defaultAlias: alias,
          rooms: [roomEntry, ...filtered],
          messagesByRoom: {
            ...prev.messagesByRoom,
            [roomEntry.roomId]: res.initialMessage ? [res.initialMessage] : [],
          },
        };
        saveDarkChatLocalCache(localScopeKey, next);
        return next;
      });

      setActiveRoomId(roomEntry.roomId);
      onNotify?.(
        'success',
        isEn
          ? `Encrypted room created (${formatDarkChatCode(res.room.code)})`
          : `تم إنشاء دردشة مشفرة (${formatDarkChatCode(res.room.code)})`
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isJoining) return;
    setErrorBanner(null);

    const normalized = normalizeDarkChatCode(joinCodeInput);
    if (!/^[A-Z0-9]{6,12}$/.test(normalized)) {
      setErrorBanner(
        isEn
          ? 'Enter a valid 6-12 character room code.'
          : 'أدخل كود غرفة صحيح مكوّن من 6 إلى 12 حرفاً أو رقماً.'
      );
      return;
    }

    setIsJoining(true);
    const existingEntry = cache.rooms.find(
      (r) => r.roomId === buildDarkChatRoomId(normalized)
    );
    const alias = existingEntry?.alias || cache.defaultAlias || generateDarkChatAlias();

    try {
      const res = await joinDarkChatRoomByCode(normalized, alias, true);
      if (!res.ok || !res.room) {
        const msg =
          res.error === 'not_found'
            ? isEn
              ? 'Encrypted room code not found.'
              : 'كود الغرفة غير صحيح أو غير موجود.'
            : res.error === 'invalid_format'
              ? isEn
                ? 'Invalid room code format.'
                : 'صيغة كود الغرفة غير صالحة.'
              : res.error === 'quota'
                ? isEn
                  ? 'Server daily quota exceeded.'
                  : 'تم استهلاك حصة الخادم اليومية.'
                : isEn
                  ? 'Unable to connect to room.'
                  : 'تعذر الاتصال بالغرفة حالياً.';
        setErrorBanner(msg);
        return;
      }

      const roomEntry: DarkChatLocalRoomEntry = {
        roomId: res.room.id,
        code: res.room.code,
        alias,
        joinedAt: existingEntry?.joinedAt ?? new Date().toISOString(),
        lastActivityAt: res.joinMessage?.createdAt ?? res.room.lastActivityAt,
        lastMessagePreview: res.joinMessage?.text ?? existingEntry?.lastMessagePreview,
      };

      setCache((prev) => {
        const filtered = prev.rooms.filter((r) => r.roomId !== roomEntry.roomId);
        const existingMsgs = prev.messagesByRoom[roomEntry.roomId] ?? [];
        const updatedMsgs = res.joinMessage
          ? [...existingMsgs.filter((m) => m.id !== res.joinMessage!.id), res.joinMessage]
          : existingMsgs;
        const next: DarkChatLocalCache = {
          ...prev,
          rooms: [roomEntry, ...filtered],
          messagesByRoom: {
            ...prev.messagesByRoom,
            [roomEntry.roomId]: updatedMsgs,
          },
        };
        saveDarkChatLocalCache(localScopeKey, next);
        return next;
      });

      setJoinCodeInput('');
      setActiveRoomId(roomEntry.roomId);
    } finally {
      setIsJoining(false);
    }
  };

  const handleRemoveLocalRoom = (roomId: string) => {
    setCache((prev) => {
      const nextMsgs = { ...prev.messagesByRoom };
      delete nextMsgs[roomId];
      const next: DarkChatLocalCache = {
        ...prev,
        rooms: prev.rooms.filter((r) => r.roomId !== roomId),
        messagesByRoom: nextMsgs,
      };
      saveDarkChatLocalCache(localScopeKey, next);
      return next;
    });
    if (activeRoomId === roomId) {
      setActiveRoomId(null);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoomId || isSending) return;
    const trimmed = messageInput.trim();
    if (!trimmed) return;

    setErrorBanner(null);
    setIsSending(true);
    setMessageInput('');

    try {
      const res = await sendDarkChatMessage(activeRoomId, currentAlias, trimmed);
      if (!res.ok || !res.message) {
        setMessageInput(trimmed);
        setErrorBanner(
          res.error === 'quota'
            ? isEn
              ? 'Daily write limit reached.'
              : 'تم الوصول للحد اليومي للرسائل.'
            : isEn
              ? 'Transmission failed. Retry.'
              : 'تعذر إرسال الرسالة المشفرة.'
        );
        return;
      }

      setCache((prev) => {
        const existingMsgs = prev.messagesByRoom[activeRoomId] ?? [];
        const nextMsgs = [
          ...existingMsgs.filter((m) => m.id !== res.message!.id),
          res.message!,
        ].slice(-50);
        const updatedRooms = prev.rooms.map((r) =>
          r.roomId === activeRoomId
            ? {
                ...r,
                lastActivityAt: res.message!.createdAt,
                lastMessagePreview: res.message!.text,
              }
            : r
        );
        const next: DarkChatLocalCache = {
          ...prev,
          rooms: updatedRooms,
          messagesByRoom: {
            ...prev.messagesByRoom,
            [activeRoomId]: nextMsgs,
          },
        };
        saveDarkChatLocalCache(localScopeKey, next);
        return next;
      });
    } finally {
      setIsSending(false);
    }
  };

  const BackIcon = isEn ? ArrowLeft : ArrowRight;

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      data-testid="dark-chat-app"
      className="flex-1 min-h-0 flex flex-col bg-[#020402] text-[#4ade80] font-mono-tabular relative overflow-hidden select-none"
    >
      {/* Pixel Grid & CRT Scanlines Background */}
      <div className="absolute inset-0 hacker-pixel-grid opacity-80 pointer-events-none" />
      <div className="absolute inset-0 hacker-crt-scanlines opacity-55 pointer-events-none" />

      {/* Top Terminal Header */}
      <div className="relative z-10 shrink-0 border-b border-[#22c55e]/35 bg-[#030a04]/95 px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              if (activeRoomId) {
                setErrorBanner(null);
                setActiveRoomId(null);
              } else {
                onBack();
              }
            }}
            data-testid="dark-chat-back-btn"
            className="min-h-[44px] min-w-[44px] px-2.5 flex items-center justify-center gap-1.5 border border-[#22c55e]/40 bg-[#051207] hover:bg-[#09210d] text-[#86efac] text-xs font-bold transition-colors"
            aria-label={isEn ? 'Back' : 'رجوع'}
          >
            <BackIcon className="w-4 h-4 text-[#4ade80]" />
            <span>{activeRoomId ? (isEn ? 'CHANNELS' : 'القنوات') : (isEn ? 'EXIT' : 'خروج')}</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 border border-[#22c55e]/60 bg-[#041407] flex items-center justify-center shrink-0">
              <Terminal className="w-3.5 h-3.5 text-[#4ade80]" />
            </div>
            <div className="min-w-0 text-center">
              <h1 className="text-xs font-black tracking-[0.12em] uppercase text-[#86efac] truncate">
                {isEn ? 'DARK CHAT // E2E' : 'الدارك شات // مشفر'}
              </h1>
              <p dir="ltr" className="text-[10px] text-[#22c55e]/85 truncate">
                {activeRoom ? `CH:${formatDarkChatCode(activeRoom.code)}` : 'ANON_RELAY'}
              </p>
            </div>
          </div>

          {activeRoom ? (
            <button
              type="button"
              onClick={() => handleCopyInviteCode(activeRoom.roomId, activeRoom.code)}
              data-testid="dark-chat-copy-code-btn"
              className="min-h-[44px] px-2.5 border border-[#22c55e]/55 bg-[#061909] hover:bg-[#0b2a10] text-[#86efac] text-[10.5px] font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              {copiedCodeRoomId === activeRoom.roomId ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#4ade80]" />
                  <span>{isEn ? 'COPIED' : 'تم النسخ'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#4ade80]" />
                  <span>{isEn ? 'COPY CODE' : 'نسخ الكود'}</span>
                </>
              )}
            </button>
          ) : (
            <div className="min-w-[44px] flex justify-end">
              <div className="px-2 py-1 border border-[#22c55e]/30 bg-[#040f06] text-[10px] text-[#22c55e] flex items-center gap-1">
                <Lock className="w-3 h-3" />
                <span>ENC</span>
              </div>
            </div>
          )}
        </div>

        {/* Anonymous Alias Identity Bar */}
        <div className="mt-2 px-2.5 py-1.5 border border-[#22c55e]/30 bg-[#020803] flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <Shield className="w-3.5 h-3.5 text-[#22c55e] shrink-0" />
            <span className="text-[#4ade80]/80 truncate">
              {isEn ? 'MASKED_ID:' : 'الاسم المستعار:'}
            </span>
            <span
              dir="ltr"
              data-testid="dark-chat-alias"
              className="font-bold text-[#86efac] bg-[#061a09] border border-[#22c55e]/40 px-1.5 py-0.5 text-[10.5px] tracking-wider"
            >
              {currentAlias}
            </span>
          </div>
          <button
            type="button"
            onClick={handleRotateAlias}
            data-testid="dark-chat-rotate-alias-btn"
            className="min-h-[40px] px-2.5 border border-[#22c55e]/35 bg-[#041207] hover:bg-[#0a2310] text-[#86efac] text-[10px] font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors"
            title={isEn ? 'Generate new random alias' : 'توليد اسم مستعار عشوائي جديد'}
          >
            <RefreshCw className="w-3 h-3 text-[#4ade80]" />
            <span>{isEn ? 'ROTATE' : 'تبديل'}</span>
          </button>
        </div>
      </div>

      {/* Error / Status Banner */}
      {errorBanner && (
        <div
          data-testid="dark-chat-error"
          className="relative z-10 shrink-0 mx-3 mt-2.5 px-3 py-2 border border-[#ef4444]/60 bg-[#1a0505]/95 text-[#fca5a5] text-[11px] font-bold flex items-center justify-between gap-2"
        >
          <span>[!] {errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-[10px] underline shrink-0"
          >
            {isEn ? 'DISMISS' : 'إغلاق'}
          </button>
        </div>
      )}

      {/* Main Content Area */}
      {!activeRoom ? (
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3.5">
          {/* Create Encrypted Chat Panel */}
          <div className="relative border border-[#22c55e]/50 bg-[#030b04]/95 p-3.5 space-y-2.5 shadow-[inset_0_0_20px_rgba(34,197,94,0.08)]">
            <span className="absolute -top-1 -left-1 w-2 h-2 border-t-2 border-l-2 border-[#4ade80]" />
            <span className="absolute -top-1 -right-1 w-2 h-2 border-t-2 border-r-2 border-[#4ade80]" />
            <span className="absolute -bottom-1 -left-1 w-2 h-2 border-b-2 border-l-2 border-[#4ade80]" />
            <span className="absolute -bottom-1 -right-1 w-2 h-2 border-b-2 border-r-2 border-[#4ade80]" />

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#86efac]">
                {isEn ? '> CREATE_ENCRYPTED_CHANNEL' : '> إنشاء دردشة مشفرة جديدة'}
              </span>
              <KeyRound className="w-4 h-4 text-[#22c55e]" />
            </div>
            <p className="text-[11px] leading-relaxed text-[#4ade80]/80">
              {isEn
                ? 'Generate a private invite code. Share the code only with trusted nodes. Zero real identity or read receipts.'
                : 'أنشئ غرفة سرية بكود دعوة خاص. شارك الكود مع من تثق بهم فقط، بدون كشف هويتك وبدون إشعارات قراءة.'}
            </p>
            <button
              type="button"
              disabled={isCreating}
              onClick={handleCreateRoom}
              data-testid="dark-chat-create-btn"
              className="w-full min-h-[44px] px-3 bg-[#16a34a]/25 hover:bg-[#16a34a]/40 border border-[#4ade80]/75 text-[#dcfce7] text-xs font-black tracking-wide inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <Plus className="w-4 h-4 text-[#4ade80]" />
              <span>
                {isCreating
                  ? isEn
                    ? 'INITIALIZING...'
                    : 'جاري التشفير والإنشاء...'
                  : isEn
                    ? 'CREATE ENCRYPTED CHAT'
                    : 'إنشاء دردشة مشفرة جديدة'}
              </span>
            </button>
          </div>

          {/* Join via Invite Code Panel */}
          <form
            onSubmit={handleJoinRoom}
            className="relative border border-[#22c55e]/45 bg-[#030b04]/95 p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#86efac]">
                {isEn ? '> JOIN_VIA_CODE' : '> الانضمام عبر كود'}
              </span>
              <Hash className="w-4 h-4 text-[#22c55e]" />
            </div>
            <div className="flex items-stretch gap-2">
              <input
                type="text"
                dir="ltr"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                placeholder="XXXX-XXXX"
                maxLength={14}
                data-testid="dark-chat-join-input"
                className="flex-1 min-w-0 min-h-[44px] px-3 bg-[#010502] border border-[#22c55e]/45 focus:border-[#4ade80] focus:outline-none text-sm font-bold tracking-[0.16em] text-[#86efac] placeholder:text-[#22c55e]/40 uppercase text-center"
              />
              <button
                type="submit"
                disabled={isJoining || !joinCodeInput.trim()}
                data-testid="dark-chat-join-btn"
                className="min-h-[44px] px-4 bg-[#07210c] hover:bg-[#0d3816] border border-[#22c55e]/65 text-[#86efac] text-xs font-black inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors disabled:opacity-45"
              >
                <LogIn className="w-4 h-4 text-[#4ade80]" />
                <span>{isJoining ? '...' : isEn ? 'JOIN' : 'دخول'}</span>
              </button>
            </div>
          </form>

          {/* Local Cached Channels List (0 Firestore reads) */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-[10.5px] text-[#22c55e]/85 px-0.5">
              <span>
                {isEn
                  ? `CACHED_CHANNELS (${cache.rooms.length})`
                  : `الغرف المحفوظة محلياً (${cache.rooms.length})`}
              </span>
              <span>LOCAL_CACHE</span>
            </div>

            {cache.rooms.length === 0 ? (
              <div className="border border-dashed border-[#22c55e]/30 bg-[#020703]/85 px-3 py-5 text-center text-[11px] text-[#4ade80]/65">
                {isEn
                  ? 'No active channels cached yet. Create a channel or enter an invite code.'
                  : 'لا توجد قنوات محفوظة حالياً. أنشئ غرفة جديدة أو انضم بكود دعوة.'}
              </div>
            ) : (
              <div className="space-y-2">
                {cache.rooms.map((room) => (
                  <div
                    key={room.roomId}
                    className="border border-[#22c55e]/35 bg-[#030b04]/95 hover:border-[#4ade80]/65 transition-colors flex items-stretch"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setErrorBanner(null);
                        setActiveRoomId(room.roomId);
                      }}
                      data-testid={`dark-chat-room-item-${room.code}`}
                      className="flex-1 min-w-0 min-h-[54px] px-3 py-2 text-start flex flex-col justify-center gap-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          dir="ltr"
                          className="text-xs font-black tracking-[0.14em] text-[#86efac]"
                        >
                          [{formatDarkChatCode(room.code)}]
                        </span>
                        <span dir="ltr" className="text-[10px] text-[#22c55e]/85">
                          {room.alias}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-[#4ade80]/75 truncate">
                        {room.lastMessagePreview ||
                          (isEn ? 'Encrypted channel ready' : 'قناة مشفرة جاهزة للاتصال')}
                      </p>
                    </button>

                    <div className="flex items-center border-s border-[#22c55e]/25">
                      <button
                        type="button"
                        onClick={() => handleCopyInviteCode(room.roomId, room.code)}
                        className="min-h-[54px] min-w-[42px] flex items-center justify-center hover:bg-[#071f0c] text-[#4ade80] transition-colors"
                        title={isEn ? 'Copy code' : 'نسخ الكود'}
                        aria-label={isEn ? 'Copy code' : 'نسخ الكود'}
                      >
                        {copiedCodeRoomId === room.roomId ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveLocalRoom(room.roomId)}
                        className="min-h-[54px] min-w-[42px] flex items-center justify-center hover:bg-[#2a0707] text-[#ef4444]/80 hover:text-[#fca5a5] border-s border-[#22c55e]/20 transition-colors"
                        title={isEn ? 'Remove from local cache' : 'حذف من السجل المحلي'}
                        aria-label={isEn ? 'Remove from local cache' : 'حذف من السجل المحلي'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Active Encrypted Chat View */
        <div className="relative z-10 flex-1 min-h-0 flex flex-col">
          {/* Invite Code Share Strip */}
          <div className="shrink-0 px-3 py-1.5 border-b border-[#22c55e]/25 bg-[#020803]/95 flex items-center justify-between gap-2 text-[10.5px]">
            <span className="text-[#4ade80]/80 truncate">
              {isEn ? 'INVITE_KEY:' : 'كود الدعوة السري:'}{' '}
              <strong dir="ltr" data-testid="dark-chat-room-code" className="text-[#86efac] tracking-widest">
                {formatDarkChatCode(activeRoom.code)}
              </strong>
            </span>
            <span className="text-[#22c55e]/75 shrink-0">
              {isEn ? 'NO READ RECEIPTS' : 'بدون إشعار قراءة'}
            </span>
          </div>

          {/* Message Feed */}
          <div
            data-testid="dark-chat-messages"
            className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-2.5 select-text"
          >
            {activeMessages.length === 0 ? (
              <div className="border border-dashed border-[#22c55e]/30 bg-[#030b04]/80 px-3 py-6 text-center text-[11px] text-[#4ade80]/70">
                {isEn
                  ? 'Encrypted stream open. Send the first transmission.'
                  : 'القناة المشفرة مفتوحة. أرسل أول رسالة مشفرة الآن.'}
              </div>
            ) : (
              activeMessages.map((msg) => {
                if (msg.kind === 'system') {
                  return (
                    <div
                      key={msg.id}
                      data-testid="dark-chat-system-msg"
                      className="py-1.5 px-2.5 border border-[#22c55e]/30 bg-[#031006]/90 text-center text-[11px] font-bold text-[#86efac]"
                    >
                      <span>[:: {msg.text} ::]</span>
                    </div>
                  );
                }

                const isMine = msg.senderAlias === currentAlias;

                return (
                  <div
                    key={msg.id}
                    data-testid="dark-chat-user-msg"
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[86%] border px-3 py-2 space-y-1 ${
                        isMine
                          ? 'border-[#4ade80]/60 bg-[#07200c]/95 text-[#dcfce7]'
                          : 'border-[#22c55e]/35 bg-[#030d05]/95 text-[#86efac]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 text-[10px] border-b border-[#22c55e]/20 pb-1">
                        <span dir="ltr" className="font-black text-[#4ade80] tracking-wider">
                          {msg.senderAlias}
                        </span>
                        <span dir="ltr" className="text-[#22c55e]/75">
                          {formatTimeOnly(msg.createdAt)}
                        </span>
                      </div>
                      <p className="text-[12.5px] leading-relaxed whitespace-pre-wrap break-words">
                        {msg.text}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Bottom Message Composer */}
          <form
            onSubmit={handleSendMessage}
            className="shrink-0 p-2.5 pb-[max(10px,env(safe-area-inset-bottom))] border-t border-[#22c55e]/35 bg-[#030a04]/95 flex items-center gap-2"
          >
            <input
              type="text"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder={isEn ? 'Type encrypted message...' : 'اكتب رسالة مشفرة...'}
              maxLength={500}
              data-testid="dark-chat-msg-input"
              className="flex-1 min-w-0 min-h-[44px] px-3 bg-[#010502] border border-[#22c55e]/45 focus:border-[#4ade80] focus:outline-none text-xs text-[#dcfce7] placeholder:text-[#22c55e]/45"
            />
            <button
              type="submit"
              disabled={isSending || !messageInput.trim()}
              data-testid="dark-chat-send-btn"
              className="min-h-[44px] min-w-[44px] px-3 bg-[#16a34a]/30 hover:bg-[#16a34a]/45 border border-[#4ade80]/70 text-[#dcfce7] text-xs font-black inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors disabled:opacity-40"
              aria-label={isEn ? 'Send' : 'إرسال'}
            >
              <Send className="w-4 h-4 text-[#4ade80]" />
              <span>{isEn ? 'SEND' : 'إرسال'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
