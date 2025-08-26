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

    // Show readiness for pack opening
    console.log('\n🎮 Pack Opening Readiness:');
    const commonPacks = Math.floor(stats.common / 0.6);
    const uncommonPacks = Math.floor(stats.uncommon / 0.3);
    const rarePacks = Math.floor(stats.rare / 0.1);
    const packsReady = Math.min(commonPacks, uncommonPacks, rarePacks);
    console.log(`   Ready for ~${packsReady} instant pack openings`);
    console.log(`   📦 Each pack contains 1 unique card (random rarity: 60% common, 30% uncommon, 10% rare)`)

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