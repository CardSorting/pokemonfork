#!/usr/bin/env tsx

import 'dotenv/config';
import { generateCompleteCard } from '../src/features/pregeneration/card-generator';
import { poolService } from '../src/features/pregeneration/pool-service';
import { PACKS } from '../src/features/booster/packs';

type BoosterCardSlot = 'common' | 'uncommon' | 'rare';

interface FillConfig {
  targetQuantity: {
    common: number;
    uncommon: number;
    rare: number;
  };
  delayBetweenCards: number; // milliseconds
  delayBetweenRarities: number; // milliseconds
}

const DEFAULT_CONFIG: FillConfig = {
  targetQuantity: { common: 100, uncommon: 50, rare: 25 },
  delayBetweenCards: 5000, // 5 seconds between cards
  delayBetweenRarities: 10000, // 10 seconds between rarity types
};

function getTypeString(typeId: number): string {
  const TYPE_DISPLAY: Record<number, string> = {
    1: 'Grass', 2: 'Fire', 3: 'Water', 4: 'Lightning', 5: 'Psychic',
    6: 'Fighting', 7: 'Dark', 8: 'Metal', 9: 'Dragon', 10: 'Fairy', 11: 'Colorless',
  };
  return TYPE_DISPLAY[typeId] || 'Colorless';
}

function getRarityString(raritySlot: BoosterCardSlot): string {
  switch (raritySlot) {
    case 'common': return 'Common';
    case 'uncommon': return 'Uncommon';
    case 'rare': return 'Character Rare';
    default: return 'Common';
  }
}

async function generateSingleCardSequential(
  baseUrl: string,
  raritySlot: BoosterCardSlot,
  cardNumber: number,
  totalCards: number
): Promise<void> {
  const startTime = Date.now();
  console.log(`[Sequential] Generating ${raritySlot} card ${cardNumber}/${totalCards}...`);

  try {
    // Pick a random pack for visual theme (but card goes to shared pool)
    const randomPack = PACKS[Math.floor(Math.random() * PACKS.length)];
    
    // Use the complete card generation logic
    const result = await generateCompleteCard(
      baseUrl,
      raritySlot,
      randomPack.slug,
      'SequentialFill'
    );

    // Add the fully generated card to the shared pool
    await poolService.addToPool({
      name: result.name,
      type: getTypeString(result.cardData.typeId),
      supertype: 'Pokémon',
      rarity: getRarityString(raritySlot),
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
      weakness: result.cardData.weaknessTypeId ? { typeId: result.cardData.weaknessTypeId } : null,
      resistance: result.cardData.resistanceTypeId ? { typeId: result.cardData.resistanceTypeId } : null,
      imageData: result.imageData,
      cardEditorState: result.cardEditorState,
      raritySlot,
      packSlug: randomPack.slug,
    });

    const duration = Date.now() - startTime;
    console.log(`[Sequential] ✅ Generated ${result.name} (${raritySlot}) in ${duration}ms`);

  } catch (error) {
    console.error(`[Sequential] ❌ Failed to generate ${raritySlot} card ${cardNumber}/${totalCards}:`, error);
    throw error;
  }
}

async function fillPoolSequential(config: FillConfig = DEFAULT_CONFIG) {
  console.log('🔄 Sequential Pool Filling');
  console.log('==========================');
  console.log(`Target quantities: ${config.targetQuantity.common}c, ${config.targetQuantity.uncommon}u, ${config.targetQuantity.rare}r`);
  console.log(`Delays: ${config.delayBetweenCards}ms between cards, ${config.delayBetweenRarities}ms between rarities`);
  console.log('');

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
  
  try {
    // Get current pool stats
    const currentStats = await poolService.getPoolStats();
    console.log('📊 Current pool status:');
    console.log(`   Common:   ${currentStats.common}/${config.targetQuantity.common}`);
    console.log(`   Uncommon: ${currentStats.uncommon}/${config.targetQuantity.uncommon}`);
    console.log(`   Rare:     ${currentStats.rare}/${config.targetQuantity.rare}`);
    console.log('');

    // Calculate how many cards we need to generate for each rarity
    const needed = {
      common: Math.max(0, config.targetQuantity.common - currentStats.common),
      uncommon: Math.max(0, config.targetQuantity.uncommon - currentStats.uncommon),
      rare: Math.max(0, config.targetQuantity.rare - currentStats.rare),
    };

    const totalNeeded = needed.common + needed.uncommon + needed.rare;
    
    if (totalNeeded === 0) {
      console.log('✅ Pool is already at target levels!');
      return;
    }

    console.log(`🎯 Need to generate ${totalNeeded} cards total:`);
    if (needed.common > 0) console.log(`   Common:   ${needed.common} cards`);
    if (needed.uncommon > 0) console.log(`   Uncommon: ${needed.uncommon} cards`);
    if (needed.rare > 0) console.log(`   Rare:     ${needed.rare} cards`);
    console.log('');

    let totalGenerated = 0;
    const startTime = Date.now();

    // Generate cards for each rarity slot sequentially
    for (const [slot, count] of Object.entries(needed)) {
      if (count <= 0) continue;
      
      const raritySlot = slot as BoosterCardSlot;
      console.log(`🔄 Starting ${raritySlot} generation (${count} cards needed)...`);
      
      for (let i = 0; i < count; i++) {
        try {
          await generateSingleCardSequential(baseUrl, raritySlot, i + 1, count);
          totalGenerated++;
          
          // Add delay between cards (except for the last card)
          if (i < count - 1) {
            console.log(`⏳ Waiting ${config.delayBetweenCards}ms before next card...`);
            await new Promise(resolve => setTimeout(resolve, config.delayBetweenCards));
          }
        } catch (error) {
          console.error(`❌ Failed to generate ${raritySlot} card ${i + 1}/${count}:`, error);
          // Continue with next card instead of stopping
        }
      }
      
      console.log(`✅ Completed ${raritySlot} generation`);
      
      // Add delay between rarity types (except for the last rarity)
      if (slot !== 'rare' && (needed.uncommon > 0 || needed.rare > 0)) {
        console.log(`⏳ Waiting ${config.delayBetweenRarities}ms before next rarity...`);
        await new Promise(resolve => setTimeout(resolve, config.delayBetweenRarities));
      }
    }

    const totalDuration = Date.now() - startTime;
    console.log('');
    console.log('🎉 Sequential Pool Filling Complete!');
    console.log(`   Generated: ${totalGenerated} cards`);
    console.log(`   Duration:  ${Math.round(totalDuration / 1000)}s`);
    console.log(`   Average:   ${Math.round(totalDuration / totalGenerated)}ms per card`);

    // Show final pool status
    const finalStats = await poolService.getPoolStats();
    console.log('');
    console.log('📊 Final pool status:');
    console.log(`   Common:   ${finalStats.common}/${config.targetQuantity.common}`);
    console.log(`   Uncommon: ${finalStats.uncommon}/${config.targetQuantity.uncommon}`);
    console.log(`   Rare:     ${finalStats.rare}/${config.targetQuantity.rare}`);

  } catch (error) {
    console.error('❌ Sequential pool filling failed:', error);
    process.exit(1);
  }
}

// Parse command line arguments for custom configuration
const args = process.argv.slice(2);
let finalConfig = DEFAULT_CONFIG;

// Parse named arguments
for (let i = 0; i < args.length; i += 2) {
  const arg = args[i];
  const value = args[i + 1];
  
  if (!arg || !value) continue;
  
  switch (arg) {
    case '--common':
      finalConfig.targetQuantity.common = parseInt(value) || finalConfig.targetQuantity.common;
      break;
    case '--uncommon':
      finalConfig.targetQuantity.uncommon = parseInt(value) || finalConfig.targetQuantity.uncommon;
      break;
    case '--rare':
      finalConfig.targetQuantity.rare = parseInt(value) || finalConfig.targetQuantity.rare;
      break;
    case '--delay':
      const customDelay = parseInt(value);
      if (!isNaN(customDelay) && customDelay > 0) {
        finalConfig.delayBetweenCards = customDelay;
        finalConfig.delayBetweenRarities = customDelay * 2;
      }
      break;
  }
}

fillPoolSequential(finalConfig);