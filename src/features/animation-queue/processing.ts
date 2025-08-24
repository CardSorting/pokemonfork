// Clean animation processing entry point
import { db } from '../../db';
import { animationJobs } from '../../db/schema/animation-jobs';
import { eq } from 'drizzle-orm';
import { AnimationProcessorRegistry } from './processor-factory';
import {
  AnimationJob,
  AnimationContext,
  AnimationResult,
  AnimationProcessingError,
} from './types';
import type { AnimationJob as LegacyAnimationJob } from './animation-queue';

/**
 * Animation Processing Service
 * 
 * Clean, maintainable architecture for processing card animations:
 * - Delegates to appropriate processor based on card type
 * - Handles job lifecycle management
 * - Provides structured error handling
 * - Easy to test and extend
 */
class AnimationProcessingService {

  /**
   * Process an animation job with appropriate processor
   */
  async processJob(job: AnimationJob, workerId: string): Promise<void> {
    const context: AnimationContext = { job, workerId };
    
    console.log(
      `[AnimationProcessingService] Processing job ${job.id} for ${job.cardData.cardType} card: ${job.cardData.name}`,
    );

    try {
      // Update job status to processing
      await this.updateJobStatus(job.id, 'processing', workerId);

      // Get appropriate processor for card type
      const processor = AnimationProcessorRegistry.getProcessor(job.cardData.cardType);
      console.log(
        `[AnimationProcessingService] Using ${processor.constructor.name} for job ${job.id}`,
      );

      // Process animation with selected processor
      const result = await processor.processAnimation(context);

      // Mark job as completed
      await this.completeJob(job.id, result);

      console.log(
        `[AnimationProcessingService] ✅ Job ${job.id} completed successfully`,
      );

    } catch (error) {
      await this.handleJobError(job.id, error);
      throw error; // Re-throw for worker error handling
    }
  }

  /**
   * Update job status in database
   */
  private async updateJobStatus(
    jobId: number,
    status: 'pending' | 'processing' | 'complete' | 'failed',
    workerId?: string,
  ): Promise<void> {
    const updateData: any = {
      status,
      updatedAt: new Date(),
    };

    if (workerId) {
      updateData.workerId = workerId;
    }

    await db
      .update(animationJobs)
      .set(updateData)
      .where(eq(animationJobs.id, jobId));
  }

  /**
   * Mark job as completed with result data
   */
  private async completeJob(jobId: number, result: AnimationResult): Promise<void> {
    await db
      .update(animationJobs)
      .set({
        status: 'complete',
        result: result,
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(animationJobs.id, jobId));
  }

  /**
   * Handle job processing errors
   */
  private async handleJobError(jobId: number, error: unknown): Promise<void> {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    console.error(
      `[AnimationProcessingService] ❌ Job ${jobId} failed: ${errorMessage}`,
      error instanceof AnimationProcessingError ? {
        type: error.name,
        cause: error.cause?.message,
      } : error,
    );

    await db
      .update(animationJobs)
      .set({
        status: 'failed',
        error: errorMessage,
        updatedAt: new Date(),
      })
      .where(eq(animationJobs.id, jobId));
  }

  /**
   * Get processor statistics for monitoring
   */
  getProcessorStats() {
    return AnimationProcessorRegistry.getStats();
  }
}

// Export singleton instance
export const animationProcessingService = new AnimationProcessingService();

/**
 * Legacy compatibility function for processAnimationJob
 * 
 * Maintains the existing interface while using the new clean architecture internally.
 * Automatically detects card type and delegates to appropriate processor.
 */
export async function processAnimationJob(
  job: LegacyAnimationJob,
  workerId: string,
): Promise<void> {
  try {
    // Ensure cardData has cardType for processor selection
    const enhancedJob = {
      ...job,
      cardData: {
        ...job.cardData,
        // Determine card type from existing data if not explicitly set
        cardType: (detectCardTypeFromData(job.cardData) || 'pokemon') as 'pokemon' | 'baseball',
      },
    };

    // Use new clean processing service
    await animationProcessingService.processJob(enhancedJob, workerId);
    
  } catch (error) {
    if (error instanceof AnimationProcessingError) {
      throw error;
    }
    throw new AnimationProcessingError(
      `Legacy animation wrapper failed for job ${job.id}`,
      job.id,
      error instanceof Error ? error : undefined
    );
  }
}

/**
 * Detect card type from card data for backward compatibility
 */
function detectCardTypeFromData(cardData: any): string | null {
  // Check for baseball indicators
  if (
    cardData.type === 'Baseball' ||
    cardData.supertype === 'Player' ||
    ['Pitcher', 'Batter', 'Catcher', 'Infielder', 'Outfielder'].includes(cardData.type)
  ) {
    return 'baseball';
  }

  // Check for Pokemon indicators
  if (
    cardData.supertype === 'Pokemon' ||
    ['Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark', 'Steel', 'Fairy', 'Fighting', 'Poison', 'Ground', 'Flying', 'Bug', 'Rock', 'Ghost', 'Normal'].includes(cardData.type)
  ) {
    return 'pokemon';
  }

  // Default to Pokemon for backward compatibility
  return 'pokemon';
}