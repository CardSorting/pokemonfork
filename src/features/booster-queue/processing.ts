// Clean processing entry point - maintains backward compatibility while using new architecture
import { BoosterProcessingService } from './processing-v2';

// Create service instance
const boosterProcessingService = new BoosterProcessingService();
import { ProcessingError } from './types';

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

// Export new service for direct usage
export { boosterProcessingService };