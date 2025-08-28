import { poolService } from './pool-service';
import { generateCompleteCard } from './card-generator';
import { PACKS } from '../booster/packs';

type BoosterCardSlot = 'common' | 'uncommon' | 'rare';

export class PreGenerationWorker {
  private isRunning = false;
  private stopRequested = false;
  private currentJobCount = 0;
  private readonly maxConcurrentJobs = 3;
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      console.log('[PreGenWorker] Already running');
      return;
    }

    this.isRunning = true;
    this.stopRequested = false;
    console.log('[PreGenWorker] Starting pre-generation worker');

    try {
      while (!this.stopRequested) {
        await this.processGenerationCycle();

        // Wait between cycles to avoid overwhelming the system
        await new Promise(resolve => setTimeout(resolve, 10000));
      }
    } catch (error) {
      console.error('[PreGenWorker] Worker error:', error);
    } finally {
      this.isRunning = false;
      console.log('[PreGenWorker] Worker stopped');
    }
  }

  async stop(): Promise<void> {
    this.stopRequested = true;
    console.log(
      '[PreGenWorker] Stop requested, waiting for current jobs to finish',
    );

    // Wait for current jobs to finish
    while (this.currentJobCount > 0 && this.isRunning) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  private async processGenerationCycle(): Promise<void> {
    try {
      const { slotsNeeded } = await poolService.getSlotsNeedingGeneration();

      // Check if any slots need cards
      const totalNeeded =
        slotsNeeded.common + slotsNeeded.uncommon + slotsNeeded.rare;
      if (totalNeeded === 0) {
        console.log('[PreGenWorker] Shared pool has sufficient cards');
        return;
      }

      console.log(
        `[PreGenWorker] Shared pool needs ${totalNeeded} cards (${slotsNeeded.common}c, ${slotsNeeded.uncommon}u, ${slotsNeeded.rare}r)`,
      );

      // Generate cards sequentially for each rarity slot that's needed
      for (const [slot, needed] of Object.entries(slotsNeeded)) {
        if (needed <= 0) continue;

        const raritySlot = slot as BoosterCardSlot;
        // Balance generation rate by rarity (more commons, fewer rares)
        const maxPerCycle =
          raritySlot === 'common' ? 3 : raritySlot === 'uncommon' ? 2 : 1;
        const cardsToGenerate = Math.min(needed, maxPerCycle);

        console.log(
          `[PreGenWorker] Generating ${cardsToGenerate} ${raritySlot} cards for shared pool (sequentially)`,
        );

        // Generate cards one at a time to avoid overwhelming the system
        for (let i = 0; i < cardsToGenerate; i++) {
          if (this.stopRequested) break;

          this.currentJobCount++;
          try {
            await this.generateSingleCard(raritySlot);
            console.log(
              `[PreGenWorker] Successfully generated ${raritySlot} card ${
                i + 1
              }/${cardsToGenerate}`,
            );
          } catch (error) {
            console.error(
              `[PreGenWorker] Failed to generate ${raritySlot} card ${
                i + 1
              }/${cardsToGenerate}:`,
              error,
            );
          } finally {
            this.currentJobCount--;
          }

          // Add delay between individual card generations to avoid rate limits
          if (i < cardsToGenerate - 1 && !this.stopRequested) {
            await new Promise(resolve => setTimeout(resolve, 5000));
          }
        }

        // Small delay between different rarity slots
        if (!this.stopRequested) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }
    } catch (error) {
      console.error('[PreGenWorker] Error in generation cycle:', error);
    }
  }

  private async generateSingleCard(raritySlot: BoosterCardSlot): Promise<void> {
    const startTime = Date.now();
    console.log(
      `[PreGenWorker] Starting complete generation for shared pool: ${raritySlot}`,
    );

    try {
      // Pick a random pack for visual theme (but card goes to shared pool)
      const randomPack = PACKS[Math.floor(Math.random() * PACKS.length)];

      // Use the complete card generation logic from processing.ts
      const result = await generateCompleteCard(
        this.baseUrl,
        raritySlot,
        randomPack.slug,
        'PreGenWorker',
      );

      // Add the fully generated card to the shared pool
      await poolService.addToPool({
        name: result.name,
        type: this.getTypeString(result.cardData.typeId),
        supertype: 'Pokémon',
        rarity: this.getRarityString(raritySlot),
        hitpoints: result.cardData.hitpoints,
        illustrator: result.cardData.illustrator || 'PlayMore TCG',

        description: 'Pre-generated card for booster packs',
        dexStats: result.cardData.dexStats,
        moves: {
          move1: result.cardData.move1,
          move2: result.cardData.hasMove2 ? result.cardData.move2 : null,
        },
        ability: result.cardData.hasAbility ? result.cardData.ability : null,
        retreatCost: result.cardData.retreatCost,
        weakness: result.cardData.weaknessTypeId
          ? { typeId: result.cardData.weaknessTypeId }
          : null,
        resistance: result.cardData.resistanceTypeId
          ? { typeId: result.cardData.resistanceTypeId }
          : null,
        imageData: result.imageData,
        cardEditorState: result.cardEditorState,
        raritySlot,
        packSlug: randomPack.slug,
      });

      const duration = Date.now() - startTime;
      console.log(
        `[PreGenWorker] Generated complete card ${result.name} (${raritySlot}) for shared pool in ${duration}ms`,
      );
    } catch (error) {
      console.error(
        `[PreGenWorker] Failed to generate card (${raritySlot}):`,
        error,
      );
      throw error;
    }
  }

  private getTypeString(typeId: number): string {
    const TYPE_DISPLAY: Record<number, string> = {
      1: 'Grass',
      2: 'Fire',
      3: 'Water',
      4: 'Lightning',
      5: 'Psychic',
      6: 'Fighting',
      7: 'Dark',
      8: 'Metal',
      9: 'Dragon',
      10: 'Fairy',
      11: 'Colorless',
    };
    return TYPE_DISPLAY[typeId] || 'Colorless';
  }

  private getRarityString(raritySlot: BoosterCardSlot): string {
    switch (raritySlot) {
      case 'common':
        return 'Common';
      case 'uncommon':
        return 'Uncommon';
      case 'rare':
        return 'Character Rare';
      default:
        return 'Common';
    }
  }

  // Getters for monitoring
  get status() {
    return {
      isRunning: this.isRunning,
      stopRequested: this.stopRequested,
      currentJobs: this.currentJobCount,
    };
  }
}
