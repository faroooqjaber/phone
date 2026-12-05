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
} from 'lucide-react';
import { ChatMessage, Citizen } from '../../types/mdt';
import { formatTimeOnly, getCitizenFullName, getConversationId } from '../../utils/mdtHelpers';
import { AvatarBadge } from './AvatarBadge';

interface PhoneMessagesAppProps {
  currentCitizen: Citizen | null;
  citizens: Citizen[];
  messages: ChatMessage[];
  onBack: () => void;
  onSendMessage: (receiverCitizenId: string, text: string) => void;
  onDeleteMessage?: (messageId: string) => void;
  onOpenTikbookVideo?: (videoId: string) => void;
}

const TIKBOOK_SHARE_PREFIX = '#tikbook:';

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

export const PhoneMessagesApp: React.FC<PhoneMessagesAppProps> = ({
  currentCitizen,
  citizens,
  messages,
  onBack,
  onSendMessage,
  onDeleteMessage,
  onOpenTikbookVideo,
}) => {
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
  const [showNewChatPicker, setShowNewChatPicker] = useState(false);
  const [directorySearch, setDirectorySearch] = useState('');
  const [draft, setDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const otherCitizens = useMemo(
    () => citizens.filter((c) => c.id !== currentCitizen?.id),
    [citizens, currentCitizen]
  );

  // Group conversations by peer citizen ID
  const conversations = useMemo(() => {
    if (!currentCitizen) return [];
    const peerMap = new Map<string, { peer: Citizen; lastMessage: ChatMessage }>();
    const sorted = [...messages].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    for (const msg of sorted) {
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
    return Array.from(peerMap.values());
  }, [messages, citizens, currentCitizen]);

  const activePeer = useMemo(
    () => citizens.find((c) => c.id === selectedPeerId) ?? null,
    [citizens, selectedPeerId]
  );

  const threadMessages = useMemo(() => {
    if (!currentCitizen || !activePeer) return [];
    const convId = getConversationId(currentCitizen.id, activePeer.id);
    return [...messages]
      .filter((m) => m.conversationId === convId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, [messages, currentCitizen, activePeer]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadMessages.length, selectedPeerId]);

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

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeer || !draft.trim()) return;
    onSendMessage(activePeer.id, draft.trim());
    setDraft('');
  };

  if (!currentCitizen) {
    return (
      <div className="flex-1 flex flex-col bg-[#0B0F19]">
        <div className="px-4 py-3 bg-[#111827] border-b border-slate-800 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#0B0F19] border border-slate-800 text-slate-300"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <h2 className="text-sm font-bold text-white">المحادثات</h2>
        </div>
        <div className="flex-1 flex items-center justify-center p-6 text-center text-xs text-slate-400">
          يتطلب تطبيق المحادثات تسجيل الدخول بحساب مواطن.
        </div>
      </div>
    );
  }

  // Thread Chat View
  if (activePeer) {
    return (
      <div className="flex-1 flex flex-col overflow-hidden bg-[#0B0F19]">
        <div className="px-4 py-3 bg-[#111827] border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedPeerId(null)}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#0B0F19] border border-slate-800 text-slate-300 hover:text-white shrink-0"
              aria-label="قائمة المحادثات"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <AvatarBadge
              avatarUrl={activePeer.avatarUrl}
              name={getCitizenFullName(activePeer)}
              sizeClass="w-9 h-9"
              textClass="text-[10px]"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {getCitizenFullName(activePeer)}
              </p>
              <p className="text-[10px] font-mono-tabular text-sky-400">
                #{activePeer.nationalId} · {activePeer.province}
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
          {threadMessages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-center text-xs text-slate-500 px-6">
              ابدأ المحادثة مع {getCitizenFullName(activePeer)} — الرسائل متزامنة لحظياً.
            </div>
          ) : (
            threadMessages.map((msg) => {
              const isMine = msg.senderId === currentCitizen.id;
              const isDeleted = Boolean(msg.isDeleted);
              const sharedTikbook = !isDeleted ? parseTikbookShare(msg.text) : null;
              const confirmingDelete = confirmDeleteId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-start' : 'items-end'}`}
                >
                  {isDeleted ? (
                    <div
                      className={`max-w-[84%] px-3.5 py-2 rounded-2xl border border-dashed text-[11px] flex items-center gap-1.5 italic ${
                        isMine
                          ? 'bg-slate-900/75 border-slate-700/80 text-slate-400 rounded-tr-sm'
                          : 'bg-[#111827]/70 border-slate-800 text-slate-400 rounded-tl-sm'
                      }`}
                    >
                      <Ban className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>
                        {isMine
                          ? 'قام بحذف رسالته'
                          : `قام ${msg.deletedBy || msg.senderName} بحذف رسالته`}
                      </span>
                    </div>
                  ) : sharedTikbook ? (
                    <div
                      className={`max-w-[84%] p-3 rounded-2xl border space-y-2 ${
                        isMine
                          ? 'bg-gradient-to-br from-pink-950/90 to-[#111827] border-pink-500/40'
                          : 'bg-[#111827] border-pink-500/35'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-[11px] font-bold text-pink-300">
                        <Clapperboard className="w-3.5 h-3.5 shrink-0" />
                        <span>مقطع من التيك بوك</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-black/50 border border-white/10 space-y-1">
                        <p className="text-[11px] font-bold text-white">
                          {sharedTikbook.authorName}
                        </p>
                        <p className="text-[11px] text-slate-300 line-clamp-2">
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
                    </div>
                  ) : (
                    <div
                      className={`max-w-[82%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed ${
                        isMine
                          ? 'bg-sky-600 text-white rounded-tr-sm'
                          : 'bg-[#111827] border border-slate-800 text-slate-100 rounded-tl-sm'
                      }`}
                    >
                      <p className="break-words">{msg.text}</p>
                    </div>
                  )}

                  <div className="flex items-center gap-2 mt-0.5 px-1">
                    <span className="text-[10px] font-mono-tabular text-slate-500">
                      {formatTimeOnly(msg.createdAt)}
                    </span>
                    {isMine && !isDeleted && onDeleteMessage && (
                      confirmingDelete ? (
                        <span className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteMessage(msg.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-1.5 py-0.5 rounded bg-red-600 hover:bg-red-500 text-[10px] font-bold text-white"
                          >
                            تأكيد الحذف
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300 hover:text-white"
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
                      )
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={handleSend}
          className="p-2.5 bg-[#111827] border-t border-slate-800 flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="اكتب رسالتك..."
            className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white transition-colors"
            aria-label="إرسال"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    );
  }

  // Conversations List & New Chat Directory
  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#0B0F19] relative">
      <div className="px-4 py-3 bg-[#111827] border-b border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#0B0F19] border border-slate-800 text-slate-300 hover:text-white"
            aria-label="رجوع"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-sky-500/15 text-sky-400">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">المحادثات</h2>
              <p className="text-[10px] text-slate-400">رسائل المواطنين الفورية</p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setDirectorySearch('');
            setShowNewChatPicker(true);
          }}
          className="min-h-[38px] px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white inline-flex items-center gap-1"
        >
          <Plus className="w-4 h-4" />
          <span>جديد</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
        {conversations.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <MessageSquare className="w-10 h-10 text-slate-600 mx-auto" />
            <p className="text-xs text-slate-400">لا توجد محادثات نشطة حالياً.</p>
            <button
              type="button"
              onClick={() => setShowNewChatPicker(true)}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white"
            >
              ابدأ محادثة مع مواطن
            </button>
          </div>
        ) : (
          conversations.map(({ peer, lastMessage }) => {
            const isDeletedLast = Boolean(lastMessage.isDeleted);
            const shared = !isDeletedLast ? parseTikbookShare(lastMessage.text) : null;
            const previewText = isDeletedLast
              ? 'قام بحذف رسالته'
              : shared
                ? 'شارك مقطع فيديو من التيك بوك'
                : lastMessage.text;
            return (
              <button
                key={peer.id}
                type="button"
                onClick={() => setSelectedPeerId(peer.id)}
                className="w-full p-3.5 text-right hover:bg-[#111827] transition-colors flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarBadge
                    avatarUrl={peer.avatarUrl}
                    name={getCitizenFullName(peer)}
                    sizeClass="w-10 h-10"
                    textClass="text-xs"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-white truncate">
                        {getCitizenFullName(peer)}
                      </p>
                      <span className="text-[10px] font-mono-tabular text-slate-400">
                        #{peer.nationalId}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] truncate mt-0.5 ${
                        isDeletedLast ? 'italic text-slate-500' : 'text-slate-400'
                      }`}
                    >
                      {!isDeletedLast && lastMessage.senderId === currentCitizen.id ? 'أنت: ' : ''}
                      {previewText}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono-tabular text-slate-500 shrink-0">
                  {formatTimeOnly(lastMessage.createdAt)}
                </span>
              </button>
            );
          })
        )}
      </div>

      {/* Citizens Directory Picker Overlay */}
      {showNewChatPicker && (
        <div className="absolute inset-0 z-20 bg-[#0B0F19] flex flex-col">
          <div className="px-4 py-3 bg-[#111827] border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-xs font-bold text-white">
              دليل المواطنين المسجلين ({otherCitizens.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowNewChatPicker(false)}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-3 border-b border-slate-800">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={directorySearch}
                onChange={(e) => setDirectorySearch(e.target.value)}
                placeholder="ابحث بالاسم أو الرقم الوطني..."
                className="w-full min-h-[42px] pr-9 pl-3 py-2 rounded-xl bg-[#111827] border border-slate-800 text-xs text-white"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
            {filteredDirectory.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedPeerId(c.id);
                  setShowNewChatPicker(false);
                }}
                className="w-full p-3.5 text-right hover:bg-[#111827] flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <AvatarBadge
                    avatarUrl={c.avatarUrl}
                    name={getCitizenFullName(c)}
                    sizeClass="w-8 h-8"
                    textClass="text-[10px]"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {getCitizenFullName(c)}
                    </p>
                    <p className="text-[11px] text-slate-400">{c.province}</p>
                  </div>
                </div>
                <span className="text-xs font-mono-tabular font-bold text-sky-400 shrink-0">
                  #{c.nationalId}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
