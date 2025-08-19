import { getPgBossWorkerPool } from '../src/features/booster-queue/pg-boss-worker';
import { addJobToQueue, getQueueStats } from '../src/features/booster-queue/manager';
import type { Job } from '../src/features/booster-queue/pg-boss-queue';

async function testCompleteWorkflow() {
  console.log('🧪 Testing complete pg-boss workflow...');
  
  let workerPool: any = null;
  
  try {
    // Step 1: Start worker pool
    console.log('\n1. Starting worker pool...');
    workerPool = getPgBossWorkerPool();
    await workerPool.startAll();
    
    const status = workerPool.getStatus();
    console.log('Worker status:', status);
    
    // Step 2: Add a test job
    console.log('\n2. Adding test job...');
    const testJob: Job = {
      id: Date.now(),
      userId: 'test-user-' + Date.now(),
      baseUrl: 'http://localhost:3000',
      priority: 1,
      metadata: { test: true, description: 'Full workflow test' },
    };

    const addResult = await addJobToQueue(testJob);
    console.log('Job addition result:', addResult ? '✅ Success' : '❌ Failed');

    // Step 3: Monitor queue stats
    console.log('\n3. Monitoring queue stats...');
    for (let i = 0; i < 10; i++) {
      const stats = await getQueueStats();
      console.log(`Check ${i + 1}:`, {
        healthy: stats.isHealthy ? '✅' : '❌',
        messageCount: stats.messageCount,
        consumerCount: stats.consumerCount,
        timestamp: new Date().toISOString(),
      });
      
      if (stats.messageCount === 0) {
        console.log('✅ Job processed successfully!');
        break;
      }
      
      // Wait 2 seconds before next check
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    console.log('\n✅ Complete workflow test finished!');

  } catch (error) {
    console.error('\n❌ Test failed:', error);
  } finally {
    // Cleanup
    if (workerPool) {
      console.log('\n🧹 Stopping worker pool...');
      try {
        await workerPool.stopAll();
        console.log('✅ Worker pool stopped');
      } catch (error) {
        console.error('❌ Error stopping worker pool:', error);
      }
    }
  }
}

// Run the test
testCompleteWorkflow().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});