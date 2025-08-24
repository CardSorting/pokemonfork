// Maintainable Pokemon Card Processor
import { db } from '../../../db';
import { cards } from '../../../db/schema';
import { getRandomUniquePokemonWithOriginal } from '../../../utils/pokemon-pool';
import { generateImagePrompt } from '../../prompts/image-prompts';
import { generateSimpleCardData } from '../../generation/card-service';
import { generateAndStoreImages } from '../../generation/image-service';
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

export class PokemonProcessor implements CardProcessor {
  readonly cardType = 'pokemon' as const;

  async processCard(job: ProcessingJob): Promise<ProcessingResult> {
    const startTime = Date.now();
    
    try {
      // Step 1: Generate Pokemon identity
      const pokemonIdentity = await this.generatePokemonIdentity();
      
      // Step 2: Generate card data
      const cardData = await this.generateCardData(pokemonIdentity, job.rarity);
      
      // Step 3: Generate and process images
      const imageResult = await this.generateImages(pokemonIdentity.originalName, cardData.type, job.rarity);
      
      // Step 4: Store in database
      const cardId = await this.storeCard(cardData, imageResult, job);
      
      const processingTime = Date.now() - startTime;
      
      return {
        cardId,
        name: pokemonIdentity.uniqueName,
        rarity: job.rarity,
        imageUrl: imageResult.imageUrl,
        thumbnailUrl: imageResult.thumbnailUrl,
        processingTimeMs: processingTime,
        metadata: {
          processor: 'PokemonProcessor',
          originalName: pokemonIdentity.originalName,
          uniqueName: pokemonIdentity.uniqueName,
          ...job.metadata,
        },
      };
      
    } catch (error) {
      throw new ProcessingError(
        `Pokemon card processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        job.id,
        error instanceof Error ? error : undefined
      );
    }
  }

  private async generatePokemonIdentity(): Promise<{
    uniqueName: string;
    originalName: string;
  }> {
    try {
      return await getRandomUniquePokemonWithOriginal('');
    } catch (error) {
      // Fallback if Pokemon generation fails
      return {
        uniqueName: `GeneratedMon${Date.now()}`,
        originalName: 'Pikachu',
      };
    }
  }

  private async generateCardData(
    pokemonIdentity: { uniqueName: string; originalName: string },
    rarity: CardRarity
  ): Promise<CardData> {
    try {
      // Generate card data based on original Pokemon, then customize
      const baseCardData = await generateSimpleCardData(pokemonIdentity.originalName);
      
      // Customize with unique name and handle various card data structures
      return {
        name: pokemonIdentity.uniqueName,
        type: (baseCardData as any).type || 'Normal',
        supertype: 'Pokemon',
        rarity,
        hitpoints: this.adjustHpForRarity((baseCardData as any).hp || (baseCardData as any).hitpoints || 80, rarity),
        moves: this.processMovesForRarity(this.extractMoves(baseCardData), rarity),
        dexEntry: this.generatePokemonDescription(pokemonIdentity, rarity),
        weakness: (baseCardData as any).weaknesses || [],
        resistance: (baseCardData as any).resistances || [],
        retreatCost: this.extractRetreatCost(baseCardData),
        metadata: {
          originalName: pokemonIdentity.originalName,
          generation: 'unique',
        },
      };
    } catch (error) {
      // Fallback card data
      return this.generateFallbackCardData(pokemonIdentity, rarity);
    }
  }

  private extractMoves(cardData: any): any[] {
    // Handle various move structures from card data
    if (cardData.moves && Array.isArray(cardData.moves)) {
      return cardData.moves;
    }
    
    // Extract from individual move fields (move1, move2, etc.)
    const moves = [];
    for (let i = 1; i <= 4; i++) {
      const moveKey = `move${i}` as keyof typeof cardData;
      if (cardData[moveKey]) {
        moves.push({
          name: cardData[moveKey],
          damage: 20 + (i * 10),
          cost: i,
        });
      }
    }
    
    return moves;
  }

  private extractRetreatCost(cardData: any): number {
    if (cardData.retreatCost) {
      if (Array.isArray(cardData.retreatCost)) {
        return cardData.retreatCost[0]?.amount || 1;
      }
      if (typeof cardData.retreatCost === 'number') {
        return cardData.retreatCost;
      }
    }
    return 1;
  }

  private adjustHpForRarity(baseHp: number, rarity: CardRarity): number {
    const rarityMultipliers = {
      common: 1.0,
      uncommon: 1.2,
      rare: 1.5,
    };
    
    return Math.floor(baseHp * rarityMultipliers[rarity]);
  }

  private processMovesForRarity(moves: any[], rarity: CardRarity): any[] {
    const maxMoves = {
      common: 1,
      uncommon: 2,
      rare: 3,
    };

    // Take up to the max moves for this rarity
    const selectedMoves = moves.slice(0, maxMoves[rarity]);
    
    // Ensure we have at least one move
    if (selectedMoves.length === 0) {
      selectedMoves.push({
        name: 'Quick Attack',
        damage: 20,
        cost: 1,
      });
    }

    return selectedMoves;
  }

  private generatePokemonDescription(
    pokemonIdentity: { uniqueName: string; originalName: string },
    rarity: CardRarity
  ): string {
    const rarityDescriptions = {
      common: 'A friendly Pokemon with standard abilities.',
      uncommon: 'An impressive Pokemon with notable skills.',
      rare: 'A legendary Pokemon with extraordinary powers.',
    };

    const baseDescription = rarityDescriptions[rarity];
    
    if (pokemonIdentity.uniqueName === pokemonIdentity.originalName) {
      return `${pokemonIdentity.uniqueName} is ${baseDescription.toLowerCase()}`;
    } else {
      return `${pokemonIdentity.uniqueName}, inspired by ${pokemonIdentity.originalName}, is ${baseDescription.toLowerCase()}`;
    }
  }

  private generateFallbackCardData(
    pokemonIdentity: { uniqueName: string; originalName: string },
    rarity: CardRarity
  ): CardData {
    return {
      name: pokemonIdentity.uniqueName,
      type: 'Normal',
      supertype: 'Pokemon',
      rarity,
      hitpoints: 80,
      moves: [{ name: 'Tackle', damage: 20, cost: 1 }],
      dexEntry: `${pokemonIdentity.uniqueName} is a mysterious Pokemon with unique abilities.`,
      weakness: [],
      resistance: [],
      retreatCost: 1,
      metadata: {
        originalName: pokemonIdentity.originalName,
        generation: 'fallback',
      },
    };
  }

  private async generateImages(
    originalName: string,
    type: string,
    rarity: CardRarity
  ): Promise<{ imageUrl?: string; thumbnailUrl?: string }> {
    try {
      // Generate image prompt based on original Pokemon
      const promptResult = generateImagePrompt(originalName, 11, rarity, {});
      
      // Generate images
      const result = await generateAndStoreImages(
        promptResult.prompt,
        promptResult.negativePrompt,
        1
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