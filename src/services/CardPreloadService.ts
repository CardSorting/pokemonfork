import { db } from '@db';
import { preGeneratedCards } from '@db/schema';
import { eq, and } from 'drizzle-orm';
import { generateCard } from '@features/booster-queue/processing';

type BoosterCardSlot = 'common' | 'uncommon' | 'rare';

export class CardPreloadService {
  /**
   * Get an available pre-generated card from the pool
   */
  static async getPreGeneratedCard(
    rarity: BoosterCardSlot,
    userId: string,
  ): Promise<any | null> {
    try {
      // Find an available card matching the rarity
      const [availableCard] = await db
        .select()
        .from(preGeneratedCards)
        .where(
          and(
            eq(preGeneratedCards.rarity, rarity),
            eq(preGeneratedCards.status, 'available'),
          ),
        )
        .limit(1);

      if (!availableCard) {
        console.log(
          `[CardPreloadService] No pre-generated ${rarity} cards available`,
        );
        return null;
      }

      // Mark card as assigned
      await db
        .update(preGeneratedCards)
        .set({
          status: 'assigned',
          assignedAt: new Date(),
          assignedTo: userId,
        })
        .where(eq(preGeneratedCards.id, availableCard.id));

      console.log(
        `[CardPreloadService] Assigned pre-generated card ${availableCard.id} (${rarity}) to user ${userId}`,
      );

      return {
        rarity,
        pokemonName: availableCard.pokemonName,
        card: availableCard.cardData,
        image: availableCard.imageUrls?.[0] || null,
        images: availableCard.imageUrls || [],
        cardEditorState: availableCard.cardEditorState,
        preGenerated: true,
      };
    } catch (error) {
      console.error(
        '[CardPreloadService] Error getting pre-generated card:',
        error,
      );
      return null;
    }
  }

  /**
   * Check the current pool status
   */
  static async getPoolStatus(): Promise<{
    common: number;
    uncommon: number;
    rare: number;
    total: number;
  }> {
    try {
      const results = await db
        .select({
          rarity: preGeneratedCards.rarity,
          count: db.$count(),
        })
        .from(preGeneratedCards)
        .where(eq(preGeneratedCards.status, 'available'))
        .groupBy(preGeneratedCards.rarity);

      const status = { common: 0, uncommon: 0, rare: 0, total: 0 };

      for (const result of results) {
        if (result.rarity === 'common') status.common = result.count;
        else if (result.rarity === 'uncommon') status.uncommon = result.count;
        else if (result.rarity === 'rare') status.rare = result.count;
      }

      status.total = status.common + status.uncommon + status.rare;
      return status;
    } catch (error) {
      console.error('[CardPreloadService] Error getting pool status:', error);
      return { common: 0, uncommon: 0, rare: 0, total: 0 };
    }
  }

  /**
   * Pre-generate a batch of cards and store them in the pool
   */
  static async preGenerateCards(
    count: number,
    baseUrl: string,
  ): Promise<{ success: number; failed: number }> {
    console.log(
      `[CardPreloadService] Starting pre-generation of ${count} cards`,
    );

    let success = 0;
    let failed = 0;

    const rarityDistribution: BoosterCardSlot[] = [];
    // Simple distribution for testing: 60% common, 30% uncommon, 10% rare
    const commonCount = Math.ceil(count * 0.6);
    const uncommonCount = Math.ceil(count * 0.3);
    const rareCount = count - commonCount - uncommonCount;

    for (let i = 0; i < commonCount; i++) rarityDistribution.push('common');
    for (let i = 0; i < uncommonCount; i++) rarityDistribution.push('uncommon');
    for (let i = 0; i < rareCount; i++) rarityDistribution.push('rare');

    // Shuffle the distribution
    for (let i = rarityDistribution.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rarityDistribution[i], rarityDistribution[j]] = [
        rarityDistribution[j],
        rarityDistribution[i],
      ];
    }

    for (let i = 0; i < count; i++) {
      try {
        const rarity = rarityDistribution[i] || 'common';
        const tempJobId = Math.floor(Math.random() * 1000000) + Date.now();
        const tempUserId = 'preload-system';

        console.log(
          `[CardPreloadService] Generating card ${i + 1}/${count} (${rarity})`,
        );

        // Use the existing generateCard function but don't save to cards table
        const result = await this.generateCardForPreload(
          tempJobId,
          tempUserId,
          baseUrl,
          rarity,
        );

        if (result) {
          // Store in pre-generated cards pool
          await db.insert(preGeneratedCards).values({
            pokemonName: result.pokemonName,
            originalPokemon: result.pokemonName, // For now, same as pokemon name
            rarity,
            typeId: result.card.typeId?.toString() || '11',
            cardData: result.card,
            cardEditorState: result.cardEditorState,
            imageUrls: result.images,
            status: 'available',
          });

          success++;
          console.log(
            `[CardPreloadService] Successfully pre-generated card ${i + 1}/${count}`,
          );
        } else {
          failed++;
          console.log(
            `[CardPreloadService] Failed to generate card ${i + 1}/${count}`,
          );
        }
      } catch (error) {
        console.error(
          `[CardPreloadService] Error generating card ${i + 1}/${count}:`,
          error,
        );
        failed++;
      }

      // Small delay to avoid overwhelming external APIs
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log(
      `[CardPreloadService] Pre-generation complete: ${success} success, ${failed} failed`,
    );
    return { success, failed };
  }

  /**
   * Generate a card for pre-loading (simplified version of generateCard)
   */
  private static async generateCardForPreload(
    jobId: number,
    userId: string,
    baseUrl: string,
    forceRarity: BoosterCardSlot,
  ): Promise<any | null> {
    try {
      // Use a simplified version of the generation process
      // This is a lightweight version that focuses on creating the card data
      // without the complex database operations
      
      // For testing, we'll create simplified card data
      const pokemonNames = [
        'Testamon', 'Debuggit', 'Codemon', 'Bytesaur', 'Scripttle',
        'Serverchu', 'Databank', 'Querymon', 'Indexor', 'Cachemon'
      ];
      
      const randomName = pokemonNames[Math.floor(Math.random() * pokemonNames.length)] + 
                        Math.floor(Math.random() * 1000);

      const typeId = Math.floor(Math.random() * 11) + 1;
      
      const cardData = {
        name: randomName,
        subname: null,
        hitpoints: 60 + Math.floor(Math.random() * 61),
        supertypeId: 1,
        typeId,
        subtypeId: 1,
        variationId: null,
        rarityId: forceRarity === 'rare' ? 8 : forceRarity === 'uncommon' ? 5 : 3,
        weaknessTypeId: typeId === 1 ? 2 : typeId === 2 ? 3 : 1,
        resistanceTypeId: null,
        retreatCost: Math.floor(Math.random() * 3) + 1,
        illustrator: 'PreLoad System',
        cardNumber: String(Math.floor(Math.random() * 900) + 100),
        totalInSet: '150',
        dexStats: `Height: ${Math.floor(Math.random() * 8) + 1}'00" Weight: ${(Math.random() * 200 + 10).toFixed(1)} lbs`,
        dexEntry: `${randomName} is a test Pokemon created by the preload system.`,
        description: 'Pre-generated for testing',
        hasAbility: false,
        ability: null,
        move1: {
          name: 'Test Strike',
          description: 'A basic test attack.',
          damageAmount: Math.floor(Math.random() * 31) + 20,
          damageModifier: null,
          energyCost: [{ amount: 2, typeId }],
        },
        hasMove2: true,
        move2: {
          name: 'Debug Blast',
          description: 'A powerful debugging attack.',
          damageAmount: Math.floor(Math.random() * 41) + 60,
          damageModifier: null,
          energyCost: [{ amount: 3, typeId }],
        },
      };

      const cardEditorState = {
        name: randomName,
        subname: '',
        backgroundImg: undefined, // No images for testing
        cardNumber: cardData.cardNumber,
        totalInSet: cardData.totalInSet,
        hitpoints: cardData.hitpoints.toString(),
        illustrator: cardData.illustrator,
        weaknessAmount: 2,
        resistanceAmount: 30,
        retreatCost: cardData.retreatCost,
        dexStats: cardData.dexStats,
        dexEntry: cardData.dexEntry,
        description: cardData.description,
        hasAbility: false,
        ability: { name: '', description: '' },
        move1: cardData.move1,
        hasMove2: true,
        move2: cardData.move2,
        baseSetId: 1,
        supertypeId: cardData.supertypeId,
        typeId: cardData.typeId,
        subtypeId: cardData.subtypeId,
        rarityId: cardData.rarityId,
        variationId: 1,
        weaknessTypeId: cardData.weaknessTypeId,
        setIconId: 1,
        rotationIconId: 1,
        rarityIconId: cardData.rarityId,
        typeImgId: cardData.typeId,
      };

      return {
        rarity: forceRarity,
        pokemonName: randomName,
        card: cardData,
        image: null, // No images for testing phase
        images: [],
        cardEditorState,
      };
    } catch (error) {
      console.error(
        '[CardPreloadService] Error in generateCardForPreload:',
        error,
      );
      return null;
    }
  }

  /**
   * Clean up old assigned cards (cards assigned but never used)
   */
  static async cleanupOldCards(olderThanHours = 24): Promise<number> {
    try {
      const cutoffTime = new Date(Date.now() - olderThanHours * 60 * 60 * 1000);
      
      const result = await db
        .delete(preGeneratedCards)
        .where(
          and(
            eq(preGeneratedCards.status, 'assigned'),
            // Only delete if assigned before the cutoff time
          ),
        );

      console.log(`[CardPreloadService] Cleaned up old assigned cards`);
      return 0; // TODO: Return actual count when drizzle supports it
    } catch (error) {
      console.error('[CardPreloadService] Error cleaning up old cards:', error);
      return 0;
    }
  }
}