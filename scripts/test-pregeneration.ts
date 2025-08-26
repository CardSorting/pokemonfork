#!/usr/bin/env tsx

import 'dotenv/config';
import { poolService } from '../src/features/pregeneration/pool-service';
import { PreGenerationWorker } from '../src/features/pregeneration/worker';
import { getPreGenerationManager } from '../src/features/pregeneration/manager';

async function testPreGeneration() {
  console.log('🔄 Testing Pre-Generation System');
  console.log('=====================================');

  try {
    // Test 1: Pool Service
    console.log('\n1. Testing Pool Service...');
    
    const stats = await poolService.getPoolStats();
    console.log('Current pool stats:', stats);
    
    const totalSize = await poolService.getTotalPoolSize();
    console.log('Total pool size:', totalSize);
    
    const packsNeeding = await poolService.getPacksNeedingGeneration();
    console.log('Packs needing generation:', packsNeeding);

    // Test 2: Single Card Generation
    console.log('\n2. Testing Single Card Generation...');
    
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    const worker = new PreGenerationWorker(baseUrl);
    
    // Generate one test card
    console.log('Generating test card...');
    
    // Add test card to pool
    const testCardData = {
      name: 'TestMon',
      type: 'Electric',
      supertype: 'Pokémon',
      rarity: 'Common',
      hitpoints: 60,
      illustrator: 'Test Artist',
      description: 'Test pre-generated card',
      packSlug: 'eldersigil',
      raritySlot: 'common' as const,
    };
    
    const cardId = await poolService.addToPool(testCardData);
    console.log('✅ Test card added to pool with ID:', cardId);

    // Test 3: Drawing from Pool
    console.log('\n3. Testing Pool Drawing...');
    
    const drawnCardId = await poolService.drawCard('eldersigil', 'common', 'test-user-123');
    console.log('Drawn card ID:', drawnCardId);
    
    if (drawnCardId) {
      console.log('✅ Successfully drew card from pool');
    } else {
      console.log('ℹ️ No cards available to draw');
    }

    // Test 4: Manager Status
    console.log('\n4. Testing Manager Status...');
    
    const manager = getPreGenerationManager(baseUrl);
    const status = await manager.getStatus();
    console.log('Manager status:', status);

    console.log('\n✅ Pre-Generation System Test Completed Successfully!');
    console.log('=====================================');

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run the test
testPreGeneration();