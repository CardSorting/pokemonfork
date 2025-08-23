import { db } from '../db';
import { generatedCards } from '../db/schema/generated-cards';
import { GeneratedCardData } from '../features/generation/card-service';
import { avg, count, desc, eq, sum } from 'drizzle-orm';

export interface SaveGeneratedCardData {
  userId: string;
  pokemonName: string;
  generatedData: GeneratedCardData;
  generationTimeMs?: number;
  rawAiResponse?: Record<string, any>;
}

export interface SaveGeneratedCardResult {
  success: boolean;
  cardId?: number;
  error?: string;
}

/**
 * Service for managing generated card data persistence
 */
export class GeneratedCardsService {
  /**
   * Save a generated card to the database
   */
  static async saveGeneratedCard(
    data: SaveGeneratedCardData,
  ): Promise<SaveGeneratedCardResult> {
    if (!data.userId?.trim()) {
      return {
        success: false,
        error: 'User ID is required',
      };
    }

    if (!data.pokemonName?.trim()) {
      return {
        success: false,
        error: 'Pokemon name is required',
      };
    }

    if (!data.generatedData) {
      return {
        success: false,
        error: 'Generated data is required',
      };
    }

    try {
      const insertData = {
        userId: data.userId,
        pokemonName: data.pokemonName,

        // Basic card data
        name: data.generatedData.name,
        subname: data.generatedData.subname,
        hitpoints: data.generatedData.hitpoints,
        supertypeId: data.generatedData.supertypeId,
        typeId: data.generatedData.typeId,
        subtypeId: data.generatedData.subtypeId,
        variationId: data.generatedData.variationId,
        rarityId: data.generatedData.rarityId,

        // Type effectiveness
        weaknessTypeId: data.generatedData.weaknessTypeId,
        resistanceTypeId: data.generatedData.resistanceTypeId,
        retreatCost: data.generatedData.retreatCost,

        // Card info
        illustrator: data.generatedData.illustrator,
        cardNumber: data.generatedData.cardNumber,
        totalInSet: data.generatedData.totalInSet,

        // Pokedex data
        dexStats: data.generatedData.dexStats,
        dexEntry: data.generatedData.dexEntry,
        description: data.generatedData.description,

        // Ability data
        hasAbility: data.generatedData.hasAbility ?? false,
        abilityData: data.generatedData.ability,

        // Move data
        move1Data: data.generatedData.move1,
        hasMove2: data.generatedData.hasMove2 ?? false,
        move2Data: data.generatedData.move2,

        // Generation metadata
        generationModel: 'gemini-2.5-flash',
        creditsCost: 25,
        generationTime: data.generationTimeMs,

        // Raw AI response for debugging
        rawAiResponse: data.rawAiResponse,

        // Timestamps will be set automatically by the database
      };

      const result = await db
        .insert(generatedCards)
        .values(insertData)
        .returning({ id: generatedCards.id });

      if (result.length > 0) {
        return {
          success: true,
          cardId: result[0].id,
        };
      } else {
        return {
          success: false,
          error: 'Failed to insert generated card',
        };
      }
    } catch (error) {
      console.error('[GeneratedCardsService.saveGeneratedCard] Error:', error);
      return {
        success: false,
        error: 'Database operation failed',
      };
    }
  }

  /**
   * Get generated cards for a user
   */
  static async getUserGeneratedCards(userId: string, limit = 10, offset = 0) {
    if (!userId?.trim()) {
      return [];
    }

    try {
      const cards = await db
        .select()
        .from(generatedCards)
        .where(eq(generatedCards.userId, userId))
        .orderBy(desc(generatedCards.createdAt))
        .limit(limit)
        .offset(offset);

      return cards;
    } catch (error) {
      console.error(
        '[GeneratedCardsService.getUserGeneratedCards] Error:',
        error,
      );
      return [];
    }
  }

  /**
   * Get statistics about generated cards
   */
  static async getGenerationStats(userId?: string) {
    try {
      const query = db
        .select({
          totalCards: count(generatedCards.id),
          totalCreditsSpent: sum(generatedCards.creditsCost),
          averageGenerationTime: avg(generatedCards.generationTime),
        })
        .from(generatedCards);

      if (userId) {
        query.where(eq(generatedCards.userId, userId));
      }

      const result = await query;
      return (
        result[0] || {
          totalCards: 0,
          totalCreditsSpent: 0,
          averageGenerationTime: 0,
        }
      );
    } catch (error) {
      console.error('[GeneratedCardsService.getGenerationStats] Error:', error);
      return { totalCards: 0, totalCreditsSpent: 0, averageGenerationTime: 0 };
    }
  }
}

// Legacy compatibility
export const generatedCardsService = {
  saveGeneratedCard: GeneratedCardsService.saveGeneratedCard.bind(
    GeneratedCardsService,
  ),
  getUserGeneratedCards: GeneratedCardsService.getUserGeneratedCards.bind(
    GeneratedCardsService,
  ),
  getGenerationStats: GeneratedCardsService.getGenerationStats.bind(
    GeneratedCardsService,
  ),
};
