import {
  type OutboxEnvelope,
  deleteOutbox,
  deletePhoto,
  getPhoto,
  listOutbox,
  listPendingOutbox,
  putOutbox,
  putPhoto,
} from './db';
import { isOnline, subscribeOnline } from './network';

type Listener = () => void;
const listeners = new Set<Listener>();

type ConflictListener = (env: OutboxEnvelope) => void;
const conflictListeners = new Set<ConflictListener>();
export function subscribeConflicts(fn: ConflictListener): () => void {
  conflictListeners.add(fn);
  return () => { conflictListeners.delete(fn); };
}

let cache: OutboxEnvelope[] = [];
let initialized = false;
let flushing = false;
let lastSuccessfulSyncAt: number | null = null;

const idMap = new Map<string, string>();

function notify() {
  Array.from(listeners).forEach((l) => l());
}

async function refresh(): Promise<void> {
  cache = await listOutbox();
  notify();
}

export function subscribeOutbox(l: Listener): () => void {
  listeners.add(l);
  void initOutbox();
  return () => listeners.delete(l);
}

export function getOutboxSnapshot(): OutboxEnvelope[] {
  return cache;
}

export function getPendingCount(): number {
  return cache.filter((e) => e.status !== 'synced').length;
}

export function getLastSuccessfulSyncAt(): number | null {
  if (lastSuccessfulSyncAt) return lastSuccessfulSyncAt;
  // derive from cache as fallback
  let max = 0;
  for (const e of cache) {
    if (e.syncedAt && e.syncedAt > max) max = e.syncedAt;
  }
  return max || null;
}

export async function initOutbox(): Promise<void> {
  if (initialized) return;
  initialized = true;
  try {
    await refresh();
    // restore lastSuccessfulSyncAt from localStorage
    try {
      const v = localStorage.getItem('rff:lastSyncedAt');
      if (v) lastSuccessfulSyncAt = Number(v) || null;
    } catch { /* ignore */ }
    subscribeOnline((online) => {
      if (online) void flushOutbox();
    });
    if (isOnline()) {
      void flushOutbox();
    }
  } catch {
    /* ignore */
  }
}

function genId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `o_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

export function newTempId(prefix = 'tmp'): string {
  const u = (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
    ? crypto.randomUUID()
    : `${Date.now()}_${Math.random().toString(36).slice(2)}`;
  return `${prefix}_${u}`;
}

export function resolveTempId(tempId: string): string | null {
  return idMap.get(tempId) ?? null;
}

export interface EnqueueOptions {
  kind: string;
  url: string;
  method: string;
  marketId?: string | null;
  jsonBody?: unknown;
  formFields?: Record<string, string>;
  photos?: { field: string; file: File }[];
  description: string;
  /**
   * If this request creates a new entity, the caller's local temp id.
   * On successful sync, the server-assigned id is stored and any later
   * queued items referencing this tempId in their URL or body are rewritten.
   */
  tempId?: string;
}

export async function enqueue(opts: EnqueueOptions): Promise<OutboxEnvelope> {
  const id = genId();
  const photoIds: string[] = [];
  if (opts.photos && opts.photos.length) {
    for (const p of opts.photos) {
      const pid = `${id}_${p.field}_${photoIds.length}`;
      await putPhoto({
        id: pid,
        blob: p.file,
        fileName: p.file.name || `photo_${Date.now()}.jpg`,
        type: p.file.type || 'image/jpeg',
        createdAt: Date.now(),
      });
      photoIds.push(`${p.field}::${pid}`);
    }
  }
  const env: OutboxEnvelope = {
    id,
    kind: opts.kind,
    url: opts.url,
    method: opts.method,
    marketId: opts.marketId ?? null,
    jsonBody: opts.jsonBody,
    formFields: opts.formFields,
    photoIds,
    description: opts.description,
    createdAt: Date.now(),
    attempts: 0,
    status: 'queued',
    tempId: opts.tempId ?? null,
  };
  await putOutbox(env);
  await refresh();
  if (isOnline()) {
    void flushOutbox();
  }
  return env;
}

async function buildRequest(env: OutboxEnvelope): Promise<{ body: BodyInit | undefined; headers: Record<string, string> }> {
  const hasPhotos = env.photoIds && env.photoIds.length > 0;
  const hasForm = env.formFields && Object.keys(env.formFields).length > 0;
  if (hasPhotos || hasForm) {
    const fd = new FormData();
    if (env.formFields) {
      for (const [k, v] of Object.entries(env.formFields)) fd.append(k, v);
    }
    if (env.photoIds) {
      for (const ref of env.photoIds) {
        const [field, pid] = ref.split('::');
        const photo = await getPhoto(pid);
        if (photo) {
          fd.append(field, photo.blob, photo.fileName);
        }
      }
    }
    return { body: fd, headers: {} };
  }
  if (env.jsonBody !== undefined) {
    return { body: JSON.stringify(env.jsonBody), headers: { 'Content-Type': 'application/json' } };
  }
  return { body: undefined, headers: {} };
}

const MAX_ATTEMPTS = 8;

function backoffMs(attempts: number): number {
  return Math.min(60_000, 1000 * Math.pow(2, attempts));
}

function rewriteWithIdMap(value: unknown): unknown {
  if (idMap.size === 0) return value;
  if (typeof value === 'string') {
    let out = value;
    for (const [tmp, real] of Array.from(idMap.entries())) {
      if (out.includes(tmp)) out = out.split(tmp).join(real);
    }
    return out;
  }
  if (Array.isArray(value)) {
    return value.map((v) => rewriteWithIdMap(v));
  }
  if (value && typeof value === 'object') {
    const o: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      o[k] = rewriteWithIdMap(v);
    }
    return o;
  }
  return value;
}

function applyMappingToEnvelope(env: OutboxEnvelope): OutboxEnvelope {
  if (idMap.size === 0) return env;
  const url = rewriteWithIdMap(env.url) as string;
  const jsonBody = env.jsonBody !== undefined ? rewriteWithIdMap(env.jsonBody) : env.jsonBody;
  const formFields = env.formFields
    ? (rewriteWithIdMap(env.formFields) as Record<string, string>)
    : env.formFields;
  if (url === env.url && jsonBody === env.jsonBody && formFields === env.formFields) return env;
  return { ...env, url, jsonBody, formFields };
}

function recordMapping(tempId: string, serverId: string) {
  if (!tempId || !serverId || tempId === serverId) return;
  idMap.set(tempId, serverId);
  try { localStorage.setItem('rff:idMap', JSON.stringify(Array.from(idMap.entries()))); } catch { /* ignore */ }
}

// rehydrate id map on load
try {
  const v = typeof localStorage !== 'undefined' ? localStorage.getItem('rff:idMap') : null;
  if (v) {
    const parsed = JSON.parse(v) as [string, string][];
    for (const [k, val] of parsed) idMap.set(k, val);
  }
} catch { /* ignore */ }

function markSuccessfulSync() {
  lastSuccessfulSyncAt = Date.now();
  try { localStorage.setItem('rff:lastSyncedAt', String(lastSuccessfulSyncAt)); } catch { /* ignore */ }
}

export async function flushOutbox(): Promise<void> {
  if (flushing) return;
  if (!isOnline()) return;
  flushing = true;
  try {
    let pending = await listPendingOutbox();
    pending = pending.sort((a, b) => a.createdAt - b.createdAt);
    for (const original of pending) {
      if (!isOnline()) break;
      // strict FIFO: if the head-of-line failed and is still in backoff, stop
      // processing so later items don't get sent ahead of it.
      if (original.status === 'failed' && original.lastAttemptAt) {
        const wait = backoffMs(original.attempts);
        if (Date.now() - original.lastAttemptAt < wait) break;
      }
      // rewrite using any temp->server id mappings learned from earlier items
      const env = applyMappingToEnvelope(original);
      env.status = 'syncing';
      env.attempts = (original.attempts || 0) + 1;
      env.lastAttemptAt = Date.now();
      env.lastError = null;
      await putOutbox(env);
      await refresh();
      try {
        const { body, headers } = await buildRequest(env);
        const res = await fetch(env.url, {
          method: env.method,
          credentials: 'include',
          headers,
          body,
        });
        if (res.ok) {
          let data: unknown = null;
          try { data = await res.clone().json(); } catch { /* not json */ }
          // capture server id for tempId reconciliation
          if (env.tempId && data && typeof data === 'object' && 'id' in (data as Record<string, unknown>)) {
            const sid = String((data as Record<string, unknown>).id);
            if (sid) {
              recordMapping(env.tempId, sid);
              env.serverId = sid;
            }
          }
          env.status = 'synced';
          env.responseStatus = res.status;
          env.responseBody = data;
          env.syncedAt = Date.now();
          await putOutbox(env);
          markSuccessfulSync();
          setTimeout(() => { void deleteOutbox(env.id).then(refresh); }, 8000);
        } else if (res.status === 409) {
          // conflict: server already has a newer/different state. Treat as
          // resolved (server wins) so we don't loop, but record a notice.
          let msg = 'Server already updated this item';
          try { const j = await res.json(); if (j?.error) msg = String(j.error); } catch { /* ignore */ }
          env.status = 'synced';
          env.conflict = msg;
          Array.from(conflictListeners).forEach((fn) => { try { fn(env); } catch { /* ignore */ } });
          env.responseStatus = res.status;
          env.syncedAt = Date.now();
          await putOutbox(env);
          markSuccessfulSync();
          setTimeout(() => { void deleteOutbox(env.id).then(refresh); }, 12000);
        } else if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 425 && res.status !== 429) {
          // unrecoverable client error
          let msg = `HTTP ${res.status}`;
          try { const j = await res.json(); if (j?.error) msg = String(j.error); } catch { /* ignore */ }
          env.status = 'failed';
          env.lastError = msg;
          env.responseStatus = res.status;
          await putOutbox(env);
        } else {
          // 5xx / transient — mark failed and stop processing to preserve
          // FIFO ordering. The retry timer or next online event will resume.
          env.status = 'failed';
          env.lastError = `HTTP ${res.status}`;
          env.responseStatus = res.status;
          await putOutbox(env);
          break;
        }
      } catch (err) {
        env.status = 'failed';
        env.lastError = err instanceof Error ? err.message : String(err);
        await putOutbox(env);
        // network blip or offline: stop and let the next trigger resume
        break;
      }
      await refresh();
    }
  } finally {
    flushing = false;
    await refresh();
    const stillPending = cache.filter((e) => e.status === 'queued' || e.status === 'failed');
    if (isOnline() && stillPending.length) {
      setTimeout(() => { void flushOutbox(); }, 5000);
    }
  }
}

export async function retryItem(id: string): Promise<void> {
  const env = cache.find((e) => e.id === id);
  if (!env) return;
  env.status = 'queued';
  env.lastError = null;
  env.lastAttemptAt = null;
  await putOutbox(env);
  await refresh();
  if (isOnline()) void flushOutbox();
}

export async function discardItem(id: string): Promise<void> {
  await deleteOutbox(id);
  await refresh();
}
