#!/usr/bin/env tsx

import 'dotenv/config';
import { poolService } from '../src/features/pregeneration/pool-service';

async function duplicatePoolCards() {
  console.log('🔄 Duplicating Pool Cards for Realistic Pack Simulation');
  console.log('======================================================');

  try {
    // Check current stats
    console.log('\n📊 Current Pool Status:');
    const currentStats = await poolService.getPoolStats();
    const duplicateStats = await poolService.getDuplicateStats();
    
    console.log(`   Total Cards: ${duplicateStats.totalCards}`);
    console.log(`   Unique Names: ${duplicateStats.uniqueNames}`);
    console.log(`   Duplicate Ratio: ${duplicateStats.duplicateRatio.toFixed(1)}x`);
    console.log('\n   By Rarity:');
    console.log(`   Common:   ${duplicateStats.byRarity.common.total} total (${duplicateStats.byRarity.common.unique} unique)`);
    console.log(`   Uncommon: ${duplicateStats.byRarity.uncommon.total} total (${duplicateStats.byRarity.uncommon.unique} unique)`);  
    console.log(`   Rare:     ${duplicateStats.byRarity.rare.total} total (${duplicateStats.byRarity.rare.unique} unique)`);

    // Ask user for duplication ratios
    console.log('\n🎯 Duplication Strategy:');
    console.log('   Recommended: Common: 10x, Uncommon: 5x, Rare: 3x');
    console.log('   This creates realistic duplicate rates like real TCG packs');

    // For script, use recommended values
    const config = {
      common: 10,    // Each common card will have 10 copies total
      uncommon: 5,   // Each uncommon card will have 5 copies total  
      rare: 3        // Each rare card will have 3 copies total
    };

    console.log(`\n   Using: Common: ${config.common}x, Uncommon: ${config.uncommon}x, Rare: ${config.rare}x`);

    // Calculate expected results
    const expectedCommon = duplicateStats.byRarity.common.unique * (config.common - 1);
    const expectedUncommon = duplicateStats.byRarity.uncommon.unique * (config.uncommon - 1);
    const expectedRare = duplicateStats.byRarity.rare.unique * (config.rare - 1);
    const expectedTotal = expectedCommon + expectedUncommon + expectedRare;

    console.log('\n📈 Expected Results:');
    console.log(`   New Common Cards:   ${expectedCommon}`);
    console.log(`   New Uncommon Cards: ${expectedUncommon}`);
    console.log(`   New Rare Cards:     ${expectedRare}`);
    console.log(`   Total New Cards:    ${expectedTotal}`);
    console.log(`   Final Pool Size:    ${duplicateStats.totalCards + expectedTotal}`);

    const finalPoolSize = duplicateStats.totalCards + expectedTotal;
    const packsSupported = Math.floor(Math.min(
      (duplicateStats.byRarity.common.unique * config.common) / 6,
      (duplicateStats.byRarity.uncommon.unique * config.uncommon) / 3,
      (duplicateStats.byRarity.rare.unique * config.rare) / 1
    ));

    console.log(`   Pack Openings Supported: ~${packsSupported}`);

    // Confirm before proceeding
    console.log('\n⚠️  This will create many duplicate cards in your database.');
    console.log('   Continue? This operation cannot be easily undone.');
    
    // For automation, proceed (in interactive version, you'd ask for confirmation)
    console.log('\n🚀 Starting duplication process...');

    const startTime = Date.now();
    const result = await poolService.duplicateCardsInPool(config);
    const duration = Date.now() - startTime;

    console.log('\n✅ Duplication Complete!');
    console.log(`   Time taken: ${(duration / 1000).toFixed(1)} seconds`);
    console.log(`   Cards duplicated: ${result.duplicated}`);
    console.log(`   Common duplicates: ${result.details.common}`);
    console.log(`   Uncommon duplicates: ${result.details.uncommon}`);
    console.log(`   Rare duplicates: ${result.details.rare}`);

    // Show final stats
    console.log('\n📊 Final Pool Status:');
    const finalStats = await poolService.getDuplicateStats();
    console.log(`   Total Cards: ${finalStats.totalCards}`);
    console.log(`   Unique Names: ${finalStats.uniqueNames}`); 
    console.log(`   Duplicate Ratio: ${finalStats.duplicateRatio.toFixed(1)}x`);
    
    const finalPacksSupported = Math.floor(Math.min(
      finalStats.byRarity.common.total / 6,
      finalStats.byRarity.uncommon.total / 3, 
      finalStats.byRarity.rare.total / 1
    ));
    console.log(`   Pack Openings Supported: ~${finalPacksSupported}`);

    console.log('\n🎮 Pack Opening Experience:');
    console.log('   ✅ Users can now get duplicate cards (realistic!)');
    console.log('   ✅ Creates collecting/trading value');
    console.log('   ✅ Scales to support many more users');
    console.log('   ✅ No additional generation costs');

  } catch (error) {
    console.error('❌ Failed to duplicate cards:', error);
    process.exit(1);
  }
}

duplicatePoolCards();