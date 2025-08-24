// Clean animation processor types
export interface AnimationJob {
  id: number;
  cardId: number;
  imageUrl: string;
  cardData: CardData;
  workerId?: string;
  status?: 'pending' | 'processing' | 'complete' | 'failed';
  animationPrompt?: string;
  result?: AnimationResult;
}

export interface CardData {
  name: string;
  type: string;
  supertype: string;
  subtype?: string;
  dexEntry?: string;
  cardType: 'pokemon' | 'baseball';
}

export interface AnimationResult {
  videoUrl: string;
  replicateUrl: string;
  uploadDetails: {
    key: string;
    size: number;
    contentType: string;
  };
}

export interface AnimationContext {
  job: AnimationJob;
  workerId: string;
}

export interface AnimationProcessor {
  readonly cardType: 'pokemon' | 'baseball';
  generatePrompt(imageUrl: string, cardData: CardData): Promise<string>;
  processAnimation(context: AnimationContext): Promise<AnimationResult>;
}

export class AnimationProcessingError extends Error {
  constructor(
    message: string,
    public readonly jobId: number,
    public readonly cause?: Error
  ) {
    super(message);
    this.name = 'AnimationProcessingError';
  }
}