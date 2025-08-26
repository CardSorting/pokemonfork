#!/usr/bin/env tsx

import 'dotenv/config';
import { poolService } from '../src/features/pregeneration/pool-service';

async function testDrawCards() {
  console.log('🎯 Testing Card Drawing from Pool');
  console.log('=================================');

  // Check initial stats
  console.log('\n1. Initial Pool Stats:');
  const initialStats = await poolService.getPoolStats();
  initialStats.forEach(pack => {
    if (pack.total > 0) {
      console.log(`  ${pack.packSlug}: ${pack.common}c, ${pack.uncommon}u, ${pack.rare}r (total: ${pack.total})`);
    }
  });

  // Test drawing individual cards
  console.log('\n2. Testing Individual Card Drawing:');
  
  const testUserId = 'test-user-' + Date.now();
  
  console.log('\nDrawing from eldersigil pack:');
  const commonCardId = await poolService.drawCard('eldersigil', 'common', testUserId);
  console.log(`  Common card ID: ${commonCardId}`);
  
  const uncommonCardId = await poolService.drawCard('eldersigil', 'uncommon', testUserId);
  console.log(`  Uncommon card ID: ${uncommonCardId}`);
  
  const rareCardId = await poolService.drawCard('eldersigil', 'rare', testUserId);
  console.log(`  Rare card ID: ${rareCardId}`);

  // Test drawing a full pack
  console.log('\n3. Testing Full Pack Drawing:');
  const distribution = ['common', 'common', 'common', 'uncommon', 'rare'] as const;
  
  const packResult = await poolService.drawCards('tidebound', distribution, testUserId + '-pack');
  console.log(`  Pack draw result: ${packResult.success ? 'SUCCESS' : 'FAILED'}`);
  console.log(`  Cards drawn: ${packResult.cardIds.length}`);
  console.log(`  Failed slots: ${packResult.failedSlots.length}`);
  
  if (packResult.cardIds.length > 0) {
    console.log(`  Card IDs: ${packResult.cardIds.join(', ')}`);
  }
  
  if (packResult.failedSlots.length > 0) {
    console.log(`  Failed slots: ${packResult.failedSlots.join(', ')}`);
  }

  // Check final stats
  console.log('\n4. Final Pool Stats:');
  const finalStats = await poolService.getPoolStats();
  finalStats.forEach(pack => {
    if (pack.total > 0) {
      console.log(`  ${pack.packSlug}: ${pack.common}c, ${pack.uncommon}u, ${pack.rare}r (total: ${pack.total})`);
    }
  });

  console.log('\n✅ Card Drawing Test Completed!');
}

testDrawCards().catch(console.error);