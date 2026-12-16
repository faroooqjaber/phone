import { OperationLog, TikbookLiveMessage, TikbookLiveStream } from '../types/mdt';

export const LIVE_STREAM_TTL_MS = 20 * 60 * 1000;
export const COLLECTION_CACHE_TTL_MS = 60 * 1000;

const TOMBSTONES_STORAGE_KEY = 'mdt_ended_live_tombstones_v1';
const PENDING_CLEANUP_STORAGE_KEY = 'mdt_pending_firestore_cleanup_v1';
const DOMAIN_CACHE_TS_STORAGE_KEY = 'mdt_domain_cache_ts_v1';
const TOMBSTONE_RETENTION_MS = 24 * 60 * 60 * 1000;

export interface LiveStreamTombstone {
  streamId: string;
  reason: 'owner_ended' | 'admin_stopped' | 'pk_merged' | 'expired';
  endedAt: string;
  recordedAt: number;
}

export type PendingCleanupTask =
  | {
      id: string;
      kind: 'end_live_stream';
      streamId: string;
      reason: 'owner_ended' | 'admin_stopped';
      endedAt: string;
      sysMsg?: TikbookLiveMessage;
      log?: OperationLog;
      pkCleanup?: {
        partnerStreamId?: string;
        winner?: 'host' | 'opponent' | 'draw';
        clearTargetStreamId?: string;
        clearFromStreamId?: string;
      };
      createdAt: number;
      attempts: number;
    }
  | {
      id: string;
      kind: 'remove_live_viewer';
      viewerId: string;
      createdAt: number;
      attempts: number;
    };

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore localStorage quota/private mode errors
  }
}

function parseMs(iso?: string): number {
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function getTikbookLiveLastActivityMs(stream: Partial<TikbookLiveStream>): number {
  return Math.max(
    parseMs(stream.currentSpeechAt),
    parseMs(stream.pkOpponentSpeechAt),
    parseMs(stream.pkStartedAt),
    parseMs(stream.startedAt)
  );
}

function loadTombstonesMap(): Record<string, LiveStreamTombstone> {
  const raw = safeReadJson<Record<string, LiveStreamTombstone>>(TOMBSTONES_STORAGE_KEY, {});
  const now = Date.now();
  const pruned: Record<string, LiveStreamTombstone> = {};
  let changed = false;
  for (const [id, entry] of Object.entries(raw)) {
    if (entry && typeof entry.recordedAt === 'number' && now - entry.recordedAt <= TOMBSTONE_RETENTION_MS) {
      pruned[id] = entry;
    } else {
      changed = true;
    }
  }
  if (changed) {
    safeWriteJson(TOMBSTONES_STORAGE_KEY, pruned);
  }
  return pruned;
}

export function markLiveStreamTombstoned(
  streamId: string,
  reason: LiveStreamTombstone['reason'],
  endedAt = new Date().toISOString()
): void {
  const cleanId = (streamId ?? '').trim();
  if (!cleanId) return;
  const map = loadTombstonesMap();
  map[cleanId] = {
    streamId: cleanId,
    reason,
    endedAt,
    recordedAt: Date.now(),
  };
  safeWriteJson(TOMBSTONES_STORAGE_KEY, map);
}

export function getLiveStreamTombstone(streamId: string): LiveStreamTombstone | null {
  const cleanId = (streamId ?? '').trim();
  if (!cleanId) return null;
  const map = loadTombstonesMap();
  return map[cleanId] ?? null;
}

export function isLiveStreamTombstoned(streamId: string): boolean {
  return Boolean(getLiveStreamTombstone(streamId));
}

export function isTikbookLiveStreamExpired(
  stream: Partial<TikbookLiveStream>,
  nowMs = Date.now()
): boolean {
  if (stream.status && stream.status !== 'live') return true;
  if (stream.id && isLiveStreamTombstoned(stream.id)) return true;
  const lastActivityMs = getTikbookLiveLastActivityMs(stream);
  if (lastActivityMs > 0 && nowMs - lastActivityMs > LIVE_STREAM_TTL_MS) {
    return true;
  }
  return false;
}

export function normalizeTikbookStreamWithTtl(
  stream: TikbookLiveStream,
  nowMs = Date.now()
): TikbookLiveStream {
  const tomb = getLiveStreamTombstone(stream.id);
  if (tomb) {
    return {
      ...stream,
      status: 'ended',
      endedReason: stream.endedReason || (tomb.reason === 'expired' ? 'owner_ended' : tomb.reason),
      endedAt: stream.endedAt || tomb.endedAt,
      pkActive: false,
    };
  }
  if (stream.status === 'live') {
    const lastActivityMs = getTikbookLiveLastActivityMs(stream);
    if (lastActivityMs > 0 && nowMs - lastActivityMs > LIVE_STREAM_TTL_MS) {
      return {
        ...stream,
        status: 'ended',
        endedReason: stream.endedReason || 'owner_ended',
        endedAt: stream.endedAt || new Date(lastActivityMs + LIVE_STREAM_TTL_MS).toISOString(),
        pkActive: false,
      };
    }
  }
  return stream;
}

export function filterActiveTikbookStreams(
  streams: TikbookLiveStream[],
  nowMs = Date.now()
): TikbookLiveStream[] {
  return streams
    .map((s) => normalizeTikbookStreamWithTtl(s, nowMs))
    .filter((s) => s.status === 'live');
}

export function getPendingCleanupQueue(): PendingCleanupTask[] {
  const raw = safeReadJson<PendingCleanupTask[]>(PENDING_CLEANUP_STORAGE_KEY, []);
  return Array.isArray(raw) ? raw : [];
}

export type PendingCleanupTaskInput =
  | Omit<Extract<PendingCleanupTask, { kind: 'end_live_stream' }>, 'id' | 'createdAt' | 'attempts'>
  | Omit<Extract<PendingCleanupTask, { kind: 'remove_live_viewer' }>, 'id' | 'createdAt' | 'attempts'>;

export function enqueuePendingCleanup(task: PendingCleanupTaskInput): void {
  const current = getPendingCleanupQueue();
  const dedupeKey =
    task.kind === 'end_live_stream'
      ? `end:${task.streamId}`
      : `viewer:${task.viewerId}`;
  const filtered = current.filter((item) => {
    const key =
      item.kind === 'end_live_stream'
        ? `end:${item.streamId}`
        : `viewer:${item.viewerId}`;
    return key !== dedupeKey;
  });
  const nextItem: PendingCleanupTask = {
    ...task,
    id: `${dedupeKey}:${Date.now()}`,
    createdAt: Date.now(),
    attempts: 0,
  } as PendingCleanupTask;
  safeWriteJson(PENDING_CLEANUP_STORAGE_KEY, [...filtered, nextItem].slice(-40));
}

export async function flushPendingCleanupQueue(handlers: {
  endLiveStream: (task: Extract<PendingCleanupTask, { kind: 'end_live_stream' }>) => Promise<void>;
  removeLiveViewer: (task: Extract<PendingCleanupTask, { kind: 'remove_live_viewer' }>) => Promise<void>;
  shouldAbortOnError: (err: unknown) => boolean;
}): Promise<number> {
  const queue = getPendingCleanupQueue();
  if (queue.length === 0) return 0;

  const remaining: PendingCleanupTask[] = [];
  let flushedCount = 0;
  let aborted = false;

  for (let i = 0; i < queue.length; i++) {
    const task = queue[i];
    if (aborted) {
      remaining.push(task);
      continue;
    }
    try {
      if (task.kind === 'end_live_stream') {
        await handlers.endLiveStream(task);
      } else {
        await handlers.removeLiveViewer(task);
      }
      flushedCount += 1;
    } catch (err) {
      if (handlers.shouldAbortOnError(err)) {
        aborted = true;
        remaining.push({ ...task, attempts: task.attempts + 1 });
      } else if (task.attempts < 4) {
        remaining.push({ ...task, attempts: task.attempts + 1 });
      }
    }
  }

  safeWriteJson(PENDING_CLEANUP_STORAGE_KEY, remaining);
  return flushedCount;
}

export function getDomainCacheTimestamps(): Record<string, number> {
  return safeReadJson<Record<string, number>>(DOMAIN_CACHE_TS_STORAGE_KEY, {});
}

export function isDomainCacheFresh(
  domain: string,
  ttlMs = COLLECTION_CACHE_TTL_MS,
  nowMs = Date.now()
): boolean {
  const map = getDomainCacheTimestamps();
  const lastAt = map[domain];
  if (typeof lastAt !== 'number' || !Number.isFinite(lastAt)) return false;
  return nowMs - lastAt < ttlMs;
}

export function markDomainFetched(domain: string, ts = Date.now()): void {
  const map = getDomainCacheTimestamps();
  map[domain] = ts;
  safeWriteJson(DOMAIN_CACHE_TS_STORAGE_KEY, map);
}

export function invalidateDomainCache(domain: string): void {
  const map = getDomainCacheTimestamps();
  if (domain in map) {
    delete map[domain];
    safeWriteJson(DOMAIN_CACHE_TS_STORAGE_KEY, map);
  }
}

export function clearAllDomainCacheTimestamps(): void {
  safeWriteJson(DOMAIN_CACHE_TS_STORAGE_KEY, {});
}
