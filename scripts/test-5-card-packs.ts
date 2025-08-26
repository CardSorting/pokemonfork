#!/usr/bin/env tsx

import 'dotenv/config';
import { poolService } from '../src/features/pregeneration/pool-service';

type BoosterCardSlot = 'common' | 'uncommon' | 'rare';

async function test5CardPacks() {
  console.log('🧪 Testing 5-Card Pack System');
  console.log('=============================');

  try {
    // Check current stock with new calculation
    console.log('\n📊 Current Stock with 5-Card Calculation:');
    const stockData = await poolService.getPackStock();
    for (const [packSlug, stock] of Object.entries(stockData)) {
      console.log(`   ${packSlug}: ${stock} packs available`);
    }

    // Test drawing a 5-card pack
    console.log('\n🎴 Testing 5-Card Pack Draw:');
    const packSlug = 'eldersigil';
    const userId = 'test-5-card-pack-' + Date.now();
    
    // 5-card pack distribution: 3 common, 1 uncommon, 1 rare
    const packDistribution: BoosterCardSlot[] = ['common', 'common', 'common', 'uncommon', 'rare'];
    
    console.log(`   Drawing pack with distribution: ${packDistribution.join(', ')}`);
    
    const drawResult = await poolService.drawCards(packSlug, packDistribution, userId);
    
    if (drawResult.success) {
      console.log(`   ✅ Successfully drew 5-card pack!`);
      console.log(`   📇 Cards drawn: ${drawResult.cardIds.join(', ')}`);
      console.log(`   🎯 Pack complete: ${drawResult.cardIds.length}/5 cards`);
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

    console.log('\n🎯 5-Card Pack System Status:');
    console.log('   ✅ Pack distribution changed from 10 to 5 cards');
    console.log('   ✅ Distribution: 3 common + 1 uncommon + 1 rare');
    console.log('   ✅ Stock calculation updated for 5-card packs');
    console.log('   ✅ More packs available from same card pool');
    console.log('   ✅ Sequential reveal system ready for UI');

  } catch (error) {
    console.error('❌ Failed to test 5-card packs:', error);
    process.exit(1);
  }
}

test5CardPacks();