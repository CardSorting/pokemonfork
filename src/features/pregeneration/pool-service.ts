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
   * Draw a pre-generated card from a specific pack pool
   */
  async drawCard(packSlug: string, raritySlot: BoosterCardSlot, userId: string): Promise<number | null> {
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
        )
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
   * Add a pre-generated card to a specific pack pool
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

  /**
   * Duplicate existing cards in the pool for realistic pack simulation
   */
  async duplicateCardsInPool(duplicateConfig?: {
    common: number;
    uncommon: number;
    rare: number;
  }): Promise<{
    duplicated: number;
    details: { common: number; uncommon: number; rare: number };
  }> {
    const config = duplicateConfig || { common: 10, uncommon: 5, rare: 3 };
    
    // Get all current unique cards in the pool
    const uniqueCards = await db
      .select()
      .from(cards)
      .where(
        and(
          eq(cards.pregenerated, true),
          isNull(cards.userId)
        )
      );

    const details = { common: 0, uncommon: 0, rare: 0 };
    let totalDuplicated = 0;

    console.log(`[PoolService] Starting duplication of ${uniqueCards.length} unique cards`);

    for (const card of uniqueCards) {
      const raritySlot = card.raritySlot as BoosterCardSlot;
      const duplicateCount = config[raritySlot] || 1;

      // Create duplicates (excluding the original, so duplicateCount - 1)
      for (let i = 1; i < duplicateCount; i++) {
        const duplicate = { ...card };
        delete duplicate.id; // Remove ID so database generates new one
        delete duplicate.createdAt;
        delete duplicate.updatedAt;

        await db.insert(cards).values({
          ...duplicate,
          source: 'pregenerated-duplicate',
        });

        details[raritySlot]++;
        totalDuplicated++;
      }
    }

    console.log(`[PoolService] Duplicated ${totalDuplicated} cards: ${JSON.stringify(details)}`);
    return { duplicated: totalDuplicated, details };
  }

  /**
   * Calculate available pack stock based on pool cards
   * Returns how many complete packs can be opened for each pack
   */
  async getPackStock(packSlug?: string): Promise<{ [packSlug: string]: number }> {
    if (packSlug) {
      // Get stock for specific pack
      const stats = await this.getPackStats(packSlug);
      const packsAvailable = Math.floor(Math.min(
        stats.common / 3,    // 3 commons per pack (5-card packs)
        stats.uncommon / 1,  // 1 uncommon per pack  
        stats.rare / 1       // 1 rare per pack
      ));
      return { [packSlug]: packsAvailable };
    }

    // Get stock for all packs
    const stockData: { [packSlug: string]: number } = {};
    
    for (const pack of PACKS) {
      const stats = await this.getPackStats(pack.slug);
      const packsAvailable = Math.floor(Math.min(
        stats.common / 3,    // 3 commons per pack (5-card packs)
        stats.uncommon / 1,  // 1 uncommon per pack
        stats.rare / 1       // 1 rare per pack
      ));
      stockData[pack.slug] = packsAvailable;
    }

    return stockData;
  }

  /**
   * Get duplicate statistics for cards in pool
   */
  async getDuplicateStats(): Promise<{
    totalCards: number;
    uniqueNames: number;
    duplicateRatio: number;
    byRarity: { [key in BoosterCardSlot]: { total: number; unique: number } };
  }> {
    // Get all available cards
    const allCards = await db
      .select({
        name: cards.name,
        raritySlot: cards.raritySlot,
      })
      .from(cards)
      .where(
        and(
          eq(cards.pregenerated, true),
          isNull(cards.userId)
        )
      );

    const totalCards = allCards.length;
    const uniqueNames = new Set(allCards.map(c => c.name)).size;
    const duplicateRatio = totalCards / uniqueNames;

    // Calculate by rarity
    const byRarity = {
      common: { total: 0, unique: 0 },
      uncommon: { total: 0, unique: 0 },
      rare: { total: 0, unique: 0 },
    };

    const rarityGroups = allCards.reduce((acc, card) => {
      const slot = card.raritySlot as BoosterCardSlot;
      if (!acc[slot]) acc[slot] = [];
      acc[slot].push(card.name);
      return acc;
    }, {} as { [key in BoosterCardSlot]: string[] });

    for (const [slot, names] of Object.entries(rarityGroups) as [BoosterCardSlot, string[]][]) {
      byRarity[slot].total = names.length;
      byRarity[slot].unique = new Set(names).size;
    }

    return {
      totalCards,
      uniqueNames,
      duplicateRatio,
      byRarity,
    };
  }
}

export const poolService = new PreGenerationPoolService();