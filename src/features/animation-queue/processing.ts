// Clean animation processing entry point - maintains backward compatibility
import { animationProcessingService } from './processing-v2';
import type { AnimationJob as LegacyAnimationJob } from './animation-queue';
import { AnimationProcessingError } from './types';

/**
 * Legacy compatibility wrapper for processAnimationJob function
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

// Export new service for direct usage
export { animationProcessingService };