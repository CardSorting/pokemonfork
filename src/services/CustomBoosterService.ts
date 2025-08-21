import { db } from '@db';
import { 
  customBoosterPacks, 
  customBoosterPackCards,
  cards,
  users
} from '@db/schema';
import { eq, sql } from 'drizzle-orm';
import { addJobToQueue } from '@features/booster-queue/manager';
import { type Job } from '@features/booster-queue/pg-boss-queue';

export class CustomBoosterService {
  /**
   * Add a custom booster pack opening job to the queue
   */
  static async addCustomPackOpeningJob(
    userId: string,
    packId: number,
    quantity: number = 1,
    purchaseId?: number,
    baseUrl: string = process.env.NEXTAUTH_URL || 'http://localhost:3000'
  ): Promise<{ jobId: number; success: boolean }> {
    try {
      // Generate a unique job ID
      const jobId = Math.floor(Math.random() * 1000000) + Date.now();
      
      const job: Job = {
        id: jobId,
        userId,
        baseUrl,
        type: 'custom_booster_pack',
        priority: 5,
        packId,
        quantity,
        purchaseId,
        metadata: {
          packId,
          quantity,
          purchaseId,
          createdAt: new Date().toISOString()
        }
      };

      const success = await addJobToQueue(job);
      
      return {
        jobId,
        success
      };
    } catch (error) {
      console.error('Failed to add custom pack opening job:', error);
      return {
        jobId: -1,
        success: false
      };
    }
  }

  /**
   * Process a custom booster pack opening job
   */
  static async processCustomPackOpening(job: Job): Promise<any[]> {
    if (!job.packId || !job.quantity) {
      throw new Error('Invalid custom pack job: missing packId or quantity');
    }

    try {
      // Get pack details
      const [pack] = await db
        .select({
          id: customBoosterPacks.id,
          name: customBoosterPacks.name,
          packSize: customBoosterPacks.packSize,
          creatorUserId: customBoosterPacks.creatorUserId
        })
        .from(customBoosterPacks)
        .where(eq(customBoosterPacks.id, job.packId));

      if (!pack) {
        throw new Error(`Custom pack ${job.packId} not found`);
      }

      // Get all cards in the pack with their weights
      const packCards = await db
        .select({
          cardId: customBoosterPackCards.cardId,
          weight: customBoosterPackCards.weight,
          card: {
            id: cards.id,
            name: cards.name,
            type: cards.type,
            rarity: cards.rarity,
            imageData: cards.imageData,
            userId: cards.userId
          }
        })
        .from(customBoosterPackCards)
        .innerJoin(cards, eq(customBoosterPackCards.cardId, cards.id))
        .where(eq(customBoosterPackCards.packId, job.packId));

      if (packCards.length === 0) {
        throw new Error(`No cards found in custom pack ${job.packId}`);
      }

      const results = [];

      // Open each pack
      for (let packIndex = 0; packIndex < job.quantity; packIndex++) {
        const selectedCards = this.selectRandomCards(packCards, pack.packSize);
        
        // Create copies of the selected cards for the user
        const copiedCards = await this.copyCardsForUser(selectedCards, job.userId);
        
        results.push({
          packIndex: packIndex + 1,
          packName: pack.name,
          cards: copiedCards
        });
      }

      return results;
    } catch (error) {
      console.error('Failed to process custom pack opening:', error);
      throw error;
    }
  }

  /**
   * Select random cards from a pack based on weights
   */
  private static selectRandomCards(
    packCards: Array<{ cardId: number; weight: number; card: any }>,
    packSize: number
  ): Array<{ cardId: number; card: any }> {
    // Create a weighted array
    const weightedCards: Array<{ cardId: number; card: any }> = [];
    
    for (const packCard of packCards) {
      for (let i = 0; i < packCard.weight; i++) {
        weightedCards.push({
          cardId: packCard.cardId,
          card: packCard.card
        });
      }
    }

    // Select random cards without replacement
    const selected: Array<{ cardId: number; card: any }> = [];
    const availableCards = [...weightedCards];
    
    for (let i = 0; i < Math.min(packSize, packCards.length); i++) {
      if (availableCards.length === 0) break;
      
      const randomIndex = Math.floor(Math.random() * availableCards.length);
      const selectedCard = availableCards[randomIndex];
      
      selected.push(selectedCard);
      
      // Remove all instances of this card to prevent duplicates
      for (let j = availableCards.length - 1; j >= 0; j--) {
        if (availableCards[j].cardId === selectedCard.cardId) {
          availableCards.splice(j, 1);
        }
      }
    }

    return selected;
  }

  /**
   * Copy selected cards to the user's collection
   */
  private static async copyCardsForUser(
    selectedCards: Array<{ cardId: number; card: any }>,
    userId: string
  ): Promise<any[]> {
    const copiedCards = [];

    for (const selected of selectedCards) {
      const originalCard = selected.card;
      
      // Create a new card entry for the user
      const [newCard] = await db
        .insert(cards)
        .values({
          userId,
          name: originalCard.name,
          type: originalCard.type,
          supertype: originalCard.supertype || 'Pokémon',
          rarity: originalCard.rarity,
          imageData: originalCard.imageData,
          isPublic: false, // User can choose to make it public later
          // Copy other relevant fields as needed
        })
        .returning();

      copiedCards.push(newCard);
    }

    return copiedCards;
  }

  /**
   * Get custom pack opening results for a job
   */
  static async getOpeningResults(jobId: number, userId: string): Promise<any> {
    // This would typically be stored in a job results table
    // For now, we'll return a placeholder
    return {
      jobId,
      status: 'completed',
      results: []
    };
  }
}