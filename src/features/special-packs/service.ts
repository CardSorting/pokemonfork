import { db } from '../../db';
import {
  adminCreatedCards,
  adminPackCategories,
  adminPackCreations,
} from '../../db/schema/admin-packs';
import { and, eq, isNull, or } from 'drizzle-orm';

export interface SpecialPackCategory {
  id: number;
  name: string;
  description?: string | null;
  color: string | null;
  packCount: number; // Number of available packs in this category for the user
}

export interface SpecialPack {
  id: number;
  categoryId?: number | null;
  categoryName?: string;
  categoryColor?: string | null;
  creditCost?: number;
  cards: Array<{
    id: number;
    name: string;
    imageUrl: string;
    rarity: string;
  }>;
  createdAt: Date;
}

export interface ClaimResult {
  success: boolean;
  pack?: SpecialPack;
  error?: string;
}

export class SpecialPackService {
  /**
   * Get all categories that have available packs for a specific user
   */
  static async getAvailableCategories(
    userId: string,
  ): Promise<SpecialPackCategory[]> {
    try {
      // Get all pack creations for this user that are completed
      const userPacks = await db
        .select({
          categoryId: adminCreatedCards.categoryId,
          categoryName: adminPackCategories.name,
          categoryDescription: adminPackCategories.description,
          categoryColor: adminPackCategories.color,
          packCreationId: adminCreatedCards.packCreationId,
        })
        .from(adminCreatedCards)
        .leftJoin(
          adminPackCategories,
          eq(adminCreatedCards.categoryId, adminPackCategories.id),
        )
        .leftJoin(
          adminPackCreations,
          eq(adminCreatedCards.packCreationId, adminPackCreations.id),
        )
        .where(
          and(
            eq(adminCreatedCards.ownerId, userId),
            eq(adminPackCreations.status, 'completed'),
          ),
        );

      // Group by category and count unique packs
      const categoryMap = new Map<string, SpecialPackCategory>();

      for (const pack of userPacks) {
        const categoryKey = pack.categoryId
          ? pack.categoryId.toString()
          : 'uncategorized';
        const categoryName = pack.categoryName || 'Special Cards';

        if (!categoryMap.has(categoryKey)) {
          categoryMap.set(categoryKey, {
            id: pack.categoryId || 0,
            name: categoryName,
            description: pack.categoryDescription,
            color: pack.categoryColor,
            packCount: 0,
          });
        }

        // Count unique pack creation IDs
        const existing = categoryMap.get(categoryKey)!;
        const packIds = new Set<number>();

        // We need to recount properly - let's get unique pack IDs for this category
        const categoryPacks = userPacks.filter(
          p => (p.categoryId || 0) === (pack.categoryId || 0),
        );
        categoryPacks.forEach(p => packIds.add(p.packCreationId));
        existing.packCount = packIds.size;
      }

      return Array.from(categoryMap.values()).filter(cat => cat.packCount > 0);
    } catch (error) {
      console.error(
        '[SpecialPackService] Failed to get available categories:',
        error,
      );
      return [];
    }
  }

  /**
   * Get all available packs for a user in a specific category
   */
  static async getPacksByCategory(
    userId: string,
    categoryId?: number,
  ): Promise<SpecialPack[]> {
    try {
      // Build the where condition based on whether we're filtering by category
      const whereCondition =
        categoryId && categoryId > 0
          ? and(
              eq(adminCreatedCards.ownerId, userId),
              eq(adminPackCreations.status, 'completed'),
              eq(adminCreatedCards.categoryId, categoryId),
            )
          : and(
              eq(adminCreatedCards.ownerId, userId),
              eq(adminPackCreations.status, 'completed'),
              or(
                isNull(adminCreatedCards.categoryId),
                eq(adminCreatedCards.categoryId, 0),
              ),
            );

      const packData = await db
        .select({
          packCreationId: adminCreatedCards.packCreationId,
          cardId: adminCreatedCards.id,
          cardName: adminCreatedCards.cardName,
          imageUrl: adminCreatedCards.imageUrl,
          rarity: adminCreatedCards.rarity,
          categoryId: adminCreatedCards.categoryId,
          categoryName: adminPackCategories.name,
          categoryColor: adminPackCategories.color,
          creditCost: adminPackCreations.creditCost,
          createdAt: adminPackCreations.createdAt,
        })
        .from(adminCreatedCards)
        .leftJoin(
          adminPackCategories,
          eq(adminCreatedCards.categoryId, adminPackCategories.id),
        )
        .leftJoin(
          adminPackCreations,
          eq(adminCreatedCards.packCreationId, adminPackCreations.id),
        )
        .where(whereCondition)
        .orderBy(adminPackCreations.createdAt);

      // Group cards by pack creation ID
      const packMap = new Map<number, SpecialPack>();

      for (const row of packData) {
        if (!packMap.has(row.packCreationId)) {
          packMap.set(row.packCreationId, {
            id: row.packCreationId,
            categoryId: row.categoryId,
            categoryName: row.categoryName || 'Special Cards',
            creditCost: row.creditCost || undefined,
            categoryColor: row.categoryColor,
            cards: [],
            createdAt: row.createdAt || new Date(),
          });
        }

        packMap.get(row.packCreationId)!.cards.push({
          id: row.cardId,
          name: row.cardName,
          imageUrl: row.imageUrl,
          rarity: row.rarity,
        });
      }

      return Array.from(packMap.values());
    } catch (error) {
      console.error(
        '[SpecialPackService] Failed to get packs by category:',
        error,
      );
      return [];
    }
  }

  /**
   * Claim a specific pack (for future implementation - currently packs are auto-assigned)
   */
  static async claimPack(userId: string, packId: number): Promise<ClaimResult> {
    try {
      // Verify the pack belongs to this user and is available
      const packCards = await db
        .select()
        .from(adminCreatedCards)
        .leftJoin(
          adminPackCreations,
          eq(adminCreatedCards.packCreationId, adminPackCreations.id),
        )
        .where(
          and(
            eq(adminCreatedCards.packCreationId, packId),
            eq(adminCreatedCards.ownerId, userId),
            eq(adminPackCreations.status, 'completed'),
          ),
        );

      if (packCards.length === 0) {
        return {
          success: false,
          error: 'Pack not found or not available for this user',
        };
      }

      // For now, packs are automatically "claimed" when created by admin
      // This method exists for future enhancement (e.g., claiming system, notifications, etc.)

      const pack: SpecialPack = {
        id: packId,
        categoryId: packCards[0].admin_created_cards.categoryId,
        cards: packCards.map(row => ({
          id: row.admin_created_cards.id,
          name: row.admin_created_cards.cardName,
          imageUrl: row.admin_created_cards.imageUrl,
          rarity: row.admin_created_cards.rarity,
        })),
        createdAt: packCards[0].admin_pack_creations?.createdAt || new Date(),
      };

      return {
        success: true,
        pack,
      };
    } catch (error) {
      console.error('[SpecialPackService] Failed to claim pack:', error);
      return {
        success: false,
        error: 'Failed to claim pack',
      };
    }
  }

  /**
   * Get individual pack details for viewing/opening
   */
  static async getPackDetails(userId: string, packId: number) {
    try {
      const packResult = await db
        .select({
          id: adminPackCreations.id,
          categoryId: adminCreatedCards.categoryId,
          categoryName: adminPackCategories.name,
          categoryColor: adminPackCategories.color,
          creditCost: adminPackCreations.creditCost,
          totalCards: adminPackCreations.totalCards,
          status: adminPackCreations.status,
          createdAt: adminPackCreations.createdAt,
        })
        .from(adminPackCreations)
        .leftJoin(
          adminCreatedCards,
          eq(adminCreatedCards.packCreationId, adminPackCreations.id),
        )
        .leftJoin(
          adminPackCategories,
          eq(adminCreatedCards.categoryId, adminPackCategories.id),
        )
        .where(
          and(
            eq(adminPackCreations.id, packId),
            eq(adminPackCreations.recipientUserId, userId),
            eq(adminPackCreations.status, 'completed'),
          ),
        )
        .limit(1);

      if (!packResult || packResult.length === 0) {
        return null;
      }

      const pack = packResult[0];

      // Get cards in the pack
      const cards = await db
        .select({
          id: adminCreatedCards.id,
          name: adminCreatedCards.cardName,
          imageUrl: adminCreatedCards.imageUrl,
          rarity: adminCreatedCards.rarity,
        })
        .from(adminCreatedCards)
        .where(eq(adminCreatedCards.packCreationId, packId))
        .orderBy(adminCreatedCards.slotNumber);

      return {
        id: pack.id,
        categoryId: pack.categoryId,
        categoryName: pack.categoryName,
        categoryColor: pack.categoryColor,
        creditCost: pack.creditCost,
        totalCards: pack.totalCards,
        status: pack.status,
        createdAt: pack.createdAt,
        cards: cards,
      };
    } catch (error) {
      console.error('[SpecialPackService] Failed to get pack details:', error);
      return null;
    }
  }

  /**
   * Get all categories (for navigation/routing purposes)
   */
  static async getAllActiveCategories(): Promise<
    Array<{ id: number; name: string; color: string | null }>
  > {
    try {
      return await db
        .select({
          id: adminPackCategories.id,
          name: adminPackCategories.name,
          color: adminPackCategories.color,
        })
        .from(adminPackCategories)
        .where(eq(adminPackCategories.isActive, true))
        .orderBy(adminPackCategories.name);
    } catch (error) {
      console.error(
        '[SpecialPackService] Failed to get all categories:',
        error,
      );
      return [];
    }
  }
}
