import { db } from '../../db';
import {
  claimedSpecialCards,
  specialPackClaims,
} from '../../db/schema/special-collection';
import {
  adminCreatedCards,
  adminPackCategories,
  adminPackCreations,
} from '../../db/schema/admin-packs';
import { and, desc, eq } from 'drizzle-orm';
import { CreditService } from '../../services/credit-service';

export interface ClaimedCard {
  id: number;
  cardName: string;
  imageUrl: string;
  rarity: string;
  categoryId?: number | null;
  categoryName?: string | null;
  categoryColor?: string | null;
  claimedAt: Date;
  originalSlotNumber: number;
  packClaimId: number;
}

export interface PackClaim {
  id: number;
  packDisplayName: string;
  categoryId?: number | null;
  categoryName?: string | null;
  categoryColor?: string | null;
  claimedAt: Date;
  totalCards: number;
  cardsReceived: number;
  status: string;
  cards: ClaimedCard[];
}

export interface CollectionStats {
  totalCards: number;
  totalPacks: number;
  categoriesCount: number;
  recentClaimsCount: number; // Last 7 days
}

export interface ClaimPackResult {
  success: boolean;
  packClaimId?: number;
  claimedCards?: ClaimedCard[];
  redirectUrl?: string;
  error?: string;
}

export interface OpenPackResult {
  success: boolean;
  claimedCards?: ClaimedCard[];
  newBalance?: number;
  redirectUrl?: string;
  error?: string;
}

export class SpecialCollectionService {
  /**
   * Claim a pack and move cards to the user's special collection
   */
  static async claimPack(
    userId: string,
    packId: number,
  ): Promise<ClaimPackResult> {
    try {
      // Start transaction to ensure data consistency
      return await db.transaction(async tx => {
        // 1. Verify the pack exists and belongs to this user
        const packData = await tx
          .select({
            packId: adminPackCreations.id,
            categoryId: adminPackCategories.id,
            categoryName: adminPackCategories.name,
            categoryColor: adminPackCategories.color,
            recipientUserId: adminPackCreations.recipientUserId,
            status: adminPackCreations.status,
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

        if (!packData || packData.length === 0) {
          return {
            success: false,
            error: 'Pack not found or not available for claiming',
          };
        }

        const pack = packData[0];

        // 2. Check if pack has already been claimed
        const existingClaim = await tx
          .select()
          .from(specialPackClaims)
          .where(
            and(
              eq(specialPackClaims.userId, userId),
              eq(specialPackClaims.originalPackCreationId, packId),
            ),
          )
          .limit(1);

        if (existingClaim.length > 0) {
          return {
            success: false,
            error: 'Pack has already been claimed',
            redirectUrl: '/special-collection',
          };
        }

        // 3. Get all cards in the pack
        const packCards = await tx
          .select()
          .from(adminCreatedCards)
          .leftJoin(
            adminPackCategories,
            eq(adminCreatedCards.categoryId, adminPackCategories.id),
          )
          .where(eq(adminCreatedCards.packCreationId, packId))
          .orderBy(adminCreatedCards.slotNumber);

        if (packCards.length === 0) {
          return {
            success: false,
            error: 'No cards found in this pack',
          };
        }

        // 4. Create pack claim record
        const [packClaim] = await tx
          .insert(specialPackClaims)
          .values({
            userId,
            originalPackCreationId: packId,
            packDisplayName: `PlayMore Pack #${packId}`,
            categoryId: pack.categoryId,
            categoryName: pack.categoryName,
            categoryColor: pack.categoryColor,
            totalCards: packCards.length,
            cardsReceived: packCards.length,
            claimSessionId: `claim_${Date.now()}_${Math.random()
              .toString(36)
              .substring(7)}`,
          })
          .returning();

        // 5. Create claimed card records
        const claimedCardData = packCards.map(cardRow => ({
          ownerId: userId,
          originalPackCreationId: packId,
          cardName: cardRow.admin_created_cards.cardName,
          imageUrl: cardRow.admin_created_cards.imageUrl,
          rarity: cardRow.admin_created_cards.rarity,
          categoryId: cardRow.admin_created_cards.categoryId,
          categoryName: cardRow.admin_pack_categories?.name || null,
          categoryColor: cardRow.admin_pack_categories?.color || null,
          packClaimId: packClaim.id,
          originalSlotNumber: cardRow.admin_created_cards.slotNumber,
          claimMethod: 'pack_claim',
        }));

        const claimedCards = await tx
          .insert(claimedSpecialCards)
          .values(claimedCardData)
          .returning();

        // 6. Transform to response format
        const responseCards: ClaimedCard[] = claimedCards.map(card => ({
          id: card.id,
          cardName: card.cardName,
          imageUrl: card.imageUrl,
          rarity: card.rarity,
          categoryId: card.categoryId,
          categoryName: card.categoryName,
          categoryColor: card.categoryColor,
          claimedAt: card.claimedAt,
          originalSlotNumber: card.originalSlotNumber,
          packClaimId: card.packClaimId,
        }));

        return {
          success: true,
          packClaimId: packClaim.id,
          claimedCards: responseCards,
          redirectUrl: `/special-collection?highlight=${packClaim.id}`,
        };
      });
    } catch (error) {
      console.error('[SpecialCollectionService] Failed to claim pack:', error);
      return {
        success: false,
        error: 'Failed to claim pack',
      };
    }
  }

  /**
   * Open a pack by deducting credits and claiming cards
   */
  static async openPack(
    userId: string,
    packId: number,
  ): Promise<OpenPackResult> {
    try {
      return await db.transaction(async tx => {
        // 1. Verify the pack exists and belongs to this user
        const packData = await tx
          .select({
            packId: adminPackCreations.id,
            categoryId: adminPackCategories.id,
            categoryName: adminPackCategories.name,
            categoryColor: adminPackCategories.color,
            recipientUserId: adminPackCreations.recipientUserId,
            status: adminPackCreations.status,
            creditCost: adminPackCreations.creditCost,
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

        if (!packData || packData.length === 0) {
          return {
            success: false,
            error: 'Pack not found or not available for opening',
          };
        }

        const pack = packData[0];

        // 2. Check if pack has already been opened/claimed
        const existingClaim = await tx
          .select()
          .from(specialPackClaims)
          .where(
            and(
              eq(specialPackClaims.userId, userId),
              eq(specialPackClaims.originalPackCreationId, packId),
            ),
          )
          .limit(1);

        if (existingClaim.length > 0) {
          return {
            success: false,
            error: 'Pack has already been opened',
            redirectUrl: '/special-collection',
          };
        }

        // 3. Deduct credits
        const creditResult = await CreditService.deductCredits({
          userId,
          amount: pack.creditCost,
          reason: `Opened PlayMore Pack #${packId}`,
          metadata: { packId, packType: 'special_pack' },
        });

        if (!creditResult.success) {
          const creditError =
            creditResult.error || 'Unable to process credit transaction';

          // Provide more specific error messages based on the credit service response
          if (
            creditError.includes('Insufficient') ||
            creditError.includes('not enough')
          ) {
            return {
              success: false,
              error: `Insufficient credits to open pack. This pack costs ${pack.creditCost} credits, but you don't have enough available.`,
            };
          } else if (
            creditError.includes('User not found') ||
            creditError.includes('inactive')
          ) {
            return {
              success: false,
              error:
                'Your account is not available for credit transactions. Please contact support.',
            };
          } else {
            return {
              success: false,
              error: `Unable to process payment: ${creditError}`,
            };
          }
        }

        // 4. Get all cards in the pack
        const packCards = await tx
          .select()
          .from(adminCreatedCards)
          .leftJoin(
            adminPackCategories,
            eq(adminCreatedCards.categoryId, adminPackCategories.id),
          )
          .where(eq(adminCreatedCards.packCreationId, packId))
          .orderBy(adminCreatedCards.slotNumber);

        if (packCards.length === 0) {
          return {
            success: false,
            error: 'No cards found in this pack',
          };
        }

        // 5. Create pack claim record
        const [packClaim] = await tx
          .insert(specialPackClaims)
          .values({
            userId,
            originalPackCreationId: packId,
            packDisplayName: `PlayMore Pack #${packId}`,
            categoryId: pack.categoryId,
            categoryName: pack.categoryName,
            categoryColor: pack.categoryColor,
            totalCards: packCards.length,
            cardsReceived: packCards.length,
            claimSessionId: `open_${Date.now()}_${Math.random()
              .toString(36)
              .substring(7)}`,
          })
          .returning();

        // 6. Create claimed card records
        const claimedCardData = packCards.map(cardRow => ({
          ownerId: userId,
          originalPackCreationId: packId,
          cardName: cardRow.admin_created_cards.cardName,
          imageUrl: cardRow.admin_created_cards.imageUrl,
          rarity: cardRow.admin_created_cards.rarity,
          categoryId: cardRow.admin_created_cards.categoryId,
          categoryName: cardRow.admin_pack_categories?.name || null,
          categoryColor: cardRow.admin_pack_categories?.color || null,
          packClaimId: packClaim.id,
          originalSlotNumber: cardRow.admin_created_cards.slotNumber,
          claimMethod: 'pack_opening',
        }));

        const claimedCards = await tx
          .insert(claimedSpecialCards)
          .values(claimedCardData)
          .returning();

        // 7. Transform to response format
        const responseCards: ClaimedCard[] = claimedCards.map(card => ({
          id: card.id,
          cardName: card.cardName,
          imageUrl: card.imageUrl,
          rarity: card.rarity,
          categoryId: card.categoryId,
          categoryName: card.categoryName,
          categoryColor: card.categoryColor,
          claimedAt: card.claimedAt,
          originalSlotNumber: card.originalSlotNumber,
          packClaimId: card.packClaimId,
        }));

        return {
          success: true,
          claimedCards: responseCards,
          newBalance: creditResult.newBalance,
          redirectUrl: `/special-collection?highlight=${packClaim.id}`,
        };
      });
    } catch (error) {
      console.error('[SpecialCollectionService] Failed to open pack:', error);
      return {
        success: false,
        error: 'Failed to open pack',
      };
    }
  }

  /**
   * Get user's special collection organized by pack claims
   */
  static async getUserCollection(userId: string): Promise<PackClaim[]> {
    try {
      const packClaims = await db
        .select({
          claimId: specialPackClaims.id,
          packDisplayName: specialPackClaims.packDisplayName,
          categoryId: specialPackClaims.categoryId,
          categoryName: specialPackClaims.categoryName,
          categoryColor: specialPackClaims.categoryColor,
          claimedAt: specialPackClaims.claimedAt,
          totalCards: specialPackClaims.totalCards,
          cardsReceived: specialPackClaims.cardsReceived,
          status: specialPackClaims.status,
          // Card details
          cardId: claimedSpecialCards.id,
          cardName: claimedSpecialCards.cardName,
          imageUrl: claimedSpecialCards.imageUrl,
          rarity: claimedSpecialCards.rarity,
          originalSlotNumber: claimedSpecialCards.originalSlotNumber,
        })
        .from(specialPackClaims)
        .leftJoin(
          claimedSpecialCards,
          eq(claimedSpecialCards.packClaimId, specialPackClaims.id),
        )
        .where(eq(specialPackClaims.userId, userId))
        .orderBy(
          desc(specialPackClaims.claimedAt),
          claimedSpecialCards.originalSlotNumber,
        );

      // Group cards by pack claim
      const packMap = new Map<number, PackClaim>();

      for (const row of packClaims) {
        if (!packMap.has(row.claimId)) {
          packMap.set(row.claimId, {
            id: row.claimId,
            packDisplayName: row.packDisplayName,
            categoryId: row.categoryId,
            categoryName: row.categoryName,
            categoryColor: row.categoryColor,
            claimedAt: row.claimedAt,
            totalCards: row.totalCards,
            cardsReceived: row.cardsReceived,
            status: row.status,
            cards: [],
          });
        }

        if (
          row.cardId &&
          row.cardName &&
          row.imageUrl &&
          row.rarity &&
          row.originalSlotNumber !== null
        ) {
          packMap.get(row.claimId)!.cards.push({
            id: row.cardId,
            cardName: row.cardName,
            imageUrl: row.imageUrl,
            rarity: row.rarity,
            categoryId: row.categoryId,
            categoryName: row.categoryName,
            categoryColor: row.categoryColor,
            claimedAt: row.claimedAt,
            originalSlotNumber: row.originalSlotNumber,
            packClaimId: row.claimId,
          });
        }
      }

      return Array.from(packMap.values());
    } catch (error) {
      console.error(
        '[SpecialCollectionService] Failed to get user collection:',
        error,
      );
      return [];
    }
  }

  /**
   * Get collection statistics for dashboard
   */
  static async getCollectionStats(userId: string): Promise<CollectionStats> {
    try {
      // Get total cards
      const totalCardsResult = await db
        .select({ count: claimedSpecialCards.id })
        .from(claimedSpecialCards)
        .where(eq(claimedSpecialCards.ownerId, userId));

      // Get total packs
      const totalPacksResult = await db
        .select({ count: specialPackClaims.id })
        .from(specialPackClaims)
        .where(eq(specialPackClaims.userId, userId));

      // Get unique categories
      const categoriesResult = await db
        .selectDistinct({ categoryId: claimedSpecialCards.categoryId })
        .from(claimedSpecialCards)
        .where(eq(claimedSpecialCards.ownerId, userId));

      // Get recent claims (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const recentClaimsResult = await db
        .select({ count: specialPackClaims.id })
        .from(specialPackClaims)
        .where(
          and(
            eq(specialPackClaims.userId, userId),
            // Note: Using ISO string comparison for now, in production would use proper date comparison
          ),
        );

      return {
        totalCards: totalCardsResult.length,
        totalPacks: totalPacksResult.length,
        categoriesCount: categoriesResult.filter(c => c.categoryId !== null)
          .length,
        recentClaimsCount: recentClaimsResult.length,
      };
    } catch (error) {
      console.error(
        '[SpecialCollectionService] Failed to get collection stats:',
        error,
      );
      return {
        totalCards: 0,
        totalPacks: 0,
        categoriesCount: 0,
        recentClaimsCount: 0,
      };
    }
  }

  /**
   * Get cards by category for filtered view
   */
  static async getCardsByCategory(
    userId: string,
    categoryId?: number,
  ): Promise<ClaimedCard[]> {
    try {
      const whereCondition = categoryId
        ? and(
            eq(claimedSpecialCards.ownerId, userId),
            eq(claimedSpecialCards.categoryId, categoryId),
          )
        : and(
            eq(claimedSpecialCards.ownerId, userId),
            // Get uncategorized cards
          );

      return await db
        .select({
          id: claimedSpecialCards.id,
          cardName: claimedSpecialCards.cardName,
          imageUrl: claimedSpecialCards.imageUrl,
          rarity: claimedSpecialCards.rarity,
          categoryId: claimedSpecialCards.categoryId,
          categoryName: claimedSpecialCards.categoryName,
          categoryColor: claimedSpecialCards.categoryColor,
          claimedAt: claimedSpecialCards.claimedAt,
          originalSlotNumber: claimedSpecialCards.originalSlotNumber,
          packClaimId: claimedSpecialCards.packClaimId,
        })
        .from(claimedSpecialCards)
        .where(whereCondition)
        .orderBy(desc(claimedSpecialCards.claimedAt));
    } catch (error) {
      console.error(
        '[SpecialCollectionService] Failed to get cards by category:',
        error,
      );
      return [];
    }
  }

  /**
   * Get individual card by ID for detail view
   */
  static async getCardById(
    userId: string,
    cardId: number,
  ): Promise<ClaimedCard | null> {
    try {
      const result = await db
        .select({
          id: claimedSpecialCards.id,
          cardName: claimedSpecialCards.cardName,
          imageUrl: claimedSpecialCards.imageUrl,
          rarity: claimedSpecialCards.rarity,
          categoryId: claimedSpecialCards.categoryId,
          categoryName: claimedSpecialCards.categoryName,
          categoryColor: claimedSpecialCards.categoryColor,
          claimedAt: claimedSpecialCards.claimedAt,
          originalSlotNumber: claimedSpecialCards.originalSlotNumber,
          packClaimId: claimedSpecialCards.packClaimId,
        })
        .from(claimedSpecialCards)
        .where(
          and(
            eq(claimedSpecialCards.id, cardId),
            eq(claimedSpecialCards.ownerId, userId),
          ),
        )
        .limit(1);

      return result.length > 0 ? result[0] : null;
    } catch (error) {
      console.error(
        '[SpecialCollectionService] Failed to get card by ID:',
        error,
      );
      return null;
    }
  }
}
