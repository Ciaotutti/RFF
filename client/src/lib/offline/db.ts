import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export type OutboxStatus = 'queued' | 'syncing' | 'synced' | 'failed';

export interface OutboxEnvelope {
  id: string;
  kind: string;
  marketId?: string | null;
  url: string;
  method: string;
  jsonBody?: unknown;
  formFields?: Record<string, string>;
  photoIds?: string[];
  description: string;
  createdAt: number;
  attempts: number;
  status: OutboxStatus;
  lastError?: string | null;
  lastAttemptAt?: number | null;
  responseStatus?: number | null;
  responseBody?: unknown;
  syncedAt?: number | null;
  conflict?: string | null;
  tempId?: string | null;
  serverId?: string | null;
}

export interface IdMapping {
  tempId: string;
  serverId: string;
  mappedAt: number;
}

export interface PhotoBlob {
  id: string;
  blob: Blob;
  fileName: string;
  type: string;
  createdAt: number;
}

export interface CachedQuery {
  key: string;
  data: unknown;
  updatedAt: number;
}

export interface DraftRecord {
  key: string;
  data: unknown;
  updatedAt: number;
}

interface OfflineDB extends DBSchema {
  outbox: {
    key: string;
    value: OutboxEnvelope;
    indexes: { 'by-status': OutboxStatus; 'by-createdAt': number };
  };
  photos: {
    key: string;
    value: PhotoBlob;
  };
  cache: {
    key: string;
    value: CachedQuery;
  };
  drafts: {
    key: string;
    value: DraftRecord;
  };
}

const DB_NAME = 'rff-offline';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<OfflineDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<OfflineDB>> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB unavailable'));
  }
  if (!dbPromise) {
    dbPromise = openDB<OfflineDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('outbox')) {
          const store = db.createObjectStore('outbox', { keyPath: 'id' });
          store.createIndex('by-status', 'status');
          store.createIndex('by-createdAt', 'createdAt');
        }
        if (!db.objectStoreNames.contains('photos')) {
          db.createObjectStore('photos', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('cache')) {
          db.createObjectStore('cache', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('drafts')) {
          db.createObjectStore('drafts', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function putOutbox(env: OutboxEnvelope): Promise<void> {
  const db = await getDb();
  await db.put('outbox', env);
}

export async function getOutbox(id: string): Promise<OutboxEnvelope | undefined> {
  const db = await getDb();
  return db.get('outbox', id);
}

export async function listOutbox(): Promise<OutboxEnvelope[]> {
  try {
    const db = await getDb();
    const all = await db.getAllFromIndex('outbox', 'by-createdAt');
    return all;
  } catch {
    return [];
  }
}

export async function listPendingOutbox(): Promise<OutboxEnvelope[]> {
  const all = await listOutbox();
  return all.filter((e) => e.status === 'queued' || e.status === 'syncing' || e.status === 'failed');
}

export async function deleteOutbox(id: string): Promise<void> {
  const db = await getDb();
  const env = await db.get('outbox', id);
  await db.delete('outbox', id);
  if (env?.photoIds?.length) {
    for (const pid of env.photoIds) {
      await db.delete('photos', pid).catch(() => {});
    }
  }
}

export async function putPhoto(photo: PhotoBlob): Promise<void> {
  const db = await getDb();
  await db.put('photos', photo);
}

export async function getPhoto(id: string): Promise<PhotoBlob | undefined> {
  try {
    const db = await getDb();
    return db.get('photos', id);
  } catch {
    return undefined;
  }
}

export async function deletePhoto(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('photos', id);
}

export async function putCache(key: string, data: unknown): Promise<void> {
  try {
    const db = await getDb();
    await db.put('cache', { key, data, updatedAt: Date.now() });
  } catch {
    /* ignore */
  }
}

export async function getCache(key: string): Promise<CachedQuery | undefined> {
  try {
    const db = await getDb();
    return db.get('cache', key);
  } catch {
    return undefined;
  }
}

export async function listCachedKeys(): Promise<string[]> {
  try {
    const db = await getDb();
    return (await db.getAllKeys('cache')) as string[];
  } catch {
    return [];
  }
}

export async function putDraft(key: string, data: unknown): Promise<void> {
  try {
    const db = await getDb();
    await db.put('drafts', { key, data, updatedAt: Date.now() });
  } catch {
    /* ignore */
  }
}

export async function getDraft<T = unknown>(key: string): Promise<T | undefined> {
  try {
    const db = await getDb();
    const r = await db.get('drafts', key);
    return r?.data as T | undefined;
  } catch {
    return undefined;
  }
}

export async function deleteDraft(key: string): Promise<void> {
  try {
    const db = await getDb();
    await db.delete('drafts', key);
  } catch {
    /* ignore */
  }
}
