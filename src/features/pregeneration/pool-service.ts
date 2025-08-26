import { db } from '../../db';
import { cards } from '../../db/schema';
import { eq, and, count, sql, isNull } from 'drizzle-orm';
import { PACKS, type BoosterPack } from '../booster/packs';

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
    targetQuantity: { common: 100, uncommon: 50, rare: 25 },
    lowThreshold: { common: 20, uncommon: 10, rare: 5 },
  };

  /**
   * Get current shared pool statistics
   */
  async getPoolStats(): Promise<PoolStats> {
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
        )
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
      if (slot && stats.hasOwnProperty(slot)) {
        stats[slot] = result.count;
        stats.total += result.count;
      }
    }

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
        )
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
      if (slot && stats.hasOwnProperty(slot)) {
        stats[slot] = result.count;
        stats.total += result.count;
      }
    }

    return stats;
  }

  /**
   * Check which rarity slots need more cards generated (shared pool)
   */
  async getSlotsNeedingGeneration(config?: PoolConfig): Promise<{
    slotsNeeded: { [K in BoosterCardSlot]: number };
  }> {
    const usedConfig = config || PreGenerationPoolService.DEFAULT_CONFIG;
    const stats = await this.getPoolStats();
    
    const slotsNeeded: { [K in BoosterCardSlot]: number } = {
      common: 0,
      uncommon: 0,
      rare: 0,
    };

    for (const slot of ['common', 'uncommon', 'rare'] as BoosterCardSlot[]) {
      if (stats[slot] < usedConfig.lowThreshold[slot]) {
        slotsNeeded[slot] = usedConfig.targetQuantity[slot] - stats[slot];
      }
    }

    return { slotsNeeded };
  }

  /**
   * Legacy method - check which packs need more cards generated
   */
  async getPacksNeedingGeneration(config?: PoolConfig): Promise<{
    packSlug: string;
    slotsNeeded: { [K in BoosterCardSlot]: number };
  }[]> {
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
        if (stats[slot] < usedConfig.lowThreshold[slot]) {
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
   * Draw a pre-generated card from the shared pool
   */
  async drawCard(packSlug: string, raritySlot: BoosterCardSlot, userId: string): Promise<number | null> {
    // Find an available card from shared pool (any pack)
    const availableCards = await db
      .select({ id: cards.id })
      .from(cards)
      .where(
        and(
          eq(cards.pregenerated, true),
          eq(cards.raritySlot, raritySlot),
          isNull(cards.userId),
        )
      )
      .limit(1);

    if (availableCards.length === 0) {
      return null; // No cards available
    }

    const cardId = availableCards[0].id;

    // Assign card to user and update pack context
    await db
      .update(cards)
      .set({
        userId,
        packSlug, // Set the pack context for the drawn card
        pregenerated: false, // No longer in the pre-generated pool
        updatedAt: new Date(),
      })
      .where(eq(cards.id, cardId));

    return cardId;
  }

  /**
   * Draw multiple cards from the pool (for a full pack opening)
   */
  async drawCards(packSlug: string, distribution: BoosterCardSlot[], userId: string): Promise<{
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
   * Add a pre-generated card to the shared pool
   */
  async addToPool(cardData: {
    name: string;
    type: string;
    supertype: string;
    rarity: string;
    hitpoints?: number;
    illustrator?: string;
    dexEntry?: string;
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
    packSlug?: string; // Optional - will be set when drawn
  }): Promise<number> {
    const result = await db
      .insert(cards)
      .values({
        ...cardData,
        packSlug: null, // Will be set when drawn from pool
        pregenerated: true,
        userId: null, // Available for assignment
        isPublic: false, // Not public until assigned to user
        source: 'pregenerated',
      })
      .returning({ id: cards.id });

    return result[0].id;
  }

  /**
   * Clean up old pre-generated cards (optional maintenance)
   */
  async cleanupOldCards(olderThanDays: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    const result = await db
      .delete(cards)
      .where(
        and(
          eq(cards.pregenerated, true),
          eq(cards.userId, null),
          sql`created_at < ${cutoffDate}`
        )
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
      .where(
        and(
          eq(cards.pregenerated, true),
          isNull(cards.userId)
        )
      );

    return result[0]?.count || 0;
  }
}

export const poolService = new PreGenerationPoolService();