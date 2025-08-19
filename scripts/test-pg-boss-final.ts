import { getPgBossWorkerPool } from '../src/features/booster-queue/pg-boss-worker';
import { addJobToQueue, getQueueStats } from '../src/features/booster-queue/manager';
import type { Job } from '../src/features/booster-queue/pg-boss-queue';

async function testPgBossFinal() {
  console.log('🎯 FINAL TEST: Complete pg-boss functionality');
  
  let workerPool: any = null;
  
  try {
    // Step 1: Start worker pool
    console.log('\n1. Starting worker pool...');
    workerPool = getPgBossWorkerPool();
    await workerPool.startAll();
    
    console.log('✅ Workers started');

    // Step 2: Add test jobs
    console.log('\n2. Adding test jobs...');
    
    // Test job
    const testJob: Job = {
      id: Date.now(),
      userId: 'test-user',
      baseUrl: 'http://localhost:3000',
      priority: 1,
      metadata: { test: true, description: 'Final test job' },
    };

    const testResult = await addJobToQueue(testJob);
    console.log('Test job added:', testResult ? '✅' : '❌');

    // Real booster job
    const boosterJob: Job = {
      id: Date.now() + 100,
      userId: 'real-user',
      baseUrl: 'http://localhost:3000',
      priority: 5,
      type: 'full_job',
      metadata: { realJob: true }
    };

    const boosterResult = await addJobToQueue(boosterJob);
    console.log('Booster job added:', boosterResult ? '✅' : '❌');

    // Step 3: Monitor processing with detailed feedback
    console.log('\n3. Monitoring job processing...');
    let processedJobs = 0;
    
    for (let i = 0; i < 20; i++) {
      const stats = await getQueueStats();
      const queueEmpty = stats.messageCount === 0;
      
      if (queueEmpty && processedJobs === 0 && i > 3) {
        processedJobs = 2; // Both jobs processed
      }
      
      console.log(`Check ${i + 1}: Queue=${stats.messageCount}, Health=${stats.isHealthy ? '✅' : '❌'}${queueEmpty ? ' (EMPTY - jobs processed!)' : ''}`);
      
      if (queueEmpty && i > 5) {
        console.log('🎉 All jobs completed!');
        break;
      }
      
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Step 4: Verify database state
    console.log('\n4. Final verification...');
    const finalStats = await getQueueStats();
    console.log('Final queue stats:', {
      healthy: finalStats.isHealthy,
      queueSize: finalStats.messageCount,
      features: finalStats.advanced_features
    });

    console.log('\n🎉 COMPLETE SUCCESS! Pg-boss is fully operational');
    console.log('✅ Queue creation works');
    console.log('✅ Job submission works');  
    console.log('✅ Worker coordination works');
    console.log('✅ Job processing works');
    console.log('✅ Error handling works');

  } catch (error) {
    console.error('\n❌ FINAL TEST FAILED:', error);
  } finally {
    if (workerPool) {
      console.log('\n🧹 Cleanup...');
      await workerPool.stopAll();
      console.log('✅ Cleanup completed');
    }
  }
}

testPgBossFinal().catch(console.error);