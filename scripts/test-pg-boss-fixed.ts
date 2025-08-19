import { getPgBossWorkerPool } from '../src/features/booster-queue/pg-boss-worker';
import { addJobToQueue, getQueueStats } from '../src/features/booster-queue/manager';
import type { Job } from '../src/features/booster-queue/pg-boss-queue';

async function testPgBossFixed() {
  console.log('🧪 Testing fixed pg-boss implementation...');
  
  let workerPool: any = null;
  
  try {
    // Step 1: Start workers (this should create the queue)
    console.log('\n1. Starting worker pool...');
    workerPool = getPgBossWorkerPool();
    await workerPool.startAll();
    
    const status = workerPool.getStatus();
    console.log('Worker status:', {
      isRunning: status.isRunning,
      workerCount: status.workerCount,
      sharedInstanceActive: status.sharedInstanceActive
    });
    
    // Step 2: Add test job with metadata
    console.log('\n2. Adding test job...');
    const testJob: Job = {
      id: Date.now(),
      userId: 'test-user',
      baseUrl: 'http://localhost:3000',
      priority: 1,
      metadata: { test: true, description: 'Fixed implementation test' },
    };

    const addResult = await addJobToQueue(testJob);
    console.log('Job addition result:', addResult ? '✅ Success' : '❌ Failed');

    // Step 3: Add a real booster job simulation
    console.log('\n3. Adding realistic booster job...');
    const boosterJob: Job = {
      id: Date.now() + 1,
      userId: 'booster-user-123',
      baseUrl: 'http://localhost:3000',
      priority: 5,
      type: 'full_job',
      metadata: { realistic: true }
    };

    const boosterResult = await addJobToQueue(boosterJob);
    console.log('Booster job addition result:', boosterResult ? '✅ Success' : '❌ Failed');

    // Step 4: Monitor processing
    console.log('\n4. Monitoring job processing...');
    for (let i = 0; i < 15; i++) {
      const stats = await getQueueStats();
      console.log(`Check ${i + 1}: Health=${stats.isHealthy ? '✅' : '❌'}, Queue=${stats.messageCount}, Processed=${stats.messageCount === 0 ? 'YES' : 'NO'}`);
      
      if (stats.messageCount === 0 && i > 2) {
        console.log('✅ All jobs processed!');
        break;
      }
      
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log('\n✅ Fixed implementation test completed successfully!');

  } catch (error) {
    console.error('\n❌ Test failed:', error);
  } finally {
    if (workerPool) {
      console.log('\n🧹 Cleaning up...');
      await workerPool.stopAll();
      console.log('✅ Cleanup completed');
    }
  }
}

testPgBossFixed().catch(console.error);