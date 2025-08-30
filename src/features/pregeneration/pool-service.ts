import { db } from '../../db';
import { cards } from '../../db/schema';
import { and, count, eq, isNull, sql } from 'drizzle-orm';
import { PACKS } from '../booster/packs';

type BoosterCardSlot = 'common' | 'uncommon' | 'rare';

export interface PoolStats {
  common: number;
  uncommon: number;
  rare: number;
  total: number;
}

export interface PackPoolStats {
  packSlug: string;
  common: number;
  uncommon: number;
  rare: number;
  total: number;
}

export interface PoolConfig {
  targetQuantity: {
    common: number;
    uncommon: number;
    rare: number;
  };
  lowThreshold: {
    common: number;
    uncommon: number;
    rare: number;
  };
}

export class PreGenerationPoolService {
  private static readonly DEFAULT_CONFIG: PoolConfig = {
    targetQuantity: { common: 120, uncommon: 60, rare: 20 },
    lowThreshold: { common: 30, uncommon: 15, rare: 5 },
  };

  // Cache for pool stats to reduce database queries
  private statsCache: {
    data: PoolStats | null;
    timestamp: number;
    cacheDurationMs: number;
  } = {
    data: null,
    timestamp: 0,
    cacheDurationMs: 30000, // 30 second cache
  };

  // Cache for simple total count (lighter cache)
  private totalCountCache: {
    count: number | null;
    timestamp: number;
    cacheDurationMs: number;
  } = {
    count: null,
    timestamp: 0,
    cacheDurationMs: 60000, // 60 second cache for simple count
  };

  /**
   * Get current shared pool statistics (with caching)
   */
  async getPoolStats(forceRefresh = false): Promise<PoolStats> {
    const now = Date.now();

    // Return cached data if valid and not forcing refresh
    if (
      !forceRefresh &&
      this.statsCache.data &&
      now - this.statsCache.timestamp < this.statsCache.cacheDurationMs
    ) {
      return this.statsCache.data;
    }

    // Fetch fresh data from database
    const results = await db
      .select({
        raritySlot: cards.raritySlot,
        count: count(),
      })
      .from(cards)
      .where(
        and(
          eq(cards.pregenerated, true),
          isNull(cards.userId), // Available cards (not assigned to users)
        ),
      )
      .groupBy(cards.raritySlot);

    const stats: PoolStats = {
      common: 0,
      uncommon: 0,
      rare: 0,
      total: 0,
    };

    for (const result of results) {
      const slot = result.raritySlot as BoosterCardSlot;
      if (slot && Object.prototype.hasOwnProperty.call(stats, slot)) {
        stats[slot] = result.count;
        stats.total += result.count;
      }
    }

    // Update cache
    this.statsCache.data = stats;
    this.statsCache.timestamp = now;

    return stats;
  }

  /**
   * Get current pool statistics broken down by pack (for legacy compatibility)
   */
  async getPackPoolStats(): Promise<PackPoolStats[]> {
    const stats: PackPoolStats[] = [];

    for (const pack of PACKS) {
      const packStats = await this.getPackStats(pack.slug);
      stats.push(packStats);
    }

    return stats;
  }

  /**
   * Get pool statistics for a specific pack (legacy method)
   */
  async getPackStats(packSlug: string): Promise<PackPoolStats> {
    const results = await db
      .select({
        raritySlot: cards.raritySlot,
        count: count(),
      })
      .from(cards)
      .where(
        and(
          eq(cards.pregenerated, true),
          eq(cards.packSlug, packSlug),
          isNull(cards.userId), // Available cards (not assigned to users)
        ),
      )
      .groupBy(cards.raritySlot);

    const stats: PackPoolStats = {
      packSlug,
      common: 0,
      uncommon: 0,
      rare: 0,
      total: 0,
    };

    for (const result of results) {
      const slot = result.raritySlot as BoosterCardSlot;
      if (slot && Object.prototype.hasOwnProperty.call(stats, slot)) {
        stats[slot] = result.count;
        stats.total += result.count;
      }
    }

    return stats;
  }

  /**
   * Check which rarity slots need more cards generated (shared pool)
   * Uses adaptive thresholds based on current pool size for gradual ramp-up
   */
  async getSlotsNeedingGeneration(config?: PoolConfig): Promise<{
    slotsNeeded: { [K in BoosterCardSlot]: number };
  }> {
    const usedConfig = config || PreGenerationPoolService.DEFAULT_CONFIG;
    const stats = await this.getPoolStats();
    const totalCards = stats.total;

    const slotsNeeded: { [K in BoosterCardSlot]: number } = {
      common: 0,
      uncommon: 0,
      rare: 0,
    };

    // Adaptive targets based on current pool size for gradual ramp-up
    let adaptiveConfig: PoolConfig;

    if (totalCards === 0) {
      // Ultra conservative when empty - just aim for minimal viable pool
      adaptiveConfig = {
        targetQuantity: { common: 5, uncommon: 3, rare: 2 },
        lowThreshold: { common: 0, uncommon: 0, rare: 0 },
      };
    } else if (totalCards < 10) {
      // Very conservative when very low
      adaptiveConfig = {
        targetQuantity: { common: 15, uncommon: 8, rare: 3 },
        lowThreshold: { common: 3, uncommon: 2, rare: 1 },
      };
    } else if (totalCards < 30) {
      // Conservative when low
      adaptiveConfig = {
        targetQuantity: { common: 40, uncommon: 20, rare: 8 },
        lowThreshold: { common: 10, uncommon: 5, rare: 2 },
      };
    } else {
      // Use normal thresholds when pool is adequate
      adaptiveConfig = usedConfig;
    }

    for (const slot of ['common', 'uncommon', 'rare'] as BoosterCardSlot[]) {
      if (stats[slot] <= adaptiveConfig.lowThreshold[slot]) {
        slotsNeeded[slot] = adaptiveConfig.targetQuantity[slot] - stats[slot];
      }
    }

    return { slotsNeeded };
  }

  /**
   * Invalidate all caches (call when cards are added/removed)
   */
  invalidateCache(): void {
    this.statsCache.data = null;
    this.statsCache.timestamp = 0;
    this.totalCountCache.count = null;
    this.totalCountCache.timestamp = 0;
  }

  /**
   * Ultra-lightweight check: just get total available cards
   * For minimal overhead checking in worker (with aggressive caching)
   */
  async getTotalAvailableCards(): Promise<number> {
    const now = Date.now();

    // Return cached count if valid
    if (
      this.totalCountCache.count !== null &&
      now - this.totalCountCache.timestamp <
        this.totalCountCache.cacheDurationMs
    ) {
      return this.totalCountCache.count;
    }

    // Simple count query - much faster than groupBy
    const result = await db
      .select({ count: count() })
      .from(cards)
      .where(
        and(
          eq(cards.pregenerated, true),
          isNull(cards.userId), // Available cards only
        ),
      );

    const totalCount = result[0]?.count || 0;

    // Update cache
    this.totalCountCache.count = totalCount;
    this.totalCountCache.timestamp = now;

    return totalCount;
  }

  /**
   * Single round-trip: get both pool stats and generation needs
   * Eliminates the redundant query in getSlotsNeedingGeneration
   */
  async getPoolStatsAndNeeds(config?: PoolConfig): Promise<{
    poolStats: PoolStats;
    slotsNeeded: { [K in BoosterCardSlot]: number };
  }> {
    const usedConfig = config || PreGenerationPoolService.DEFAULT_CONFIG;

    // Single query to get pool stats (not using cache here for accuracy)
    const results = await db
      .select({
        raritySlot: cards.raritySlot,
        count: count(),
      })
      .from(cards)
      .where(
        and(
          eq(cards.pregenerated, true),
          isNull(cards.userId), // Available cards (not assigned to users)
        ),
      )
      .groupBy(cards.raritySlot);

    const poolStats: PoolStats = {
      common: 0,
      uncommon: 0,
      rare: 0,
      total: 0,
    };

    for (const result of results) {
      const slot = result.raritySlot as BoosterCardSlot;
      if (slot && Object.prototype.hasOwnProperty.call(poolStats, slot)) {
        poolStats[slot] = result.count;
        poolStats.total += result.count;
      }
    }

    // Calculate generation needs based on fresh stats
    const totalCards = poolStats.total;
    const slotsNeeded: { [K in BoosterCardSlot]: number } = {
      common: 0,
      uncommon: 0,
      rare: 0,
    };

    // Adaptive targets based on current pool size for gradual ramp-up
    let adaptiveConfig: PoolConfig;

    if (totalCards === 0) {
      // Ultra conservative when empty - just aim for minimal viable pool
      adaptiveConfig = {
        targetQuantity: { common: 5, uncommon: 3, rare: 2 },
        lowThreshold: { common: 0, uncommon: 0, rare: 0 },
      };
    } else if (totalCards < 10) {
      // Very conservative when very low
      adaptiveConfig = {
        targetQuantity: { common: 15, uncommon: 8, rare: 3 },
        lowThreshold: { common: 3, uncommon: 2, rare: 1 },
      };
    } else if (totalCards < 30) {
      // Conservative when low
      adaptiveConfig = {
        targetQuantity: { common: 40, uncommon: 20, rare: 8 },
        lowThreshold: { common: 10, uncommon: 5, rare: 2 },
      };
    } else {
      // Use normal thresholds when pool is adequate
      adaptiveConfig = usedConfig;
    }

    for (const slot of ['common', 'uncommon', 'rare'] as BoosterCardSlot[]) {
      if (poolStats[slot] <= adaptiveConfig.lowThreshold[slot]) {
        slotsNeeded[slot] =
          adaptiveConfig.targetQuantity[slot] - poolStats[slot];
      }
    }

    return { poolStats, slotsNeeded };
  }

  /**
   * Legacy method - check which packs need more cards generated
   */
  async getPacksNeedingGeneration(config?: PoolConfig): Promise<
    {
      packSlug: string;
      slotsNeeded: { [K in BoosterCardSlot]: number };
    }[]
  > {
    const usedConfig = config || PreGenerationPoolService.DEFAULT_CONFIG;
    const packsNeeding: {
      packSlug: string;
      slotsNeeded: { [K in BoosterCardSlot]: number };
    }[] = [];

    for (const pack of PACKS) {
      const stats = await this.getPackStats(pack.slug);
      const slotsNeeded: { [K in BoosterCardSlot]: number } = {
        common: 0,
        uncommon: 0,
        rare: 0,
      };

      let needsGeneration = false;

      for (const slot of ['common', 'uncommon', 'rare'] as BoosterCardSlot[]) {
        if (stats[slot] <= usedConfig.lowThreshold[slot]) {
          slotsNeeded[slot] = usedConfig.targetQuantity[slot] - stats[slot];
          needsGeneration = true;
        }
      }

      if (needsGeneration) {
        packsNeeding.push({
          packSlug: pack.slug,
          slotsNeeded,
        });
      }
    }

    return packsNeeding;
  }

  /**
   * Draw a pre-generated card from a specific pack pool
   */
  async drawCard(
    packSlug: string,
    raritySlot: BoosterCardSlot,
    userId: string,
  ): Promise<number | null> {
    // Find an available card from specific pack pool
    const availableCards = await db
      .select({ id: cards.id })
      .from(cards)
      .where(
        and(
          eq(cards.pregenerated, true),
          eq(cards.packSlug, packSlug), // Only cards from this specific pack
          eq(cards.raritySlot, raritySlot),
          isNull(cards.userId),
        ),
      )
      .limit(1);

    if (availableCards.length === 0) {
      return null; // No cards available in this pack
    }

    const cardId = availableCards[0].id;

    // Assign card to user (packSlug already set correctly)
    await db
      .update(cards)
      .set({
        userId,
        pregenerated: false, // No longer in the pre-generated pool
        isPublic: true, // Make the card public when assigned to user
        updatedAt: new Date(),
      })
      .where(eq(cards.id, cardId));

    return cardId;
  }

  /**
   * Draw multiple cards from the pool (for a full pack opening)
   */
  async drawCards(
    packSlug: string,
    distribution: BoosterCardSlot[],
    userId: string,
  ): Promise<{
    success: boolean;
    cardIds: number[];
    failedSlots: BoosterCardSlot[];
  }> {
    const cardIds: number[] = [];
    const failedSlots: BoosterCardSlot[] = [];

    for (const slot of distribution) {
      const cardId = await this.drawCard(packSlug, slot, userId);
      if (cardId) {
        cardIds.push(cardId);
      } else {
        failedSlots.push(slot);
      }
    }

    return {
      success: failedSlots.length === 0,
      cardIds,
      failedSlots,
    };
  }

  /**
   * Add a pre-generated card to a specific pack pool
   */
  async addToPool(cardData: {
    name: string;
    type: string;
    supertype: string;
    rarity: string;
    hitpoints?: number;
    illustrator?: string;

    description?: string;
    dexStats?: string;
    moves?: any;
    ability?: any;
    retreatCost?: number;
    weakness?: any;
    resistance?: any;
    imageData?: any;
    cardEditorState?: any;
    raritySlot: BoosterCardSlot;
    packSlug: string; // Required - must specify which pack pool
  }): Promise<number> {
    if (!cardData.packSlug) {
      throw new Error('packSlug is required for pack-specific pools');
    }

    const result = await db
      .insert(cards)
      .values({
        ...cardData,
        pregenerated: true,
        userId: null, // Available for assignment
        isPublic: false, // Not public until assigned to user
        source: 'pregenerated',
      })
      .returning({ id: cards.id });

    // Invalidate cache since pool has changed
    this.invalidateCache();

    return result[0].id;
  }

  /**
   * Add multiple pre-generated cards in a single batch operation
   * Reduces round trips when generating multiple cards
   */
  async addMultipleToPool(
    cardDataList: Array<{
      name: string;
      type: string;
      supertype: string;
      rarity: string;
      hitpoints?: number;
      illustrator?: string;
      description?: string;
      dexStats?: string;
      moves?: any;
      ability?: any;
      retreatCost?: number;
      weakness?: any;
      resistance?: any;
      imageData?: any;
      cardEditorState?: any;
      raritySlot: BoosterCardSlot;
      packSlug: string;
    }>,
  ): Promise<number[]> {
    if (cardDataList.length === 0) return [];

    const cardValues = cardDataList.map(cardData => ({
      ...cardData,
      pregenerated: true,
      userId: null, // Available for assignment
      isPublic: false, // Not public until assigned to user
      source: 'pregenerated',
    }));

    const result = await db
      .insert(cards)
      .values(cardValues)
      .returning({ id: cards.id });

    // Invalidate cache since pool has changed
    this.invalidateCache();

    return result.map(r => r.id);
  }

  /**
   * Clean up old pre-generated cards (optional maintenance)
   */
  async cleanupOldCards(olderThanDays = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    const result = await db
      .delete(cards)
      .where(
        and(
          eq(cards.pregenerated, true),
          isNull(cards.userId),
          sql`created_at < ${cutoffDate}`,
        ),
      );

    return result.rowCount || 0;
  }

  /**
   * Get total pool size across all packs
   */
  async getTotalPoolSize(): Promise<number> {
    const result = await db
      .select({ count: count() })
      .from(cards)
      .where(and(eq(cards.pregenerated, true), isNull(cards.userId)));

    return result[0]?.count || 0;
  }

  /**
   * Calculate available pack stock based on pool cards
   * Returns how many complete packs can be opened for each pack
   * Updated for 1-card pack system with random rarity distribution
   */
  async getPackStock(
    packSlug?: string,
  ): Promise<{ [packSlug: string]: number }> {
    if (packSlug) {
      // Get stock for specific pack
      const stats = await this.getPackStats(packSlug);
      // For 1-card packs with random rarity distribution:
      // 60% common, 30% uncommon, 10% rare
      // Calculate weighted available packs based on rarity distribution
      const commonPacks = Math.floor(stats.common / 0.6); // 60% of packs will be common
      const uncommonPacks = Math.floor(stats.uncommon / 0.3); // 30% of packs will be uncommon
      const rarePacks = Math.floor(stats.rare / 0.1); // 10% of packs will be rare

      // Take the minimum to ensure we don't run out of any rarity
      const packsAvailable = Math.min(commonPacks, uncommonPacks, rarePacks);
      return { [packSlug]: Math.max(0, packsAvailable) };
    }

    // Get stock for all packs
    const stockData: { [packSlug: string]: number } = {};

    for (const pack of PACKS) {
      const stats = await this.getPackStats(pack.slug);
      // For 1-card packs with random rarity distribution:
      // 60% common, 30% uncommon, 10% rare
      const commonPacks = Math.floor(stats.common / 0.6);
      const uncommonPacks = Math.floor(stats.uncommon / 0.3);
      const rarePacks = Math.floor(stats.rare / 0.1);

      const packsAvailable = Math.min(commonPacks, uncommonPacks, rarePacks);
      stockData[pack.slug] = Math.max(0, packsAvailable);
    }

    return stockData;
  }
}

export const poolService = new PreGenerationPoolService();
