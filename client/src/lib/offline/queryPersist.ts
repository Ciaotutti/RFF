import type { QueryClient } from '@tanstack/react-query';
import { getCache, listCachedKeys, putCache, getDb } from './db';

const PERSIST_PREFIXES: string[] = [
  '/api/markets',
  '/api/traders',
  '/api/invitations/market',
  '/api/site-checks-template',
  '/api/hs-checklist-template',
];

function shouldPersist(key: unknown): boolean {
  if (!Array.isArray(key)) return false;
  const first = key[0];
  if (typeof first !== 'string') return false;
  return PERSIST_PREFIXES.some((p) => first.startsWith(p));
}

function keyToString(key: unknown[]): string {
  try {
    return JSON.stringify(key);
  } catch {
    return String(key);
  }
}

export async function hydrateQueryCache(qc: QueryClient): Promise<void> {
  try {
    const keys = await listCachedKeys();
    for (const k of keys) {
      try {
        const arr = JSON.parse(k);
        const cached = await getCache(k);
        if (cached && Array.isArray(arr)) {
          qc.setQueryData(arr, cached.data);
        }
      } catch {
        /* ignore corrupt entries */
      }
    }
  } catch {
    /* ignore */
  }
}

export function attachQueryPersister(qc: QueryClient): () => void {
  return qc.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated') return;
    const q = event.query;
    if (!shouldPersist(q.queryKey)) return;
    const data = q.state.data;
    if (data === undefined) return;
    if (q.state.status !== 'success') return;
    void putCache(keyToString(q.queryKey as unknown[]), data);
  });
}

export async function getCachedAt(queryKey: unknown[]): Promise<number | null> {
  try {
    const c = await getCache(keyToString(queryKey));
    return c?.updatedAt ?? null;
  } catch {
    return null;
  }
}

// expose for debugging
export { getDb };
