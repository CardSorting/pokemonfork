// Clean booster processing entry point
import { eq } from 'drizzle-orm';
import { db } from '../../db';
import { boosterJobs, boosterUserState } from '../../db/schema';
import { getPackBySlug } from '../booster/packs';
import { ProcessorRegistry } from './processor-factory';
import {
  ProcessingJob,
  ProcessingResult,
  CardRarity,
  CardType,
  RarityDistribution,
  ProcessingError,
} from './types';

/**
 * Booster Processing Service
 * 
 * Clean, maintainable architecture:
 * - Single responsibility per method
 * - Clear error handling
 * - Type-safe operations  
 * - Minimal dependencies
 * - Easy to test and extend
 */
class BoosterProcessingService {
  
  /**
   * Process a single booster job
   * @param jobId - Database job ID
   * @returns Processing result
   */
  async processJob(jobId: number): Promise<ProcessingResult> {
    try {
      // Step 1: Load and validate job
      const jobData = await this.loadJobData(jobId);
      
      // Step 2: Determine next card rarity
      const rarity = await this.getNextCardRarity(jobData.userId);
      
      // Step 3: Create processing job
      const processingJob = this.createProcessingJob(jobData, rarity);
      
      // Step 4: Process card with appropriate processor
      const result = await this.processCard(processingJob);
      
      // Step 5: Update user state
      await this.updateUserProgress(jobData.userId);
      
      return result;
      
    } catch (error) {
      if (error instanceof ProcessingError) {
        throw error;
      }
      throw new ProcessingError(`Job ${jobId} processing failed`, jobId, error instanceof Error ? error : undefined);
    }
  }

  /**
   * Load job data from database
   */
  private async loadJobData(jobId: number) {
    const jobData = await db
      .select()
      .from(boosterJobs)
      .where(eq(boosterJobs.id, jobId))
      .limit(1);

    if (jobData.length === 0) {
      throw new ProcessingError(`Job ${jobId} not found`, jobId);
    }

    const job = jobData[0];
    const pack = getPackBySlug(job.packSlug);
    
    if (!pack) {
      throw new ProcessingError(`Pack ${job.packSlug} not found`, jobId);
    }

    const cardType = this.normalizeCardType(pack.cardType);

    return {
      id: jobId,
      userId: job.userId,
      packSlug: job.packSlug,
      cardType,
      pack,
    };
  }

  /**
   * Normalize card type to supported values
   */
  private normalizeCardType(cardType?: string): CardType {
    const normalizedType = cardType?.toLowerCase() as CardType;
    
    if (!ProcessorRegistry.isSupported(normalizedType)) {
      return 'pokemon'; // Default fallback
    }
    
    return normalizedType;
  }

  /**
   * Get next card rarity based on user's progression
   */
  private async getNextCardRarity(userId: string): Promise<CardRarity> {
    let userState = await this.getUserState(userId);
    
    // Initialize user state if needed
    if (!userState) {
      userState = await this.initializeUserState(userId);
    }

    // Get next rarity from queue
    const { rarityQueue, queueIndex } = userState;
    
    // Reset queue if exhausted
    if (!rarityQueue || queueIndex >= rarityQueue.length) {
      userState = await this.resetUserQueue(userId);
    }

    return userState.rarityQueue![userState.queueIndex] as CardRarity;
  }

  /**
   * Get user's booster state
   */
  private async getUserState(userId: string) {
    const states = await db
      .select()
      .from(boosterUserState)
      .where(eq(boosterUserState.userId, userId))
      .limit(1);

    return states[0] || null;
  }

  /**
   * Initialize new user state with rarity distribution
   */
  private async initializeUserState(userId: string) {
    const rarityQueue = RarityDistribution.generate(10);
    
    await db.insert(boosterUserState).values({
      userId,
      rarityQueue,
      queueIndex: 0,
    });

    return {
      userId,
      rarityQueue,
      queueIndex: 0,
      id: 0, // Will be set by database
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  /**
   * Reset user's rarity queue
   */
  private async resetUserQueue(userId: string) {
    const rarityQueue = RarityDistribution.generate(10);
    
    await db
      .update(boosterUserState)
      .set({ 
        rarityQueue,
        queueIndex: 0,
        updatedAt: new Date(),
      })
      .where(eq(boosterUserState.userId, userId));

    return {
      userId,
      rarityQueue,
      queueIndex: 0,
      id: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  /**
   * Create processing job from database job
   */
  private createProcessingJob(
    jobData: Awaited<ReturnType<typeof this.loadJobData>>,
    rarity: CardRarity
  ): ProcessingJob {
    return {
      id: jobData.id,
      userId: jobData.userId,
      packSlug: jobData.packSlug || 'default',
      rarity,
      cardType: jobData.cardType,
      metadata: {
        packName: jobData.pack.name,
        timestamp: new Date().toISOString(),
      },
    };
  }

  /**
   * Process card using appropriate processor
   */
  private async processCard(job: ProcessingJob): Promise<ProcessingResult> {
    const processor = ProcessorRegistry.getProcessor(job.cardType);
    
    console.log(`[BoosterProcessingService] Processing ${job.cardType} card with ${processor.constructor.name} for job ${job.id}`);
    
    return await processor.processCard(job);
  }

  /**
   * Update user progress after successful card processing
   */
  private async updateUserProgress(userId: string): Promise<void> {
    // Get current queue index
    const currentState = await this.getUserState(userId);
    const nextIndex = (currentState?.queueIndex || 0) + 1;
    
    await db
      .update(boosterUserState)
      .set({
        queueIndex: nextIndex,
        updatedAt: new Date(),
      })
      .where(eq(boosterUserState.userId, userId));
  }
}

// Export singleton instance
export const boosterProcessingService = new BoosterProcessingService();

/**
 * Legacy compatibility wrapper for generateCard function
 * 
 * This maintains the existing interface while using the new clean architecture internally.
 * Can be gradually migrated by updating callers to use boosterProcessingService directly.
 */
export async function generateCard(
  jobId: number,
  userId: string,
  baseUrl: string,
): Promise<{
  rarity: string;
  pokemonName: string; 
  card: any;
  image: string | null;
  images: string[];
  createdCardId: string | null;
  cardEditorState: any;
}> {
  try {
    const result = await boosterProcessingService.processJob(jobId);
    
    // Transform new result format to legacy format
    return {
      rarity: result.rarity,
      pokemonName: result.name, // Works for both Pokemon and Baseball names
      card: result.metadata,
      image: result.imageUrl || null,
      images: result.imageUrl ? [result.imageUrl] : [],
      createdCardId: result.cardId.toString(),
      cardEditorState: result.metadata,
    };
    
  } catch (error) {
    if (error instanceof ProcessingError) {
      throw error;
    }
    throw new ProcessingError(`Legacy wrapper failed for job ${jobId}`, jobId, error instanceof Error ? error : undefined);
  }
}