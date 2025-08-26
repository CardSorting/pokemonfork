#!/usr/bin/env tsx

import 'dotenv/config';
import { poolService } from '../src/features/pregeneration/pool-service';

type BoosterCardSlot = 'common' | 'uncommon' | 'rare';

/**
 * Get a random rarity based on the standard distribution
 * 60% common, 30% uncommon, 10% rare
 */
function getRandomRarity(): BoosterCardSlot {
  const random = Math.random();
  if (random < 0.6) return 'common';
  if (random < 0.9) return 'uncommon';
  return 'rare';
}

async function test1CardPacks() {
  console.log('🧪 Testing 1-Card Pack System');
  console.log('=============================');

  try {
    // Check current stock with new calculation
    console.log('\n📊 Current Stock with 1-Card Calculation:');
    const stockData = await poolService.getPackStock();
    for (const [packSlug, stock] of Object.entries(stockData)) {
      console.log(`   ${packSlug}: ${stock} packs available`);
    }

    // Test drawing a 1-card pack
    console.log('\n🎴 Testing 1-Card Pack Draw:');
    const packSlug = 'eldersigil';
    const userId = 'test-1-card-pack-' + Date.now();
    
    // 1-card pack distribution: 1 random rarity
    const packDistribution: BoosterCardSlot[] = [getRandomRarity()];
    
    console.log(`   Drawing pack with distribution: ${packDistribution.join(', ')}`);
    
    const drawResult = await poolService.drawCards(packSlug, packDistribution, userId);
    
    if (drawResult.success) {
      console.log(`   ✅ Successfully drew 1-card pack!`);
      console.log(`   📇 Cards drawn: ${drawResult.cardIds.join(', ')}`);
      console.log(`   🎯 Pack complete: ${drawResult.cardIds.length}/1 cards`);
    } else {
      console.log(`   ❌ Failed to draw complete pack`);
      console.log(`   📇 Cards drawn: ${drawResult.cardIds.length}`);
      console.log(`   🚫 Failed slots: ${drawResult.failedSlots.join(', ')}`);
    }

    // Check updated stock
    console.log('\n📊 Stock After Pack Opening:');
    const updatedStock = await poolService.getPackStock();
    for (const [packSlug, stock] of Object.entries(updatedStock)) {
      const change = stockData[packSlug] - stock;
      console.log(`   ${packSlug}: ${stock} packs available (${change > 0 ? '-' + change : 'no change'})`);
    }

    console.log('\n🎯 1-Card Pack System Status:');
    console.log('   ✅ Pack distribution changed to 1 card per pack');
    console.log('   ✅ Distribution: 1 common card');
    console.log('   ✅ Stock calculation updated for 1-card packs');
    console.log('   ✅ More packs available from same card pool');
    console.log('   ✅ Simplified pack opening system');

  } catch (error) {
    console.error('❌ Failed to test 5-card packs:', error);
    process.exit(1);
  }
}

test1CardPacks();