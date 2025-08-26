#!/usr/bin/env tsx

import 'dotenv/config';
import { PreGenerationWorker } from '../src/features/pregeneration/worker';
import { poolService } from '../src/features/pregeneration/pool-service';

async function testWorkerBatch() {
  console.log('⚙️ Testing Pre-Generation Worker Batch');
  console.log('======================================');

  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    
    // Check initial stats
    console.log('\n1. Initial pool stats:');
    const initialStats = await poolService.getPoolStats();
    const astralStats = initialStats.find(p => p.packSlug === 'astralbound');
    console.log(`   Astralbound pack: ${astralStats?.common}c, ${astralStats?.uncommon}u, ${astralStats?.rare}r (total: ${astralStats?.total})`);

    // Manually generate a few cards (simulating worker batch)
    console.log('\n2. Generating batch of 3 cards for astralbound pack...');
    
    const worker = new PreGenerationWorker(baseUrl);
    
    // Generate cards directly (bypassing the automatic cycle for testing)
    const startTime = Date.now();
    
    try {
      // Use reflection to access private method for testing
      const generateSingleCard = (worker as any).generateSingleCard.bind(worker);
      
      await generateSingleCard('astralbound', 'common');
      console.log('   ✅ Generated common card');
      
      await generateSingleCard('astralbound', 'uncommon');  
      console.log('   ✅ Generated uncommon card');
      
      await generateSingleCard('astralbound', 'rare');
      console.log('   ✅ Generated rare card');
      
    } catch (error) {
      console.error('   ❌ Batch generation failed:', error);
      return;
    }
    
    const duration = Date.now() - startTime;
    console.log(`   Batch completed in ${Math.round(duration / 1000)}s`);

    // Check final stats
    console.log('\n3. Final pool stats:');
    const finalStats = await poolService.getPoolStats();
    const finalAstralStats = finalStats.find(p => p.packSlug === 'astralbound');
    console.log(`   Astralbound pack: ${finalAstralStats?.common}c, ${finalAstralStats?.uncommon}u, ${finalAstralStats?.rare}r (total: ${finalAstralStats?.total})`);

    // Test drawing the generated cards
    console.log('\n4. Testing card draws:');
    const commonCard = await poolService.drawCard('astralbound', 'common', 'test-batch-user');
    const uncommonCard = await poolService.drawCard('astralbound', 'uncommon', 'test-batch-user');
    const rareCard = await poolService.drawCard('astralbound', 'rare', 'test-batch-user');
    
    console.log(`   Common card ID: ${commonCard}`);
    console.log(`   Uncommon card ID: ${uncommonCard}`);
    console.log(`   Rare card ID: ${rareCard}`);

    console.log('\n✅ Worker Batch Test Successful!');
    console.log('=================================');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

testWorkerBatch();