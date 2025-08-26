#!/usr/bin/env tsx

import 'dotenv/config';
import { poolService } from '../src/features/pregeneration/pool-service';
import { generateCompleteCard } from '../src/features/pregeneration/card-generator';

interface FillConfig {
  target: { common: number; uncommon: number; rare: number };
  delayBetweenCards: number; // milliseconds
  delayBetweenRarities: number; // milliseconds
  batchSize: number;
  delayBetweenBatches: number; // milliseconds
}

const DEFAULT_CONFIG: FillConfig = {
  target: { common: 50, uncommon: 25, rare: 12 }, // Conservative targets
  delayBetweenCards: 2000, // 2 seconds between individual cards
  delayBetweenRarities: 5000, // 5 seconds between rarity changes
  batchSize: 5, // Process 5 cards before a longer break
  delayBetweenBatches: 10000, // 10 seconds between batches
};

async function fillPoolSequential(config: FillConfig = DEFAULT_CONFIG) {
  console.log('🔄 Sequential Pool Filling');
  console.log('==========================');
  console.log(`Target: ${config.target.common}c, ${config.target.uncommon}u, ${config.target.rare}r`);
  console.log(`Delays: ${config.delayBetweenCards}ms between cards, ${config.delayBetweenBatches}ms between batches`);
  console.log('');

  const startTime = Date.now();
  let totalGenerated = 0;
  let errors = 0;

  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

    // Check current pool state
    console.log('📊 Current pool state:');
    const initialStats = await poolService.getPoolStats();
    console.log(`   Current: ${initialStats.common}c, ${initialStats.uncommon}u, ${initialStats.rare}r (total: ${initialStats.total})`);

    // Calculate what we actually need to generate
    const needed = {
      common: Math.max(0, config.target.common - initialStats.common),
      uncommon: Math.max(0, config.target.uncommon - initialStats.uncommon),
      rare: Math.max(0, config.target.rare - initialStats.rare),
    };

    const totalNeeded = needed.common + needed.uncommon + needed.rare;
    console.log(`   Needed: ${needed.common}c, ${needed.uncommon}u, ${needed.rare}r (total: ${totalNeeded})`);

    if (totalNeeded === 0) {
      console.log('✅ Pool already at target levels!');
      return;
    }

    console.log(`\n🚀 Starting sequential generation of ${totalNeeded} cards...\n`);

    // Generate by rarity (rarest first to get them done early)
    const rarityOrder: Array<{ slot: 'rare' | 'uncommon' | 'common'; count: number }> = [
      { slot: 'rare', count: needed.rare },
      { slot: 'uncommon', count: needed.uncommon },
      { slot: 'common', count: needed.common },
    ];

    for (const { slot, count } of rarityOrder) {
      if (count === 0) continue;

      console.log(`🎯 Generating ${count} ${slot} cards...`);
      let generated = 0;
      let batchCount = 0;

      for (let i = 0; i < count; i++) {
        const cardNum = i + 1;
        const isLastCard = cardNum === count;
        const isEndOfBatch = (cardNum % config.batchSize === 0) && !isLastCard;

        try {
          console.log(`   [${cardNum}/${count}] Generating ${slot} card...`);
          const cardStartTime = Date.now();

          // Generate complete card
          const result = await generateCompleteCard(
            baseUrl,
            slot,
            getRandomPackSlug(),
            'SequentialFill'
          );

          // Add to pool
          await poolService.addToPool({
            name: result.name,
            type: getTypeString(result.cardData.typeId),
            supertype: 'Pokémon',
            rarity: getRarityString(slot),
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
            raritySlot: slot,
          });

          const cardDuration = Date.now() - cardStartTime;
          generated++;
          totalGenerated++;

          console.log(`   ✅ Generated ${result.name} in ${Math.round(cardDuration / 1000)}s`);

          // Progress update
          if (cardNum % 5 === 0 || isLastCard) {
            const currentStats = await poolService.getPoolStats();
            console.log(`   📈 Progress: ${generated}/${count} ${slot} | Pool: ${currentStats.common}c, ${currentStats.uncommon}u, ${currentStats.rare}r`);
          }

          // Delay between cards (but not after the last card of a rarity)
          if (!isLastCard) {
            if (isEndOfBatch) {
              batchCount++;
              console.log(`   ⏱️  End of batch ${batchCount}, waiting ${config.delayBetweenBatches / 1000}s...`);
              await sleep(config.delayBetweenBatches);
            } else {
              await sleep(config.delayBetweenCards);
            }
          }

        } catch (error) {
          errors++;
          console.error(`   ❌ Failed to generate ${slot} card ${cardNum}:`, error instanceof Error ? error.message : error);
          
          // On error, wait a bit longer before continuing
          console.log(`   ⏱️  Error recovery delay: ${config.delayBetweenCards * 2 / 1000}s...`);
          await sleep(config.delayBetweenCards * 2);
        }
      }

      console.log(`   ✅ Completed ${slot} cards: ${generated}/${count} successful\n`);

      // Delay between rarities (but not after the last rarity)
      if (slot !== 'common') {
        console.log(`   ⏱️  Switching to next rarity, waiting ${config.delayBetweenRarities / 1000}s...\n`);
        await sleep(config.delayBetweenRarities);
      }
    }

    // Final report
    const endTime = Date.now();
    const totalDuration = endTime - startTime;
    const finalStats = await poolService.getPoolStats();

    console.log('🎉 Sequential Pool Filling Complete!');
    console.log('====================================');
    console.log(`📊 Final Results:`);
    console.log(`   Generated: ${totalGenerated} cards`);
    console.log(`   Errors: ${errors}`);
    console.log(`   Success Rate: ${Math.round((totalGenerated / (totalGenerated + errors)) * 100)}%`);
    console.log(`   Total Time: ${Math.round(totalDuration / 1000 / 60)} minutes`);
    console.log(`   Average per card: ${Math.round(totalDuration / totalGenerated / 1000)}s`);
    console.log(`\n📈 Pool Status:`);
    console.log(`   Before: ${initialStats.common}c, ${initialStats.uncommon}u, ${initialStats.rare}r (${initialStats.total} total)`);
    console.log(`   After:  ${finalStats.common}c, ${finalStats.uncommon}u, ${finalStats.rare}r (${finalStats.total} total)`);
    console.log(`   Added:  ${finalStats.total - initialStats.total} cards to pool`);

    const { slotsNeeded } = await poolService.getSlotsNeedingGeneration();
    const stillNeeded = slotsNeeded.common + slotsNeeded.uncommon + slotsNeeded.rare;
    
    if (stillNeeded === 0) {
      console.log(`\n🎯 Pool is now at target levels!`);
    } else {
      console.log(`\n⚠️  Still needed: ${slotsNeeded.common}c, ${slotsNeeded.uncommon}u, ${slotsNeeded.rare}r`);
    }

  } catch (error) {
    console.error('\n❌ Sequential filling failed:', error);
    process.exit(1);
  }
}

function getRandomPackSlug(): string {
  const packs = ['eldersigil', 'emberforged', 'tidebound', 'aetherwave', 'nightfall', 'verdantwild', 'stormcall', 'astralbound'];
  return packs[Math.floor(Math.random() * packs.length)];
}

function getRarityString(raritySlot: 'common' | 'uncommon' | 'rare'): string {
  switch (raritySlot) {
    case 'common': return 'Common';
    case 'uncommon': return 'Uncommon';
    case 'rare': return 'Character Rare';
  }
}

function getTypeString(typeId: number): string {
  const TYPE_DISPLAY: Record<number, string> = {
    1: 'Grass', 2: 'Fire', 3: 'Water', 4: 'Lightning', 5: 'Psychic',
    6: 'Fighting', 7: 'Dark', 8: 'Metal', 9: 'Dragon', 10: 'Fairy', 11: 'Colorless',
  };
  return TYPE_DISPLAY[typeId] || 'Colorless';
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Parse command line arguments for custom config
function parseArgs(): Partial<FillConfig> {
  const args = process.argv.slice(2);
  const config: Partial<FillConfig> = {};

  for (let i = 0; i < args.length; i += 2) {
    const key = args[i]?.replace('--', '');
    const value = args[i + 1];

    switch (key) {
      case 'common':
        config.target = { ...config.target, common: parseInt(value) || DEFAULT_CONFIG.target.common };
        break;
      case 'uncommon':
        config.target = { ...config.target, uncommon: parseInt(value) || DEFAULT_CONFIG.target.uncommon };
        break;
      case 'rare':
        config.target = { ...config.target, rare: parseInt(value) || DEFAULT_CONFIG.target.rare };
        break;
      case 'delay':
        config.delayBetweenCards = parseInt(value) || DEFAULT_CONFIG.delayBetweenCards;
        break;
      case 'batch-delay':
        config.delayBetweenBatches = parseInt(value) || DEFAULT_CONFIG.delayBetweenBatches;
        break;
      case 'batch-size':
        config.batchSize = parseInt(value) || DEFAULT_CONFIG.batchSize;
        break;
    }
  }

  return config;
}

// Run the script
const customConfig = parseArgs();
const finalConfig = { ...DEFAULT_CONFIG, ...customConfig };

console.log('🎯 Sequential Pool Filler Starting...');
console.log('');
console.log('Usage: npx tsx scripts/fill-pool-sequential.ts [options]');
console.log('Options:');
console.log('  --common <number>      Target common cards (default: 50)');
console.log('  --uncommon <number>    Target uncommon cards (default: 25)');
console.log('  --rare <number>        Target rare cards (default: 12)');
console.log('  --delay <ms>           Delay between cards (default: 2000)');
console.log('  --batch-delay <ms>     Delay between batches (default: 10000)');
console.log('  --batch-size <number>  Cards per batch (default: 5)');
console.log('');

fillPoolSequential(finalConfig);