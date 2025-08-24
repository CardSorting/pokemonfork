// Clean, maintainable processor factory
import { CardProcessor, CardType, ProcessingError } from './types';
import { BaseballProcessor } from './processors/baseball-processor';
import { PokemonProcessor } from './processors/pokemon-processor';

/**
 * Processor Registry - Manages card processors with clean interfaces
 * 
 * Benefits:
 * - Type-safe processor selection
 * - Easy to extend with new card types
 * - Centralized processor management
 * - Fail-fast error handling
 */
export class ProcessorRegistry {
  private static readonly processors = new Map<CardType, CardProcessor>([
    ['baseball', new BaseballProcessor()],
    ['pokemon', new PokemonProcessor()],
  ]);

  /**
   * Get processor for a specific card type
   * @param cardType - The type of card to process
   * @returns Processor instance
   * @throws ProcessingError if card type is not supported
   */
  static getProcessor(cardType: CardType): CardProcessor {
    const processor = ProcessorRegistry.processors.get(cardType);
    
    if (!processor) {
      throw new ProcessingError(
        `Unsupported card type: ${cardType}. Supported types: ${ProcessorRegistry.getSupportedTypes().join(', ')}`,
        0 // No specific job ID for this error
      );
    }

    return processor;
  }

  /**
   * Get all supported card types
   */
  static getSupportedTypes(): CardType[] {
    return Array.from(ProcessorRegistry.processors.keys());
  }

  /**
   * Check if a card type is supported
   */
  static isSupported(cardType: string): cardType is CardType {
    return ProcessorRegistry.processors.has(cardType as CardType);
  }

  /**
   * Get processor statistics for monitoring/debugging
   */
  static getStats() {
    return {
      totalProcessors: ProcessorRegistry.processors.size,
      supportedTypes: ProcessorRegistry.getSupportedTypes(),
      processors: Array.from(ProcessorRegistry.processors.entries()).map(([type, processor]) => ({
        type,
        processorClass: processor.constructor.name,
      })),
    };
  }

  /**
   * Register a new processor (for testing or future extensions)
   * @param cardType - Card type to register
   * @param processor - Processor instance
   */
  static registerProcessor(cardType: CardType, processor: CardProcessor): void {
    if (processor.cardType !== cardType) {
      throw new Error(`Processor card type mismatch: expected ${cardType}, got ${processor.cardType}`);
    }
    
    ProcessorRegistry.processors.set(cardType, processor);
  }
}