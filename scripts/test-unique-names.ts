#!/usr/bin/env tsx
/**
 * Test script for unique Pokemon name generation
 * Usage: tsx scripts/test-unique-names.ts
 */

import { generateUniquePokemonName, getPokemonNameGenerator } from '../src/features/generation/name-service';
import { getOriginalPokemonPool, getRandomUniquePokemonName } from '../src/utils/pokemon-pool';

async function main() {
  console.log('🧪 Testing Unique Pokemon Name Generation\n');

  try {
    // Test 1: Single name generation
    console.log('📝 Test 1: Single name generation');
    const uniqueName = await generateUniquePokemonName('Pikachu');
    console.log(`   Input: Pikachu`);
    console.log(`   Generated: ${uniqueName}\n`);

    // Test 2: Multiple names from common Pokemon
    console.log('📝 Test 2: Multiple name generation');
    const testNames = ['Charmander', 'Bulbasaur', 'Squirtle', 'Eevee'];
    for (const name of testNames) {
      try {
        const generated = await generateUniquePokemonName(name);
        console.log(`   ${name} → ${generated}`);
      } catch (error) {
        console.log(`   ${name} → ERROR: ${error instanceof Error ? error.message : error}`);
      }
    }
    console.log();

    // Test 3: Cache functionality
    console.log('📝 Test 3: Cache functionality');
    const generator = await getPokemonNameGenerator();
    const statsBeforeCache = generator.getCacheStats();
    console.log(`   Cache entries before: ${statsBeforeCache.totalEntries}`);
    
    // Generate a name that should be cached
    const cachedName = await generateUniquePokemonName('Mewtwo');
    console.log(`   Generated: Mewtwo → ${cachedName}`);
    
    // Try to get the same name again (should be instant from cache)
    const cachedNameAgain = await generateUniquePokemonName('Mewtwo');
    console.log(`   From cache: Mewtwo → ${cachedNameAgain}`);
    console.log(`   Names match: ${cachedName === cachedNameAgain ? '✅' : '❌'}`);
    
    const statsAfterCache = generator.getCacheStats();
    console.log(`   Cache entries after: ${statsAfterCache.totalEntries}\n`);

    // Test 4: Random name generation (integration test)
    console.log('📝 Test 4: Random name from pool');
    try {
      const randomName = await getRandomUniquePokemonName('http://localhost:3000');
      console.log(`   Random unique name: ${randomName}\n`);
    } catch (error) {
      console.log(`   ERROR: ${error instanceof Error ? error.message : error}\n`);
    }

    // Test 5: Original Pokemon pool (should still work)
    console.log('📝 Test 5: Original Pokemon pool access');
    try {
      const originalPool = await getOriginalPokemonPool('http://localhost:3000');
      console.log(`   Original pool size: ${originalPool.length}`);
      console.log(`   First 5 names: ${originalPool.slice(0, 5).join(', ')}\n`);
    } catch (error) {
      console.log(`   ERROR: ${error instanceof Error ? error.message : error}\n`);
    }

    // Test 6: Error handling
    console.log('📝 Test 6: Error handling');
    try {
      // Test with empty name
      await generateUniquePokemonName('');
    } catch (error) {
      console.log(`   Empty name handling: ✅ (${error instanceof Error ? error.message : error})`);
    }

    try {
      // Test with very long name
      await generateUniquePokemonName('ThisIsAnExtremelyLongPokemonNameThatShouldCauseIssues');
    } catch (error) {
      console.log(`   Long name handling: ✅ (handled gracefully)`);
    }

    console.log('\n🎉 All tests completed!');
    console.log('\nCache statistics:');
    const finalStats = generator.getCacheStats();
    console.log(`   Total cached names: ${finalStats.totalEntries}`);
    if (finalStats.oldestEntry) {
      console.log(`   Oldest entry: ${finalStats.oldestEntry}`);
    }
    if (finalStats.newestEntry) {
      console.log(`   Newest entry: ${finalStats.newestEntry}`);
    }

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Handle environment setup
if (!process.env.GOOGLE_AI_API_KEY) {
  console.warn('⚠️  GOOGLE_AI_API_KEY not found in environment variables');
  console.warn('   Some tests may fail or use fallback names');
  console.warn('   Set GOOGLE_AI_API_KEY in your .env file for full testing\n');
}

main().catch(console.error);
