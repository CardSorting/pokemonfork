import { getPgBossWorkerPool } from '../src/features/booster-queue/pg-boss-worker';
import { addJobToQueue, getQueueStats } from '../src/features/booster-queue/manager';
import type { Job } from '../src/features/booster-queue/pg-boss-queue';

async function debugTest() {
  console.log('🔍 Debug test for pg-boss job processing...');
  
  let workerPool: any = null;
  
  try {
    // Start worker pool
    console.log('\n1. Starting worker pool...');
    workerPool = getPgBossWorkerPool();
    await workerPool.startAll();
    
    // Wait a moment for workers to fully initialize
    console.log('Waiting 3 seconds for workers to initialize...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Add test job
    console.log('\n2. Adding test job...');
    const testJob: Job = {
      id: Date.now(),
      userId: 'debug-test-user',
      baseUrl: 'http://localhost:3000',
      priority: 1,
      metadata: { test: true, debug: true },
    };

    const addResult = await addJobToQueue(testJob);
    console.log('Job added:', addResult);
    
    // Monitor for longer period
    console.log('\n3. Monitoring for 15 seconds...');
    for (let i = 0; i < 15; i++) {
      const stats = await getQueueStats();
      console.log(`${i + 1}s: Queue size=${stats.messageCount}, Healthy=${stats.isHealthy}`);
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

  } catch (error) {
    console.error('❌ Debug test failed:', error);
  } finally {
    if (workerPool) {
      console.log('\n🧹 Cleanup...');
      await workerPool.stopAll();
    }
  }
}

debugTest().catch(console.error);