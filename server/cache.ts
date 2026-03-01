interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

class MemoryCache {
  private store = new Map<string, CacheEntry<any>>();

  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlSeconds: number): void {
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  invalidate(key: string): void {
    this.store.delete(key);
  }

  invalidatePrefix(prefix: string): void {
    const keys = Array.from(this.store.keys());
    for (const key of keys) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }

  clear(): void {
    this.store.clear();
  }
}

export const cache = new MemoryCache();

export const CACHE_KEYS = {
  DOCUMENT_STATS: "document_stats",
  ALL_MARKET_CATEGORIES: "all_market_categories",
  ORGANISER_NOTIFICATION_COUNT: "organiser_notification_count",
  ORGANISER_UNREAD_MESSAGE_COUNT: "organiser_unread_message_count",
  ACTIVITY_LOG_COUNT: "activity_log_count",
} as const;

export const CACHE_TTL = {
  DOCUMENT_STATS: 60,
  ALL_MARKET_CATEGORIES: 300,
  ORGANISER_NOTIFICATION_COUNT: 30,
  ORGANISER_UNREAD_MESSAGE_COUNT: 30,
  ACTIVITY_LOG_COUNT: 60,
} as const;
