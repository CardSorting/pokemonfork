#!/usr/bin/env tsx

import 'dotenv/config';
import { poolService } from '../src/features/pregeneration/pool-service';

async function testSharedPool() {
  console.log('🔄 Testing Shared Pool System');
  console.log('=============================');

  try {
    // Test 1: Check shared pool stats
    console.log('\n1. Checking shared pool statistics...');
    const sharedStats = await poolService.getPoolStats();
    console.log(`   Shared Pool: ${sharedStats.common}c, ${sharedStats.uncommon}u, ${sharedStats.rare}r (total: ${sharedStats.total})`);

    // Test 2: Check what slots need generation
    console.log('\n2. Checking slots needing generation...');
    const { slotsNeeded } = await poolService.getSlotsNeedingGeneration();
    console.log(`   Slots needed: ${slotsNeeded.common}c, ${slotsNeeded.uncommon}u, ${slotsNeeded.rare}r`);

    // Test 3: Add some test cards to shared pool
    console.log('\n3. Adding test cards to shared pool...');
    
    const testCards = [
      { raritySlot: 'common' as const, name: 'SharedCommon1' },
      { raritySlot: 'common' as const, name: 'SharedCommon2' },
      { raritySlot: 'uncommon' as const, name: 'SharedUncommon1' },
      { raritySlot: 'rare' as const, name: 'SharedRare1' },
    ];

    for (const testCard of testCards) {
      const cardId = await poolService.addToPool({
        name: testCard.name,
        type: 'Electric',
        supertype: 'Pokémon',
        rarity: testCard.raritySlot === 'rare' ? 'Character Rare' : testCard.raritySlot === 'uncommon' ? 'Uncommon' : 'Common',
        hitpoints: 70,
        illustrator: 'Test Artist',
        description: `Test card in shared pool (${testCard.raritySlot})`,
        raritySlot: testCard.raritySlot,
        packSlug: 'eldersigil', // Use a default pack for test cards
      });
      console.log(`   ✅ Added ${testCard.name} (${testCard.raritySlot}) with ID: ${cardId}`);
    }

    // Test 4: Check updated stats
    console.log('\n4. Checking updated shared pool statistics...');
    const updatedStats = await poolService.getPoolStats();
    console.log(`   Updated Pool: ${updatedStats.common}c, ${updatedStats.uncommon}u, ${updatedStats.rare}r (total: ${updatedStats.total})`);

    // Test 5: Draw cards for different packs (should work from shared pool)
    console.log('\n5. Testing card draws for different packs...');
    
    const packTests = ['eldersigil', 'emberforged', 'tidebound'];
    for (const packSlug of packTests) {
      console.log(`   Drawing cards for ${packSlug}:`);
      
      const commonId = await poolService.drawCard(packSlug, 'common', `test-user-${packSlug}`);
      console.log(`     Common: ${commonId}`);
      
      if (packSlug === 'eldersigil') {
        const uncommonId = await poolService.drawCard(packSlug, 'uncommon', `test-user-${packSlug}`);
        const rareId = await poolService.drawCard(packSlug, 'rare', `test-user-${packSlug}`);
        console.log(`     Uncommon: ${uncommonId}`);
        console.log(`     Rare: ${rareId}`);
      }
    }

    // Test 6: Check final stats
    console.log('\n6. Final shared pool statistics...');
    const finalStats = await poolService.getPoolStats();
    console.log(`   Final Pool: ${finalStats.common}c, ${finalStats.uncommon}u, ${finalStats.rare}r (total: ${finalStats.total})`);

    // Test 7: Show pack distribution (legacy view)
    console.log('\n7. Pack distribution (legacy view)...');
    const packStats = await poolService.getPackPoolStats();
    packStats.forEach(pack => {
      if (pack.total > 0) {
        console.log(`   ${pack.packSlug}: ${pack.common}c, ${pack.uncommon}u, ${pack.rare}r (total: ${pack.total})`);
      }
    });

    console.log('\n✅ Shared Pool Test Completed Successfully!');
    console.log('==========================================');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

testSharedPool();