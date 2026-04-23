import { useEffect, useState } from 'react';
import {
  getOutboxSnapshot,
  initOutbox,
  subscribeOutbox,
} from '@/lib/offline/outbox';
import type { OutboxEnvelope } from '@/lib/offline/db';

export function useOutbox(): OutboxEnvelope[] {
  const [items, setItems] = useState<OutboxEnvelope[]>(() => getOutboxSnapshot());
  useEffect(() => {
    void initOutbox();
    const unsub = subscribeOutbox(() => setItems([...getOutboxSnapshot()]));
    setItems([...getOutboxSnapshot()]);
    return unsub;
  }, []);
  return items;
}

export function usePendingOutboxCount(): number {
  const items = useOutbox();
  return items.filter((e) => e.status !== 'synced').length;
}

export function useOutboxByKey(key: string): OutboxEnvelope[] {
  const items = useOutbox();
  return items.filter((e) => e.kind === key);
}

/**
 * Returns the most recent matching outbox envelope for an item, useful
 * for showing per-item status pills on domain rows. Matches by URL or
 * tempId substring (e.g., entityId).
 */
export function useOutboxForItem(matcher: string | null | undefined): OutboxEnvelope | null {
  const items = useOutbox();
  if (!matcher) return null;
  const hits = items.filter((e) =>
    e.url.includes(matcher) ||
    (e.tempId === matcher) ||
    (e.serverId === matcher)
  );
  if (hits.length === 0) return null;
  return hits.sort((a, b) => b.createdAt - a.createdAt)[0];
}
