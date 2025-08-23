// Modern feed caching system with intelligent invalidation
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
  version: string;
  metadata: {
    algorithm: string;
    features: string[];
    personalization: boolean;
  };
}

interface CacheConfig {
  defaultTTL: number;
  maxSize: number;
  version: string;
}

class FeedCache<T = unknown> {
  private cache = new Map<string, CacheEntry<T>>();
  private config: CacheConfig;
  private hitCount = 0;
  private missCount = 0;

  constructor(config: Partial<CacheConfig> = {}) {
    this.config = {
      defaultTTL: 5 * 60 * 1000, // 5 minutes
      maxSize: 1000,
      version: 'v2',
      ...config,
    };
  }

  // Generate cache key based on parameters
  private generateKey(params: {
    sortBy: string;
    limit: number;
    cursor?: string;
    userId?: string;
  }): string {
    const { sortBy, limit, cursor, userId } = params;
    return `feed:${sortBy}:${limit}:${cursor || 'null'}:${
      userId || 'anonymous'
    }:${this.config.version}`;
  }

  // Get cached data
  get(params: {
    sortBy: string;
    limit: number;
    cursor?: string;
    userId?: string;
  }): T | null {
    const key = this.generateKey(params);
    const entry = this.cache.get(key);

    if (!entry) {
      this.missCount++;
      return null;
    }

    // Check if entry is expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      this.missCount++;
      return null;
    }

    this.hitCount++;
    return entry.data;
  }

  // Set cached data
  set(
    params: {
      sortBy: string;
      limit: number;
      cursor?: string;
      userId?: string;
    },
    data: T,
    ttl?: number,
  ): void {
    const key = this.generateKey(params);

    // Implement LRU eviction if cache is full
    if (this.cache.size >= this.config.maxSize) {
      this.evictOldest();
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.config.defaultTTL,
      version: this.config.version,
      metadata: {
        algorithm: 'enhanced-v2',
        features: [
          'engagement-velocity',
          'content-freshness',
          'creator-authority',
          'content-diversity',
        ],
        personalization: !!params.userId,
      },
    });
  }

  // Invalidate cache entries
  invalidate(pattern: string): void {
    const keysToDelete: string[] = [];

    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach(key => this.cache.delete(key));
  }

  // Invalidate user-specific cache
  invalidateUser(userId: string): void {
    this.invalidate(`:${userId}:`);
  }

  // Invalidate all feed cache
  invalidateAll(): void {
    this.cache.clear();
  }

  // Get cache statistics
  getStats() {
    const totalRequests = this.hitCount + this.missCount;
    const hitRate =
      totalRequests > 0 ? (this.hitCount / totalRequests) * 100 : 0;

    return {
      size: this.cache.size,
      hitCount: this.hitCount,
      missCount: this.missCount,
      hitRate: `${hitRate.toFixed(2)}%`,
      maxSize: this.config.maxSize,
    };
  }

  // Evict oldest entries (LRU)
  private evictOldest(): void {
    let oldestKey: string | null = null;
    let oldestTime = Date.now();

    for (const [key, entry] of this.cache.entries()) {
      if (entry.timestamp < oldestTime) {
        oldestTime = entry.timestamp;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
    }
  }

  // Warm up cache with popular queries
  async warmup(): Promise<void> {
    // Warm up cache with popular queries

    // This would typically fetch data and cache it
    // For now, we'll just log the warmup
    // eslint-disable-next-line no-console
    console.log('🔥 Warming up feed cache with popular queries...');
  }
}

// Global cache instance
export const feedCache = new FeedCache<unknown>({
  defaultTTL: 3 * 60 * 1000, // 3 minutes for feed data
  maxSize: 500,
  version: 'enhanced-v2',
});

// Cache middleware for feed requests
export function withFeedCache<T>(
  fn: () => Promise<T>,
  params: {
    sortBy: string;
    limit: number;
    cursor?: string;
    userId?: string;
  },
): Promise<T> {
  // Check cache first
  const cached = feedCache.get(params) as T | null;
  if (cached) {
    return Promise.resolve(cached);
  }

  // Execute function and cache result
  return fn().then(result => {
    // Determine TTL based on sort type
    const ttl = params.sortBy === 'latest' ? 60 * 1000 : 3 * 60 * 1000; // 1 min for latest, 3 min for others
    feedCache.set(params, result as unknown, ttl);
    return result;
  });
}

// Cache invalidation helpers
export function invalidateFeedCache(reason: string, userId?: string): void {
  // eslint-disable-next-line no-console
  console.log(
    `🗑️ Invalidating feed cache: ${reason}${
      userId ? ` for user ${userId}` : ''
    }`,
  );

  if (userId) {
    feedCache.invalidateUser(userId);
  } else {
    feedCache.invalidateAll();
  }
}

// Performance monitoring
export function getFeedCacheStats() {
  return feedCache.getStats();
}
