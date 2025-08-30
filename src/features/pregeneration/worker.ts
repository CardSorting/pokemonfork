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
  private consecutiveEmptyCycles = 0; // Track cycles with no work needed
  private cyclesSinceLastFullCheck = 0; // Track minimal checks vs full checks
  private lastKnownPoolSize = 0; // Cache pool size to avoid end-of-cycle queries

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

        // Calculate cycle delay with ZERO additional round trips
        let cycleDelay: number;
        let delayReason: string;

        // Use cached pool size instead of making another query
        // If we generated cards, estimate the new size
        const estimatedPoolSize =
          this.consecutiveEmptyCycles > 0
            ? this.lastKnownPoolSize // No generation happened, use cached size
            : this.lastKnownPoolSize + 1; // Rough estimate if we generated cards

        const endPoolSize = estimatedPoolSize;

        if (endPoolSize === 0) {
          cycleDelay = 120000; // 2 minutes when completely empty
          delayReason = '(empty pool - very passive)';
        } else if (endPoolSize < 10) {
          cycleDelay = 90000; // 1.5 minutes when very low
          delayReason = '(very low pool - passive)';
        } else if (endPoolSize < 30) {
          cycleDelay = 60000; // 1 minute when low
          delayReason = '(low pool - conservative)';
        } else {
          // When pool is adequate, scale delay based on how long it's been adequate
          if (this.consecutiveEmptyCycles > 5) {
            cycleDelay = 120000; // 2 minutes if consistently full for a while
            delayReason = '(pool consistently full - very passive checking)';
          } else if (this.consecutiveEmptyCycles > 2) {
            cycleDelay = 60000; // 1 minute if somewhat stable
            delayReason = '(pool stable - reduced checking)';
          } else {
            cycleDelay = 15000; // 15 seconds for initial adequate state
            delayReason = '(normal pool)';
          }
        }

        console.log(
          `[PreGenWorker] Pool size: ${endPoolSize} cards (cached). Waiting ${
            cycleDelay / 1000
          }s before next cycle ${delayReason}`,
        );
        await new Promise(resolve => setTimeout(resolve, cycleDelay));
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
      this.cyclesSinceLastFullCheck++;

      // Use minimal checking most of the time, full check only when needed
      const useMinimalCheck =
        this.cyclesSinceLastFullCheck < 5 && this.consecutiveEmptyCycles > 0;

      if (useMinimalCheck) {
        // Ultra-lightweight check: just get total count
        const totalCards = await poolService.getTotalAvailableCards();
        this.lastKnownPoolSize = totalCards; // Update cached pool size

        if (totalCards >= 50) {
          // If we have reasonable cards, skip full check
          this.consecutiveEmptyCycles++;
          console.log(
            `[PreGenWorker] Minimal check: ${totalCards} cards available - skipping detailed check`,
          );
          return;
        } else {
          console.log(
            `[PreGenWorker] Minimal check shows low cards (${totalCards}) - doing full check`,
          );
        }
      }

      // Full detailed check (less frequent) - SINGLE ROUND TRIP
      this.cyclesSinceLastFullCheck = 0;
      const { poolStats: currentStats, slotsNeeded } =
        await poolService.getPoolStatsAndNeeds();
      const poolSize = currentStats.total;
      this.lastKnownPoolSize = poolSize; // Update cached pool size

      // Check if any slots need cards
      const totalNeeded =
        slotsNeeded.common + slotsNeeded.uncommon + slotsNeeded.rare;
      if (totalNeeded === 0) {
        this.consecutiveEmptyCycles++;
        console.log(
          `[PreGenWorker] Single-query check: Pool has sufficient cards (${poolSize} total) - ${this.consecutiveEmptyCycles} consecutive empty cycles`,
        );
        return;
      }

      // Reset empty cycle counter since we have work to do
      this.consecutiveEmptyCycles = 0;

      console.log(
        `[PreGenWorker] Single-query check: Pool needs ${totalNeeded} cards (${slotsNeeded.common}c, ${slotsNeeded.uncommon}u, ${slotsNeeded.rare}r) - current pool: ${poolSize}`,
      );

      // Generate cards sequentially for each rarity slot that's needed
      for (const [slot, needed] of Object.entries(slotsNeeded)) {
        if (needed <= 0) continue;

        const raritySlot = slot as BoosterCardSlot;

        // Very passive generation rates based on pool size
        let maxPerCycle: number;
        let generationMode: string;

        if (poolSize === 0) {
          // Ultra passive when empty - only 1 card per cycle regardless of rarity
          maxPerCycle = 1;
          generationMode = 'ultra passive (empty pool)';
        } else if (poolSize < 10) {
          // Very passive when very low
          maxPerCycle = raritySlot === 'common' ? 1 : 1;
          generationMode = 'very passive (very low pool)';
        } else if (poolSize < 30) {
          // Still passive when low
          maxPerCycle = raritySlot === 'common' ? 2 : 1;
          generationMode = 'passive (low pool)';
        } else {
          // Normal rates when pool is adequate
          maxPerCycle =
            raritySlot === 'common' ? 3 : raritySlot === 'uncommon' ? 2 : 1;
          generationMode = 'normal (adequate pool)';
        }

        const cardsToGenerate = Math.min(needed, maxPerCycle);

        console.log(
          `[PreGenWorker] Generating ${cardsToGenerate} ${raritySlot} cards - ${generationMode}`,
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

          // Add delay between individual card generations - very passive when pool is low
          if (i < cardsToGenerate - 1 && !this.stopRequested) {
            let cardDelay: number;

            if (poolSize === 0) {
              cardDelay = 30000; // 30s between cards when empty
            } else if (poolSize < 10) {
              cardDelay = 20000; // 20s when very low
            } else if (poolSize < 30) {
              cardDelay = 10000; // 10s when low
            } else {
              cardDelay = 5000; // 5s when adequate
            }

            console.log(
              `[PreGenWorker] Waiting ${
                cardDelay / 1000
              }s before next card generation`,
            );
            await new Promise(resolve => setTimeout(resolve, cardDelay));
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
