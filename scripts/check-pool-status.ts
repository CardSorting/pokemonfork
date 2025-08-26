#!/usr/bin/env tsx

import 'dotenv/config';
import { poolService } from '../src/features/pregeneration/pool-service';

async function checkPoolStatus() {
  console.log('📊 Pool Status Check');
  console.log('===================');

  try {
    // Get current shared pool stats
    const stats = await poolService.getPoolStats();
    const { slotsNeeded } = await poolService.getSlotsNeedingGeneration();
    
    console.log('\n🎯 Current Pool Status:');
    console.log(`   Common:   ${stats.common.toString().padStart(3)} cards`);
    console.log(`   Uncommon: ${stats.uncommon.toString().padStart(3)} cards`);
    console.log(`   Rare:     ${stats.rare.toString().padStart(3)} cards`);
    console.log(`   Total:    ${stats.total.toString().padStart(3)} cards`);

    console.log('\n🎯 Target Levels (default):');
    console.log(`   Common:   100 cards (threshold: 20)`);
    console.log(`   Uncommon:  50 cards (threshold: 10)`);
    console.log(`   Rare:      25 cards (threshold: 5)`);
    console.log(`   Total:    175 cards`);

    console.log('\n📈 Progress to Target:');
    const commonProgress = Math.min(100, Math.round((stats.common / 100) * 100));
    const uncommonProgress = Math.min(100, Math.round((stats.uncommon / 50) * 100));
    const rareProgress = Math.min(100, Math.round((stats.rare / 25) * 100));
    const totalProgress = Math.min(100, Math.round((stats.total / 175) * 100));

    console.log(`   Common:   ${commonProgress.toString().padStart(3)}% (${stats.common}/100)`);
    console.log(`   Uncommon: ${uncommonProgress.toString().padStart(3)}% (${stats.uncommon}/50)`);
    console.log(`   Rare:     ${rareProgress.toString().padStart(3)}% (${stats.rare}/25)`);
    console.log(`   Overall:  ${totalProgress.toString().padStart(3)}% (${stats.total}/175)`);

    const stillNeeded = slotsNeeded.common + slotsNeeded.uncommon + slotsNeeded.rare;
    
    if (stillNeeded > 0) {
      console.log('\n⚠️  Still Needed:');
      if (slotsNeeded.common > 0) console.log(`   Common:   ${slotsNeeded.common} cards`);
      if (slotsNeeded.uncommon > 0) console.log(`   Uncommon: ${slotsNeeded.uncommon} cards`);
      if (slotsNeeded.rare > 0) console.log(`   Rare:     ${slotsNeeded.rare} cards`);
      console.log(`   Total:    ${stillNeeded} cards needed`);
    } else {
      console.log('\n✅ Pool Status: COMPLETE');
      console.log('   All target levels reached!');
    }

    // Check if any cards are being generated (check for very recent cards)
    const recentCards = await checkRecentGeneration();
    if (recentCards > 0) {
      console.log(`\n🔄 Generation Status: ACTIVE`);
      console.log(`   ${recentCards} cards generated in last 5 minutes`);
    } else {
      console.log(`\n💤 Generation Status: IDLE`);
      console.log('   No recent card generation detected');
    }

    // Show duplicate statistics
    const duplicateStats = await poolService.getDuplicateStats();
    console.log('\n📋 Duplicate Statistics:');
    console.log(`   Total Cards: ${duplicateStats.totalCards}`);
    console.log(`   Unique Names: ${duplicateStats.uniqueNames}`);
    console.log(`   Duplicate Ratio: ${duplicateStats.duplicateRatio.toFixed(1)}x per card`);
    
    if (duplicateStats.duplicateRatio > 1) {
      console.log('\n   Duplicate Breakdown:');
      console.log(`   Common:   ${duplicateStats.byRarity.common.total} total (${duplicateStats.byRarity.common.unique} unique = ${(duplicateStats.byRarity.common.total / duplicateStats.byRarity.common.unique).toFixed(1)}x each)`);
      console.log(`   Uncommon: ${duplicateStats.byRarity.uncommon.total} total (${duplicateStats.byRarity.uncommon.unique} unique = ${(duplicateStats.byRarity.uncommon.total / duplicateStats.byRarity.uncommon.unique).toFixed(1)}x each)`);
      console.log(`   Rare:     ${duplicateStats.byRarity.rare.total} total (${duplicateStats.byRarity.rare.unique} unique = ${(duplicateStats.byRarity.rare.total / duplicateStats.byRarity.rare.unique).toFixed(1)}x each)`);
    }

    // Show readiness for pack opening
    console.log('\n🎮 Pack Opening Readiness:');
    const packsReady = Math.floor(Math.min(
      stats.common / 3,    // 3 commons per pack (5-card packs)
      stats.uncommon / 1,  // 1 uncommon per pack  
      stats.rare / 1       // 1 rare per pack
    ));
    console.log(`   Ready for ~${packsReady} instant pack openings`);
    
    if (duplicateStats.duplicateRatio > 1) {
      console.log(`   🎯 Realistic duplicate rates: Users will get repeat cards!`);
    } else {
      console.log(`   ⚠️  No duplicates: Every card opened is unique (unrealistic)`);
    }

    // Show stock information
    console.log('\n🏪 Pack Stock Status:');
    const stockData = await poolService.getPackStock();
    for (const [packSlug, stock] of Object.entries(stockData)) {
      const stockStatus = stock === 0 ? '❌ OUT OF STOCK' : stock <= 5 ? '⚠️  LOW STOCK' : '✅ IN STOCK';
      console.log(`   ${packSlug}: ${stock} packs available ${stockStatus}`);
    }

  } catch (error) {
    console.error('❌ Failed to check pool status:', error);
    process.exit(1);
  }
}

async function checkRecentGeneration(): Promise<number> {
  try {
    const { db } = await import('../src/db');
    const { cards } = await import('../src/db/schema');
    const { eq, and, isNull, gte, sql } = await import('drizzle-orm');
    
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    
    const recentCards = await db
      .select({ count: sql<number>`count(*)` })
      .from(cards)
      .where(
        and(
          eq(cards.pregenerated, true),
          isNull(cards.userId),
          gte(cards.createdAt, fiveMinutesAgo)
        )
      );
    
    return recentCards[0]?.count || 0;
  } catch (error) {
    console.warn('Could not check recent generation:', error instanceof Error ? error.message : error);
    return 0;
  }
}

checkPoolStatus();