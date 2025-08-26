#!/usr/bin/env tsx

import 'dotenv/config';
import { generateCompleteCard } from '../src/features/pregeneration/card-generator';
import { poolService } from '../src/features/pregeneration/pool-service';

async function testCompleteGeneration() {
  console.log('🧪 Testing Complete Card Generation');
  console.log('==================================');

  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    
    console.log('\n1. Testing complete card generation...');
    const startTime = Date.now();
    
    const result = await generateCompleteCard(
      baseUrl,
      'rare',
      'eldersigil',
      'TestWorker'
    );
    
    const duration = Date.now() - startTime;
    console.log(`✅ Generated complete card in ${duration}ms`);
    console.log(`   Name: ${result.name}`);
    console.log(`   Has image: ${result.imageUrl ? 'Yes' : 'No'}`);
    console.log(`   Card data keys: ${Object.keys(result.cardData).length}`);
    console.log(`   Editor state keys: ${Object.keys(result.cardEditorState).length}`);

    console.log('\n2. Adding to pool...');
    const cardId = await poolService.addToPool({
      name: result.name,
      type: getTypeString(result.cardData.typeId),
      supertype: 'Pokémon',
      rarity: 'Character Rare',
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
      packSlug: 'eldersigil',
      raritySlot: 'rare',
    });

    console.log(`✅ Added to pool with ID: ${cardId}`);

    console.log('\n3. Testing pool draw...');
    const drawnCardId = await poolService.drawCard('eldersigil', 'rare', 'test-user-complete');
    console.log(`✅ Drew card from pool: ${drawnCardId}`);

    console.log('\n✅ Complete Generation Test Successful!');
    console.log('=====================================');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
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

testCompleteGeneration();