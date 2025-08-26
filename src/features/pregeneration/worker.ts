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
        await new Promise(resolve => setTimeout(resolve, 5000));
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
    console.log('[PreGenWorker] Stop requested, waiting for current jobs to finish');
    
    // Wait for current jobs to finish
    while (this.currentJobCount > 0 && this.isRunning) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  private async processGenerationCycle(): Promise<void> {
    try {
      const packsNeedingGeneration = await poolService.getPacksNeedingGeneration();
      
      if (packsNeedingGeneration.length === 0) {
        console.log('[PreGenWorker] All packs have sufficient cards');
        return;
      }

      console.log(`[PreGenWorker] Found ${packsNeedingGeneration.length} packs needing generation`);

      // Process each pack that needs cards
      for (const packInfo of packsNeedingGeneration) {
        if (this.stopRequested) break;

        const pack = PACKS.find(p => p.slug === packInfo.packSlug);
        if (!pack) continue;

        console.log(`[PreGenWorker] Generating cards for pack: ${pack.name}`);

        // Generate cards for each rarity slot that's needed
        for (const [slot, needed] of Object.entries(packInfo.slotsNeeded)) {
          if (needed <= 0) continue;
          
          const raritySlot = slot as BoosterCardSlot;
          const batchSize = Math.min(needed, this.maxConcurrentJobs);

          console.log(`[PreGenWorker] Generating ${batchSize} ${raritySlot} cards for ${pack.name}`);

          // Generate cards in small batches to avoid overwhelming the system
          const jobs = Array.from({ length: batchSize }, () =>
            this.generateSingleCard(pack.slug, raritySlot)
          );

          this.currentJobCount += jobs.length;
          
          try {
            const results = await Promise.allSettled(jobs);
            const successful = results.filter(r => r.status === 'fulfilled').length;
            console.log(`[PreGenWorker] Completed batch: ${successful}/${batchSize} successful`);
          } finally {
            this.currentJobCount -= jobs.length;
          }

          // Small delay between batches
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          if (this.stopRequested) break;
        }
      }
    } catch (error) {
      console.error('[PreGenWorker] Error in generation cycle:', error);
    }
  }

  private async generateSingleCard(packSlug: string, raritySlot: BoosterCardSlot): Promise<void> {
    const startTime = Date.now();
    console.log(`[PreGenWorker] Starting complete generation: ${packSlug}/${raritySlot}`);

    try {
      // Use the complete card generation logic from processing.ts
      const result = await generateCompleteCard(
        this.baseUrl,
        raritySlot,
        packSlug,
        'PreGenWorker'
      );

      // Add the fully generated card to the pool
      await poolService.addToPool({
        name: result.name,
        type: this.getTypeString(result.cardData.typeId),
        supertype: 'Pokémon',
        rarity: this.getRarityString(raritySlot),
        hitpoints: result.cardData.hitpoints,
        illustrator: result.cardData.illustrator || 'PlayMore TCG',
        dexEntry: result.cardData.dexEntry,
        description: 'Pre-generated card for booster packs',
        dexStats: result.cardData.dexStats,
        moves: {
          move1: result.cardData.move1,
          move2: result.cardData.hasMove2 ? result.cardData.move2 : null,
        },
        ability: result.cardData.hasAbility ? result.cardData.ability : null,
        retreatCost: result.cardData.retreatCost,
        weakness: result.cardData.weaknessTypeId ? { typeId: result.cardData.weaknessTypeId } : null,
        resistance: result.cardData.resistanceTypeId ? { typeId: result.cardData.resistanceTypeId } : null,
        imageData: result.imageData,
        cardEditorState: result.cardEditorState,
        packSlug,
        raritySlot,
      });

      const duration = Date.now() - startTime;
      console.log(`[PreGenWorker] Generated complete card ${result.name} (${packSlug}/${raritySlot}) in ${duration}ms`);

    } catch (error) {
      console.error(`[PreGenWorker] Failed to generate card (${packSlug}/${raritySlot}):`, error);
      throw error;
    }
  }


  private getTypeString(typeId: number): string {
    const TYPE_DISPLAY: Record<number, string> = {
      1: 'Grass', 2: 'Fire', 3: 'Water', 4: 'Lightning', 5: 'Psychic',
      6: 'Fighting', 7: 'Dark', 8: 'Metal', 9: 'Dragon', 10: 'Fairy', 11: 'Colorless',
    };
    return TYPE_DISPLAY[typeId] || 'Colorless';
  }

  private getRarityString(raritySlot: BoosterCardSlot): string {
    switch (raritySlot) {
      case 'common': return 'Common';
      case 'uncommon': return 'Uncommon';
      case 'rare': return 'Character Rare';
      default: return 'Common';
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