#!/usr/bin/env tsx

import 'dotenv/config';
import { generateCompleteCard } from '../src/features/pregeneration/card-generator';

async function testGenerationComparison() {
  console.log('🔍 Testing Generation Logic Comparison');
  console.log('=====================================');

  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    
    console.log('\n1. Generating a complete card with new logic...');
    const startTime = Date.now();
    
    const result = await generateCompleteCard(
      baseUrl,
      'uncommon',
      'nightfall',
      'ComparisonTest'
    );
    
    const duration = Date.now() - startTime;
    
    console.log('✅ Card Generation Results:');
    console.log(`   Duration: ${Math.round(duration / 1000)}s`);
    console.log(`   Name: ${result.name}`);
    console.log(`   Type: ${result.cardData.typeId ? getTypeString(result.cardData.typeId) : 'Unknown'}`);
    console.log(`   HP: ${result.cardData.hitpoints}`);
    console.log(`   Has ability: ${result.cardData.hasAbility ? 'Yes' : 'No'}`);
    console.log(`   Move 1: ${result.cardData.move1?.name || 'None'}`);
    console.log(`   Move 2: ${result.cardData.hasMove2 ? result.cardData.move2?.name || 'None' : 'None'}`);
    console.log(`   Has image: ${result.imageUrl ? 'Yes' : 'No'}`);
    console.log(`   Illustrator: ${result.cardData.illustrator}`);
    console.log(`   Dex entry: ${result.cardData.dexEntry?.substring(0, 50)}...`);

    console.log('\n2. Verifying card editor state structure...');
    const requiredFields = [
      'name', 'hitpoints', 'typeId', 'rarityId', 'move1', 'hasMove2',
      'cardNumber', 'totalInSet', 'illustrator', 'weaknessTypeId',
      'retreatCost', 'baseSetId', 'supertypeId', 'subtypeId'
    ];
    
    const missingFields = requiredFields.filter(field => !(field in result.cardEditorState));
    if (missingFields.length > 0) {
      console.log(`   ❌ Missing required fields: ${missingFields.join(', ')}`);
    } else {
      console.log('   ✅ All required card editor fields present');
    }

    console.log('\n3. Checking data completeness...');
    console.log(`   Card data properties: ${Object.keys(result.cardData).length}`);
    console.log(`   Editor state properties: ${Object.keys(result.cardEditorState).length}`);
    console.log(`   Image data: ${result.imageData ? 'Present' : 'None'}`);

    // Check for template/fallback indicators
    if (result.name.includes('GeneratedMon') || result.name.includes('PreGenMon')) {
      console.log('   ⚠️  Using fallback name generation');
    } else {
      console.log('   ✅ Using proper Pokemon-inspired name');
    }

    if (result.cardData.illustrator === 'PlayMore TCG' && !result.cardData.dexEntry) {
      console.log('   ⚠️  Appears to be fallback card data');
    } else {
      console.log('   ✅ Using complete AI-generated data');
    }

    console.log('\n✅ Generation Comparison Test Complete!');
    console.log('======================================');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    if (error instanceof Error) {
      console.error('   Error details:', error.message);
      console.error('   Stack:', error.stack);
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

testGenerationComparison();