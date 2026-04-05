interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  lastAccessed: number;
}

class MemoryCache {
  private store = new Map<string, CacheEntry<any>>();
  private maxSize: number;
  private hits = 0;
  private misses = 0;

  constructor(maxSize = 500) {
    this.maxSize = maxSize;
  }

  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses++;
      return undefined;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.misses++;
      return undefined;
    }
    entry.lastAccessed = Date.now();
    this.hits++;
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlSeconds: number): void {
    if (this.store.size >= this.maxSize && !this.store.has(key)) {
      this.evictLRU();
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
      lastAccessed: Date.now(),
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

  getStats() {
    return {
      size: this.store.size,
      maxSize: this.maxSize,
      hits: this.hits,
      misses: this.misses,
      hitRate: this.hits + this.misses > 0
        ? Math.round((this.hits / (this.hits + this.misses)) * 100)
        : 0,
    };
  }

  private evictLRU(): void {
    const now = Date.now();
    let oldestKey: string | null = null;
    let oldestTime = Infinity;

    const entries = Array.from(this.store.entries());
    for (const [key, entry] of entries) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
        return;
      }
      if (entry.lastAccessed < oldestTime) {
        oldestTime = entry.lastAccessed;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.store.delete(oldestKey);
    }
  }
}

export const cache = new MemoryCache(500);

export const CACHE_KEYS = {
  DOCUMENT_STATS: "document_stats",
  ALL_MARKET_CATEGORIES: "all_market_categories",
  ORGANISER_NOTIFICATION_COUNT: "organiser_notification_count",
  ORGANISER_UNREAD_MESSAGE_COUNT: "organiser_unread_message_count",
  ACTIVITY_LOG_COUNT: "activity_log_count",
  TRADER_LIST: "trader_list",
  MARKET_LIST: "market_list",
} as const;

export const CACHE_TTL = {
  DOCUMENT_STATS: 60,
  ALL_MARKET_CATEGORIES: 300,
  ORGANISER_NOTIFICATION_COUNT: 30,
  ORGANISER_UNREAD_MESSAGE_COUNT: 30,
  ACTIVITY_LOG_COUNT: 60,
  TRADER_LIST: 30,
  MARKET_LIST: 60,
} as const;
