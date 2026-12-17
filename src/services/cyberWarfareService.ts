import { doc, getDoc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import {
  CyberChatMessage,
  CyberPresenceMap,
  CyberRole,
  CyberWarfareState,
  HackerLocationNode,
} from '../types/cyber';
import { CitizenNote } from '../types/mdt';
import {
  createDefaultHackerLocations,
  createFreshCyberSystems,
  createInitialCyberWarfareState,
} from '../utils/arabicCyberLang';

export const CYBER_WARFARE_DOC_ID = 'sys_cyber_warfare_state';
export const CYBER_CHAT_DOC_ID = 'sys_cyber_chat_state';
const WARFARE_LOCAL_KEY = 'mdt_cyber_warfare_cache_v1';
const CHAT_LOCAL_KEY = 'mdt_cyber_chat_cache_v1';

export function isCyberInternalNoteId(id?: string): boolean {
  return Boolean(id && id.startsWith('sys_cyber_'));
}

function loadLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveLocalJson(key: string, data: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function normalizeWarfareState(
  raw: CyberWarfareState | null | undefined
): CyberWarfareState {
  if (!raw || !raw.systems || !Array.isArray(raw.hackerLocations)) {
    return createInitialCyberWarfareState();
  }
  return {
    ...raw,
    presence: raw.presence ?? {},
    activeHunt: raw.activeHunt ?? null,
    compromisedHackerAccountIds: raw.compromisedHackerAccountIds ?? [],
    policeLockoutUntil: Number(raw.policeLockoutUntil) || 0,
    hackerLockoutUntil: Number(raw.hackerLockoutUntil) || 0,
  };
}

export function loadCachedCyberWarfareState(): CyberWarfareState {
  const cached = loadLocalJson<CyberWarfareState | null>(WARFARE_LOCAL_KEY, null);
  const normalized = normalizeWarfareState(cached);
  if (!cached || !cached.systems) {
    saveLocalJson(WARFARE_LOCAL_KEY, normalized);
  }
  return normalized;
}

export function loadCachedCyberChatMessages(): CyberChatMessage[] {
  const cached = loadLocalJson<CyberChatMessage[]>(CHAT_LOCAL_KEY, []);
  if (Array.isArray(cached) && cached.length > 0) return cached;
  return [
    {
      id: 'cmsg-boot-1',
      senderAlias: 'ANONYMOUS_CORE',
      senderRole: 'hacker',
      text: 'GRID_BLACKOUT_INITIALIZED // تم فصل الكهرباء وأنظمة الـ MDT الـ 6 بنجاح.',
      createdAt: new Date().toISOString(),
      systemEvent: true,
    },
  ];
}

function buildCitizenNoteEnvelope(
  docId: string,
  title: string,
  jsonContent: string
): CitizenNote {
  const safeContent = jsonContent.slice(0, 4950);
  const nowIso = new Date().toISOString();
  return {
    id: docId,
    ownerId: 'system',
    ownerType: 'admin',
    title: title.slice(0, 110),
    content: safeContent,
    colorTag: 'slate',
    isPinned: false,
    checklist: [],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

async function upsertCyberNoteDoc(
  docId: string,
  title: string,
  jsonContent: string
): Promise<void> {
  const envelope = buildCitizenNoteEnvelope(docId, title, jsonContent);
  const docRef = doc(db, 'citizenNotes', docId);
  try {
    await updateDoc(docRef, {
      title: envelope.title,
      content: envelope.content,
      updatedAt: envelope.updatedAt,
    });
  } catch {
    await setDoc(docRef, envelope);
  }
}

function serializeCompactLocations(locs: HackerLocationNode[]): HackerLocationNode[] {
  return locs.slice(0, 10).map((l) => ({
    id: String(l.id).slice(0, 28),
    hackerName: String(l.hackerName).slice(0, 38),
    ip: String(l.ip).slice(0, 22),
    username: String(l.username).slice(0, 24),
    password: String(l.password).slice(0, 24),
    raidNote: String(l.raidNote ?? '').slice(0, 72),
    role: l.role,
    x: Math.round(Number(l.x) * 10) / 10,
    y: Math.round(Number(l.y) * 10) / 10,
    compromised: Boolean(l.compromised),
    compromisedBy: l.compromisedBy ? String(l.compromisedBy).slice(0, 20) : undefined,
    discoveredOnMap: Boolean(l.discoveredOnMap),
  }));
}

function serializeCompactPresence(
  presence: CyberPresenceMap | undefined
): CyberPresenceMap {
  if (!presence) return {};
  const next: CyberPresenceMap = {};
  if (presence.police) {
    next.police = {
      alias: String(presence.police.alias).slice(0, 24),
      locationId: String(presence.police.locationId).slice(0, 28),
      lastSeenAt: Number(presence.police.lastSeenAt) || 0,
    };
  }
  if (presence.hacker) {
    next.hacker = {
      alias: String(presence.hacker.alias).slice(0, 24),
      locationId: String(presence.hacker.locationId).slice(0, 28),
      lastSeenAt: Number(presence.hacker.lastSeenAt) || 0,
    };
  }
  return next;
}

export function serializeWarfareStateForCloud(state: CyberWarfareState): string {
  const compactPayload: CyberWarfareState = {
    version: state.version ?? 2,
    attackId: String(state.attackId).slice(0, 32),
    startedAt: state.startedAt,
    hackerLocations: serializeCompactLocations(state.hackerLocations),
    systems: state.systems,
    policeLockoutUntil: state.policeLockoutUntil || 0,
    hackerLockoutUntil: state.hackerLockoutUntil || 0,
    compromisedHackerAccountIds: (state.compromisedHackerAccountIds ?? []).slice(0, 12),
    activeIpBattle: null,
    activeHunt: state.activeHunt
      ? {
          ...state.activeHunt,
          targetName: String(state.activeHunt.targetName).slice(0, 38),
          lastActionBy: state.activeHunt.lastActionBy
            ? String(state.activeHunt.lastActionBy).slice(0, 24)
            : undefined,
        }
      : null,
    presence: serializeCompactPresence(state.presence),
    lastEventNotice: state.lastEventNotice ? state.lastEventNotice.slice(0, 100) : '',
    updatedAt: state.updatedAt,
  };
  let serialized = JSON.stringify(compactPayload);
  if (serialized.length > 4850 && compactPayload.hackerLocations.length > 5) {
    compactPayload.hackerLocations = compactPayload.hackerLocations.slice(0, 5);
    serialized = JSON.stringify(compactPayload);
  }
  return serialized;
}

export async function fetchCyberWarfareStateOnce(): Promise<CyberWarfareState> {
  const fallback = loadCachedCyberWarfareState();
  try {
    const snap = await getDoc(doc(db, 'citizenNotes', CYBER_WARFARE_DOC_ID));
    if (snap.exists()) {
      const note = snap.data() as CitizenNote;
      if (note?.content) {
        const parsed = normalizeWarfareState(JSON.parse(note.content) as CyberWarfareState);
        saveLocalJson(WARFARE_LOCAL_KEY, parsed);
        return parsed;
      }
    }
  } catch {
    // offline or fallback to local cache
  }
  return fallback;
}

export async function saveCyberWarfareState(state: CyberWarfareState): Promise<void> {
  const stamped = normalizeWarfareState({
    ...state,
    updatedAt: new Date().toISOString(),
  });
  saveLocalJson(WARFARE_LOCAL_KEY, stamped);
  try {
    const serialized = serializeWarfareStateForCloud(stamped);
    await upsertCyberNoteDoc(CYBER_WARFARE_DOC_ID, 'SYS_CYBER_WARFARE_STATE', serialized);
  } catch {
    // local state already saved; never break gameplay if offline
  }
}

export async function announceCyberPresence(
  role: CyberRole,
  alias: string,
  locationId: string
): Promise<CyberWarfareState> {
  const current = await fetchCyberWarfareStateOnce();
  if (role !== 'police' && role !== 'hacker') return current;

  const nowMs = Date.now();
  const next: CyberWarfareState = {
    ...current,
    presence: {
      ...(current.presence ?? {}),
      [role]: {
        alias: alias.slice(0, 24),
        locationId,
        lastSeenAt: nowMs,
      },
    },
    updatedAt: new Date(nowMs).toISOString(),
  };
  await saveCyberWarfareState(next);
  return next;
}

export async function clearCyberPresence(
  role: CyberRole,
  locationId: string
): Promise<void> {
  if (role !== 'police' && role !== 'hacker') return;
  const current = loadCachedCyberWarfareState();
  const existing = current.presence?.[role];
  if (!existing || existing.locationId !== locationId) return;

  const nextPresence: CyberPresenceMap = { ...(current.presence ?? {}) };
  delete nextPresence[role];

  const next: CyberWarfareState = {
    ...current,
    presence: nextPresence,
    updatedAt: new Date().toISOString(),
  };
  await saveCyberWarfareState(next);
}

export async function resetCyberAttackPreserveLocations(
  actorName: string
): Promise<CyberWarfareState> {
  const current = await fetchCyberWarfareStateOnce();
  const baseLocations =
    current.hackerLocations && current.hackerLocations.length > 0
      ? current.hackerLocations
      : createDefaultHackerLocations();

  const fresh = createInitialCyberWarfareState(baseLocations);
  fresh.lastEventNotice = `انطلق هجوم الشبكة المظلمة بإدارة ${actorName} — جميع الأنظمة الـ 6 متوقفة.`;
  await saveCyberWarfareState(fresh);

  const bootChat: CyberChatMessage[] = [
    {
      id: `cmsg-${Date.now()}`,
      senderAlias: 'ANONYMOUS_ROOT',
      senderRole: 'hacker',
      text: 'SYSTEM_BREACH_ACTIVE // تم عزل أنظمة MDT والكهرباء والهواتف والراديو.',
      createdAt: new Date().toISOString(),
      systemEvent: true,
    },
  ];
  await saveCyberChatMessages(bootChat);
  return fresh;
}

export async function saveCyberHackerLocations(
  locations: HackerLocationNode[]
): Promise<CyberWarfareState> {
  const current = await fetchCyberWarfareStateOnce();
  const next: CyberWarfareState = {
    ...current,
    hackerLocations: serializeCompactLocations(locations),
    systems: current.systems ?? createFreshCyberSystems(),
    updatedAt: new Date().toISOString(),
  };
  await saveCyberWarfareState(next);
  return next;
}

export async function saveCyberChatMessages(messages: CyberChatMessage[]): Promise<void> {
  let trimmed = messages.slice(-18).map((m) => ({
    ...m,
    senderAlias: m.senderAlias.slice(0, 32),
    text: m.text.slice(0, 180),
  }));
  while (JSON.stringify(trimmed).length > 4700 && trimmed.length > 1) {
    trimmed = trimmed.slice(1);
  }
  saveLocalJson(CHAT_LOCAL_KEY, trimmed);
  try {
    await upsertCyberNoteDoc(
      CYBER_CHAT_DOC_ID,
      'SYS_CYBER_CHAT_STATE',
      JSON.stringify(trimmed)
    );
  } catch {
    // keep local
  }
}

export async function appendCyberChatMessage(
  msg: Omit<CyberChatMessage, 'id' | 'createdAt'>
): Promise<CyberChatMessage[]> {
  const current = loadCachedCyberChatMessages();
  const nextMsg: CyberChatMessage = {
    ...msg,
    id: `cmsg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  const updated = [...current, nextMsg].slice(-18);
  await saveCyberChatMessages(updated);
  return updated;
}

export function subscribeToCyberWarfareLive(
  onWarfareState: (state: CyberWarfareState) => void,
  onChatMessages: (messages: CyberChatMessage[]) => void
): () => void {
  const unsubWarfare = onSnapshot(
    doc(db, 'citizenNotes', CYBER_WARFARE_DOC_ID),
    (snap) => {
      if (!snap.exists()) return;
      const note = snap.data() as CitizenNote;
      if (!note?.content) return;
      try {
        const parsed = normalizeWarfareState(JSON.parse(note.content) as CyberWarfareState);
        saveLocalJson(WARFARE_LOCAL_KEY, parsed);
        onWarfareState(parsed);
      } catch {
        // ignore parse errors
      }
    },
    () => {
      // silent fallback to local cache
    }
  );

  const unsubChat = onSnapshot(
    doc(db, 'citizenNotes', CYBER_CHAT_DOC_ID),
    (snap) => {
      if (!snap.exists()) return;
      const note = snap.data() as CitizenNote;
      if (!note?.content) return;
      try {
        const parsed = JSON.parse(note.content) as CyberChatMessage[];
        if (Array.isArray(parsed)) {
          saveLocalJson(CHAT_LOCAL_KEY, parsed);
          onChatMessages(parsed);
        }
      } catch {
        // ignore parse errors
      }
    },
    () => {
      // silent fallback to local cache
    }
  );

  return () => {
    unsubWarfare();
    unsubChat();
  };
}
