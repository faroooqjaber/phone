import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirestoreOfflineError, isFirestoreQuotaError } from '../firebase';
import { DarkChatMessage, DarkChatRoom } from '../types/mdt';

const CACHE_KEY_PREFIX = 'mdt_dark_chat_cache_v1_';
const MAX_CACHED_MESSAGES_PER_ROOM = 20;
const MAX_CACHED_ROOMS = 24;

const ALIAS_PREFIXES = [
  'NODE',
  'GHOST',
  'CIPHER',
  'PHANTOM',
  'PROXY',
  'VECTOR',
  'SHADOW',
  'ROOT',
  'SPECTER',
  'SIGNAL',
  'VERTEX',
  'VOID',
] as const;

const CODE_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface DarkChatLocalRoomEntry {
  roomId: string;
  code: string;
  alias: string;
  joinedAt: string;
  lastActivityAt: string;
  lastMessagePreview?: string;
}

export interface DarkChatLocalCache {
  defaultAlias: string;
  rooms: DarkChatLocalRoomEntry[];
  messagesByRoom: Record<string, DarkChatMessage[]>;
}

export function generateDarkChatAlias(): string {
  const prefix = ALIAS_PREFIXES[Math.floor(Math.random() * ALIAS_PREFIXES.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${num}`;
}

export function normalizeDarkChatCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
}

export function formatDarkChatCode(code: string): string {
  const clean = normalizeDarkChatCode(code);
  if (clean.length === 8) {
    return `${clean.slice(0, 4)}-${clean.slice(4)}`;
  }
  return clean;
}

export function buildDarkChatRoomId(code: string): string {
  return `dc_${normalizeDarkChatCode(code)}`;
}

function generateInviteCode(length = 8): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += CODE_CHARSET[Math.floor(Math.random() * CODE_CHARSET.length)];
  }
  return out;
}

function generateDarkChatId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function getCacheStorageKey(scopeKey: string): string {
  const safeScope = scopeKey.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'anon';
  return `${CACHE_KEY_PREFIX}${safeScope}`;
}

export function loadDarkChatLocalCache(scopeKey: string): DarkChatLocalCache {
  const storageKey = getCacheStorageKey(scopeKey);
  if (typeof window === 'undefined') {
    return {
      defaultAlias: generateDarkChatAlias(),
      rooms: [],
      messagesByRoom: {},
    };
  }
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      const initial: DarkChatLocalCache = {
        defaultAlias: generateDarkChatAlias(),
        rooms: [],
        messagesByRoom: {},
      };
      window.localStorage.setItem(storageKey, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<DarkChatLocalCache>;
    const defaultAlias =
      typeof parsed.defaultAlias === 'string' && parsed.defaultAlias.trim().length >= 2
        ? parsed.defaultAlias.trim().slice(0, 32)
        : generateDarkChatAlias();
    const rooms = Array.isArray(parsed.rooms)
      ? parsed.rooms
          .filter(
            (r): r is DarkChatLocalRoomEntry =>
              Boolean(r) &&
              typeof r.roomId === 'string' &&
              typeof r.code === 'string' &&
              typeof r.alias === 'string'
          )
          .slice(0, MAX_CACHED_ROOMS)
      : [];
    const rawMsgs = parsed.messagesByRoom && typeof parsed.messagesByRoom === 'object' ? parsed.messagesByRoom : {};
    const messagesByRoom: Record<string, DarkChatMessage[]> = {};
    for (const [rId, msgs] of Object.entries(rawMsgs)) {
      if (Array.isArray(msgs)) {
        messagesByRoom[rId] = msgs
          .filter(
            (m): m is DarkChatMessage =>
              Boolean(m) &&
              typeof m.id === 'string' &&
              typeof m.roomId === 'string' &&
              typeof m.senderAlias === 'string' &&
              typeof m.text === 'string'
          )
          .slice(-MAX_CACHED_MESSAGES_PER_ROOM);
      }
    }
    return { defaultAlias, rooms, messagesByRoom };
  } catch {
    return {
      defaultAlias: generateDarkChatAlias(),
      rooms: [],
      messagesByRoom: {},
    };
  }
}

export function saveDarkChatLocalCache(scopeKey: string, cache: DarkChatLocalCache): void {
  if (typeof window === 'undefined') return;
  try {
    const trimmedMessages: Record<string, DarkChatMessage[]> = {};
    for (const room of cache.rooms.slice(0, MAX_CACHED_ROOMS)) {
      const msgs = cache.messagesByRoom[room.roomId];
      if (Array.isArray(msgs)) {
        trimmedMessages[room.roomId] = msgs.slice(-MAX_CACHED_MESSAGES_PER_ROOM);
      }
    }
    const payload: DarkChatLocalCache = {
      defaultAlias: cache.defaultAlias,
      rooms: cache.rooms.slice(0, MAX_CACHED_ROOMS),
      messagesByRoom: trimmedMessages,
    };
    window.localStorage.setItem(getCacheStorageKey(scopeKey), JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clampDarkChatText(val: string, maxLen = 500): string {
  return val.trim().slice(0, maxLen);
}

export interface CreateDarkChatRoomResult {
  ok: boolean;
  room?: DarkChatRoom;
  initialMessage?: DarkChatMessage;
  error?: 'quota' | 'offline' | 'failed';
}

export async function createDarkChatRoom(creatorAlias: string): Promise<CreateDarkChatRoomResult> {
  const safeAlias = clampDarkChatText(creatorAlias, 32) || generateDarkChatAlias();
  const now = new Date().toISOString();

  for (let attempt = 0; attempt < 4; attempt++) {
    const code = generateInviteCode(8);
    const roomId = buildDarkChatRoomId(code);
    const roomRef = doc(db, 'darkChatRooms', roomId);

    try {
      const existing = await getDoc(roomRef);
      if (existing.exists()) continue;

      const roomPayload: DarkChatRoom = {
        id: roomId,
        code,
        createdByAlias: safeAlias,
        createdAt: now,
        lastActivityAt: now,
      };
      await setDoc(roomRef, roomPayload);

      const sysMsgId = generateDarkChatId('dcm');
      const sysMessage: DarkChatMessage = {
        id: sysMsgId,
        roomId,
        senderAlias: 'SYSTEM',
        kind: 'system',
        text: 'تم تأسيس قناة اتصال مشفرة جديدة',
        createdAt: now,
      };
      await setDoc(doc(db, 'darkChatRooms', roomId, 'messages', sysMsgId), sysMessage);

      return { ok: true, room: roomPayload, initialMessage: sysMessage };
    } catch (error) {
      if (isFirestoreQuotaError(error)) {
        return { ok: false, error: 'quota' };
      }
      if (isFirestoreOfflineError(error)) {
        return { ok: false, error: 'offline' };
      }
      if (attempt === 3) {
        return { ok: false, error: 'failed' };
      }
    }
  }
  return { ok: false, error: 'failed' };
}

export interface JoinDarkChatRoomResult {
  ok: boolean;
  room?: DarkChatRoom;
  joinMessage?: DarkChatMessage;
  error?: 'invalid_format' | 'not_found' | 'quota' | 'offline' | 'failed';
}

export async function joinDarkChatRoomByCode(
  rawCode: string,
  _joinerAlias: string,
  postJoinNotice = true
): Promise<JoinDarkChatRoomResult> {
  const normalizedCode = normalizeDarkChatCode(rawCode);
  if (!/^[A-Z0-9]{6,12}$/.test(normalizedCode)) {
    return { ok: false, error: 'invalid_format' };
  }

  const roomId = buildDarkChatRoomId(normalizedCode);
  const roomRef = doc(db, 'darkChatRooms', roomId);

  try {
    const snap = await getDoc(roomRef);
    if (!snap.exists()) {
      return { ok: false, error: 'not_found' };
    }
    const raw = snap.data() as Partial<DarkChatRoom>;
    const room: DarkChatRoom = {
      id: typeof raw.id === 'string' ? raw.id : roomId,
      code: typeof raw.code === 'string' ? raw.code : normalizedCode,
      createdByAlias: typeof raw.createdByAlias === 'string' ? raw.createdByAlias : 'NODE-000',
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      lastActivityAt: typeof raw.lastActivityAt === 'string' ? raw.lastActivityAt : new Date().toISOString(),
    };

    let joinMessage: DarkChatMessage | undefined;
    if (postJoinNotice) {
      const now = new Date().toISOString();
      const msgId = generateDarkChatId('dcm');
      joinMessage = {
        id: msgId,
        roomId,
        senderAlias: 'SYSTEM',
        kind: 'system',
        text: 'لقد انضم مستخدم للمجموعة',
        createdAt: now,
      };
      await setDoc(doc(db, 'darkChatRooms', roomId, 'messages', msgId), joinMessage);
      updateDoc(roomRef, { lastActivityAt: now }).catch(() => {
        // non-fatal metadata update
      });
    }

    return { ok: true, room, joinMessage };
  } catch (error) {
    if (isFirestoreQuotaError(error)) {
      return { ok: false, error: 'quota' };
    }
    if (isFirestoreOfflineError(error)) {
      return { ok: false, error: 'offline' };
    }
    return { ok: false, error: 'failed' };
  }
}

export async function sendDarkChatMessage(
  roomId: string,
  senderAlias: string,
  rawText: string
): Promise<{ ok: boolean; message?: DarkChatMessage; error?: 'empty' | 'quota' | 'offline' | 'failed' }> {
  const text = clampDarkChatText(rawText, 500);
  if (!text) {
    return { ok: false, error: 'empty' };
  }
  const safeAlias = clampDarkChatText(senderAlias, 32) || generateDarkChatAlias();
  const now = new Date().toISOString();
  const msgId = generateDarkChatId('dcm');
  const payload: DarkChatMessage = {
    id: msgId,
    roomId,
    senderAlias: safeAlias,
    kind: 'user',
    text,
    createdAt: now,
  };

  try {
    await setDoc(doc(db, 'darkChatRooms', roomId, 'messages', msgId), payload);
    updateDoc(doc(db, 'darkChatRooms', roomId), { lastActivityAt: now }).catch(() => {
      // non-fatal timestamp bump
    });
    return { ok: true, message: payload };
  } catch (error) {
    if (isFirestoreQuotaError(error)) {
      return { ok: false, error: 'quota' };
    }
    if (isFirestoreOfflineError(error)) {
      return { ok: false, error: 'offline' };
    }
    return { ok: false, error: 'failed' };
  }
}

export function subscribeToDarkChatMessages(
  roomId: string,
  onMessages: (messages: DarkChatMessage[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(
    collection(db, 'darkChatRooms', roomId, 'messages'),
    orderBy('createdAt', 'desc'),
    limit(MAX_CACHED_MESSAGES_PER_ROOM)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: DarkChatMessage[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data() as Partial<DarkChatMessage>;
        if (typeof d.text === 'string' && typeof d.senderAlias === 'string') {
          items.push({
            id: typeof d.id === 'string' ? d.id : docSnap.id,
            roomId: typeof d.roomId === 'string' ? d.roomId : roomId,
            senderAlias: d.senderAlias,
            kind: d.kind === 'system' ? 'system' : 'user',
            text: d.text,
            createdAt: typeof d.createdAt === 'string' ? d.createdAt : new Date().toISOString(),
          });
        }
      });
      items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      onMessages(items);
    },
    (error) => {
      onError?.(error);
    }
  );
}
