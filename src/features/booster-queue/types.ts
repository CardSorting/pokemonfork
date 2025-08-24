export type Job = {
  id: number;
  userId: string;
  baseUrl: string;
  priority?: number;
  type?:
    | 'full_job'
    | 'subtask_name'
    | 'subtask_card'
    | 'subtask_image'
    | 'custom_booster_pack';
  metadata?: Record<string, any>;
  timestamp?: Date;
  retries?: number;
  // Custom booster pack specific fields
  packId?: number;
  quantity?: number;
  purchaseId?: number;
};

// Clean, maintainable processor types
export type CardRarity = 'common' | 'uncommon' | 'rare';
export type CardType = 'pokemon' | 'baseball';

// Core card data structure
export interface CardData {
  name: string;
  type: string;
  supertype: string;
  rarity: CardRarity;
  hitpoints: number;
  moves: any[];
  dexEntry: string;
  weakness?: any[];
  resistance?: any[];
  retreatCost: number;
  metadata: Record<string, any>;
}

// Processing context - clean input
export interface ProcessingJob {
  readonly id: number;
  readonly userId: string;
  readonly packSlug: string;
  readonly rarity: CardRarity;
  readonly cardType: CardType;
  readonly metadata?: Record<string, any>;
}

// Processing result - clean output
export interface ProcessingResult {
  readonly cardId: number;
  readonly name: string;
  readonly rarity: CardRarity;
  readonly imageUrl?: string;
  readonly thumbnailUrl?: string;
  readonly processingTimeMs: number;
  readonly metadata: Record<string, any>;
}

// Processor interface - single responsibility
export interface CardProcessor {
  readonly cardType: CardType;
  processCard(job: ProcessingJob): Promise<ProcessingResult>;
}

// Error types for better error handling
export class ProcessingError extends Error {
  constructor(
    message: string,
    public readonly jobId: number,
    public readonly cause?: Error
  ) {
    super(message);
    this.name = 'ProcessingError';
  }
}

export class ImageGenerationError extends ProcessingError {
  constructor(jobId: number, cause?: Error) {
    super('Failed to generate card image', jobId, cause);
    this.name = 'ImageGenerationError';
  }
}

export class DataGenerationError extends ProcessingError {
  constructor(jobId: number, cause?: Error) {
    super('Failed to generate card data', jobId, cause);
    this.name = 'DataGenerationError';
  }
}

// Rarity distribution utility
export class RarityDistribution {
  private static readonly DEFAULT_WEIGHTS = { common: 0.6, uncommon: 0.3, rare: 0.1 };

  static generate(packSize: number = 10): CardRarity[] {
    const weights = RarityDistribution.DEFAULT_WEIGHTS;
    const distribution: CardRarity[] = [];
    
    const commonCount = Math.floor(packSize * weights.common);
    const uncommonCount = Math.floor(packSize * weights.uncommon);
    const rareCount = packSize - commonCount - uncommonCount;

    distribution.push(...Array(commonCount).fill('common'));
    distribution.push(...Array(uncommonCount).fill('uncommon')); 
    distribution.push(...Array(rareCount).fill('rare'));

    // Shuffle for randomness
    return RarityDistribution.shuffle(distribution);
  }

  private static shuffle<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}
