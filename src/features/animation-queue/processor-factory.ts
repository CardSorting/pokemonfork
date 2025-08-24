// Animation processor factory
import { AnimationProcessor, AnimationProcessingError } from './types';
import { PokemonAnimationProcessor } from './processors/pokemon-animation-processor';
import { BaseballAnimationProcessor } from './processors/baseball-animation-processor';

/**
 * Animation Processor Registry
 * 
 * Manages animation processors for different card types with clean interfaces
 */
export class AnimationProcessorRegistry {
  private static readonly processors = new Map<string, AnimationProcessor>([
    ['pokemon', new PokemonAnimationProcessor()],
    ['baseball', new BaseballAnimationProcessor()],
  ]);

  /**
   * Get processor for a specific card type
   */
  static getProcessor(cardType: string): AnimationProcessor {
    const normalizedType = cardType?.toLowerCase();
    const processor = AnimationProcessorRegistry.processors.get(normalizedType);
    
    if (!processor) {
      // Default to Pokemon processor for backward compatibility
      const defaultProcessor = AnimationProcessorRegistry.processors.get('pokemon')!;
      console.warn(`[AnimationProcessorRegistry] Unknown card type '${cardType}', defaulting to Pokemon processor`);
      return defaultProcessor;
    }

    return processor;
  }

  /**
   * Get all supported card types
   */
  static getSupportedTypes(): string[] {
    return Array.from(AnimationProcessorRegistry.processors.keys());
  }

  /**
   * Check if a card type is supported
   */
  static isSupported(cardType: string): boolean {
    return AnimationProcessorRegistry.processors.has(cardType?.toLowerCase());
  }

  /**
   * Get processor statistics
   */
  static getStats() {
    return {
      totalProcessors: AnimationProcessorRegistry.processors.size,
      supportedTypes: AnimationProcessorRegistry.getSupportedTypes(),
      processors: Array.from(AnimationProcessorRegistry.processors.entries()).map(([type, processor]) => ({
        type,
        processorClass: processor.constructor.name,
      })),
    };
  }

  /**
   * Register a new processor (for testing or extensions)
   */
  static registerProcessor(cardType: string, processor: AnimationProcessor): void {
    if (processor.cardType !== cardType) {
      throw new Error(`Processor card type mismatch: expected ${cardType}, got ${processor.cardType}`);
    }
    
    AnimationProcessorRegistry.processors.set(cardType.toLowerCase(), processor);
  }
}