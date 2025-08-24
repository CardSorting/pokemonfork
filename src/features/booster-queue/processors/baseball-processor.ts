// Maintainable Baseball Card Processor
import { db } from '../../../db';
import { cards } from '../../../db/schema';
import { generateBaseballCard } from '../../generation/baseball-image-service';
import { generateSeededBaseballPlayerName } from '../../generation/baseball-name-service';
import { assignBaseballPosition } from '../../generation/baseball-position-service';
import {
  CardProcessor,
  CardData,
  ProcessingJob,
  ProcessingResult,
  CardRarity,
  ProcessingError,
  ImageGenerationError,
  DataGenerationError,
} from '../types';

export class BaseballProcessor implements CardProcessor {
  readonly cardType = 'baseball' as const;

  async processCard(job: ProcessingJob): Promise<ProcessingResult> {
    const startTime = Date.now();
    
    try {
      // Step 1: Generate baseball player identity
      const playerIdentity = this.generatePlayerIdentity(job);
      
      // Step 2: Generate card data
      const cardData = this.generateCardData(playerIdentity, job.rarity);
      
      // Step 3: Generate and process images
      const imageResult = await this.generateImages(playerIdentity, job.rarity);
      
      // Step 4: Store in database
      const cardId = await this.storeCard(cardData, imageResult, job);
      
      const processingTime = Date.now() - startTime;
      
      return {
        cardId,
        name: playerIdentity.fullName,
        rarity: job.rarity,
        imageUrl: imageResult.imageUrl,
        thumbnailUrl: imageResult.thumbnailUrl,
        processingTimeMs: processingTime,
        metadata: {
          processor: 'BaseballProcessor',
          originalName: playerIdentity.fullName,
          position: playerIdentity.position,
          ...job.metadata,
        },
      };
      
    } catch (error) {
      throw new ProcessingError(
        `Baseball card processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        job.id,
        error instanceof Error ? error : undefined
      );
    }
  }

  private generatePlayerIdentity(job: ProcessingJob) {
    const position = assignBaseballPosition(
      `job-${job.id}`, // Consistent seed
      job.rarity,
      {
        useSeeded: true,
        rarityInfluence: true,
      }
    );

    const playerName = generateSeededBaseballPlayerName(
      position,
      job.rarity,
      `job-${job.id}-${job.userId}` // Unique per job and user
    );

    return {
      fullName: playerName.fullName,
      firstName: playerName.firstName,
      lastName: playerName.lastName,
      position,
    };
  }

  private generateCardData(
    playerIdentity: ReturnType<typeof this.generatePlayerIdentity>,
    rarity: CardRarity
  ): CardData {
    // Generate baseball-appropriate stats based on rarity
    const rarityStats = {
      common: { hp: 80, moves: 1 },
      uncommon: { hp: 100, moves: 2 },
      rare: { hp: 120, moves: 3 },
    };

    const stats = rarityStats[rarity];
    
    return {
      name: playerIdentity.fullName,
      type: 'Baseball',
      supertype: 'Player',
      rarity,
      hitpoints: stats.hp,
      moves: this.generateBaseballMoves(playerIdentity.position, stats.moves),
      dexEntry: this.generatePlayerDescription(playerIdentity, rarity),
      weakness: [],
      resistance: [],
      retreatCost: 1,
      metadata: {
        position: playerIdentity.position,
        firstName: playerIdentity.firstName,
        lastName: playerIdentity.lastName,
      },
    };
  }

  private generateBaseballMoves(position: string, count: number) {
    const movesByPosition = {
      pitcher: ['Fastball', 'Curveball', 'Slider', 'Changeup'],
      batter: ['Power Swing', 'Line Drive', 'Home Run', 'Base Hit'],
      catcher: ['Block', 'Throw Out', 'Frame Pitch', 'Game Call'],
      infielder: ['Double Play', 'Diving Catch', 'Strong Arm', 'Quick Hands'],
      outfielder: ['Diving Catch', 'Cannon Arm', 'Speed', 'Wall Climb'],
      player: ['Hustle', 'Team Play', 'Clutch Hit', 'Smart Play'],
    };

    const availableMoves = movesByPosition[position as keyof typeof movesByPosition] || movesByPosition.player;
    const selectedMoves = availableMoves.slice(0, count);
    
    return selectedMoves.map((moveName, index) => ({
      name: moveName,
      damage: 20 + (index * 10),
      cost: Math.min(index + 1, 3),
    }));
  }

  private generatePlayerDescription(
    playerIdentity: ReturnType<typeof this.generatePlayerIdentity>,
    rarity: CardRarity
  ): string {
    const rarityDescriptions = {
      common: 'A dedicated baseball player with solid fundamentals.',
      uncommon: 'A skilled athlete known for consistent performance.',
      rare: 'A legendary player with exceptional talent and game-changing abilities.',
    };

    const positionContext = {
      pitcher: 'dominates from the mound',
      batter: 'excels at the plate',
      catcher: 'commands the field from behind home plate',
      infielder: 'showcases incredible defensive skills',
      outfielder: 'covers ground with amazing speed and agility',
      player: 'brings versatility to any position',
    };

    const baseDescription = rarityDescriptions[rarity];
    const positionDesc = positionContext[playerIdentity.position as keyof typeof positionContext] || 'plays with heart and determination';
    
    return `${playerIdentity.fullName} ${positionDesc}. ${baseDescription}`;
  }

  private async generateImages(
    playerIdentity: ReturnType<typeof this.generatePlayerIdentity>,
    rarity: CardRarity
  ): Promise<{ imageUrl?: string; thumbnailUrl?: string }> {
    try {
      const result = await generateBaseballCard(
        playerIdentity.fullName,
        playerIdentity.position,
        rarity
      );

      return {
        imageUrl: result.images?.[0],
        thumbnailUrl: result.thumbs?.[0],
      };
    } catch (error) {
      throw new ImageGenerationError(0, error instanceof Error ? error : new Error('Unknown image generation error'));
    }
  }

  private async storeCard(
    cardData: CardData,
    imageResult: { imageUrl?: string; thumbnailUrl?: string },
    job: ProcessingJob
  ): Promise<number> {
    try {
      const [insertedCard] = await db
        .insert(cards)
        .values({
          name: cardData.name,
          type: cardData.type,
          supertype: cardData.supertype,
          rarity: cardData.rarity,
          hitpoints: cardData.hitpoints,
          moves: cardData.moves,
          dexEntry: cardData.dexEntry,
          weakness: cardData.weakness,
          resistance: cardData.resistance,
          retreatCost: cardData.retreatCost,
          userId: job.userId,
          imageData: JSON.stringify({
            imageUrl: imageResult.imageUrl,
            thumbnailUrl: imageResult.thumbnailUrl,
          }),
          cardEditorState: JSON.stringify(cardData.metadata),
        })
        .returning({ id: cards.id });

      return insertedCard.id;
    } catch (error) {
      throw new DataGenerationError(job.id, error instanceof Error ? error : new Error('Database storage failed'));
    }
  }
}