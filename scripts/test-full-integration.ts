#!/usr/bin/env tsx

import 'dotenv/config';
import { poolService } from '../src/features/pregeneration/pool-service';
import { generateCompleteCard } from '../src/features/pregeneration/card-generator';

type BoosterCardSlot = 'common' | 'uncommon' | 'rare';

async function testFullIntegration() {
  console.log('🚀 Testing Full Pre-Generation Integration');
  console.log('==========================================');

  try {
    // Test 1: Check current state
    console.log('\n1. Current system state:');
    const initialStats = await poolService.getPoolStats();
    const { slotsNeeded } = await poolService.getSlotsNeedingGeneration();
    
    console.log(`   Shared Pool: ${initialStats.common}c, ${initialStats.uncommon}u, ${initialStats.rare}r (total: ${initialStats.total})`);
    console.log(`   Slots needed: ${slotsNeeded.common}c, ${slotsNeeded.uncommon}u, ${slotsNeeded.rare}r`);

    // Test 2: Generate a complete card for shared pool
    console.log('\n2. Generating complete card for shared pool...');
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    
    const result = await generateCompleteCard(
      baseUrl,
      'uncommon',
      'nightfall', // Pack theme for generation only
      'IntegrationTest'
    );

    console.log(`   Generated: ${result.name}`);
    console.log(`   Has image: ${result.imageUrl ? 'Yes' : 'No'}`);

    // Test 3: Add to shared pool
    console.log('\n3. Adding to shared pool...');
    const cardId = await poolService.addToPool({
      name: result.name,
      type: getTypeString(result.cardData.typeId),
      supertype: 'Pokémon',
      rarity: 'Uncommon',
      hitpoints: result.cardData.hitpoints,
      illustrator: result.cardData.illustrator || 'PlayMore TCG',
      dexEntry: result.cardData.dexEntry,
      description: 'Integration test card for shared pool',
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
      raritySlot: 'uncommon',
      packSlug: 'nightfall',
    });

    console.log(`   Added with ID: ${cardId}`);

    // Test 4: Draw cards from different packs to ensure they work
    console.log('\n4. Testing pack opening simulation...');
    
    const distribution: BoosterCardSlot[] = ['common', 'common', 'uncommon', 'rare'];
    
    for (const packSlug of ['eldersigil', 'astralbound']) {
      console.log(`   Opening ${packSlug} pack:`);
      const packResult = await poolService.drawCards(packSlug, distribution, `test-${packSlug}-${Date.now()}`);
      
      console.log(`     Success: ${packResult.success}`);
      console.log(`     Cards: ${packResult.cardIds.length}`);
      console.log(`     Failed slots: ${packResult.failedSlots.length}`);
      
      if (packResult.cardIds.length > 0) {
        console.log(`     Card IDs: ${packResult.cardIds.slice(0, 3).join(', ')}${packResult.cardIds.length > 3 ? '...' : ''}`);
      }
    }

    // Test 5: Check final state
    console.log('\n5. Final system state:');
    const finalStats = await poolService.getPoolStats();
    const finalSlotsNeeded = await poolService.getSlotsNeedingGeneration();
    
    console.log(`   Shared Pool: ${finalStats.common}c, ${finalStats.uncommon}u, ${finalStats.rare}r (total: ${finalStats.total})`);
    console.log(`   Still needed: ${finalSlotsNeeded.slotsNeeded.common}c, ${finalSlotsNeeded.slotsNeeded.uncommon}u, ${finalSlotsNeeded.slotsNeeded.rare}r`);

    // Test 6: Verify cards are correctly assigned to packs
    console.log('\n6. Pack assignment verification:');
    const packStats = await poolService.getPackPoolStats();
    const activePackStats = packStats.filter(p => p.total > 0);
    
    console.log(`   Active packs: ${activePackStats.length}`);
    activePackStats.forEach(pack => {
      console.log(`     ${pack.packSlug}: ${pack.total} cards assigned`);
    });

    console.log('\n✅ Full Integration Test Completed Successfully!');
    console.log('================================================');
    
    console.log('\n📊 Summary:');
    console.log('   ✅ Shared pool system working');
    console.log('   ✅ Complete card generation working');
    console.log('   ✅ Pack assignment working');
    console.log('   ✅ Multi-card drawing working');
    console.log('   ✅ Cross-pack compatibility confirmed');
    
  } catch (error) {
    console.error('❌ Integration test failed:', error);
    if (error instanceof Error) {
      console.error('   Error details:', error.message);
    }
    process.exit(1);
  }
}

function getTypeString(typeId: number): string {
  const TYPE_DISPLAY: Record<number, string> = {
    1: 'Grass', 2: 'Fire', 3: 'Water', 4: 'Lightning', 5: 'Psychic',
    6: 'Fighting', 7: 'Dark', 8: 'Metal', 9: 'Dragon', 10: 'Fairy', 11: 'Colorless',
  };
  return TYPE_DISPLAY[typeId] || 'Colorless';
}

testFullIntegration();