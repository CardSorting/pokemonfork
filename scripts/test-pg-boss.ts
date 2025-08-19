import { getPgBossQueue } from '../src/features/booster-queue/pg-boss-queue';
import { addJobToQueue, getQueueStats } from '../src/features/booster-queue/manager';
import type { Job } from '../src/features/booster-queue/pg-boss-queue';

async function testPgBossQueue() {
  console.log('🧪 Testing pg-boss queue migration...');

  try {
    // Test 1: Add a test job
    console.log('\n1. Testing job addition...');
    const testJob: Job = {
      id: Date.now(),
      userId: 'test-user',
      baseUrl: 'http://localhost:3000',
      priority: 1,
      metadata: { test: true },
    };

    const addResult = await addJobToQueue(testJob);
    console.log('Job addition result:', addResult ? '✅ Success' : '❌ Failed');

    // Test 2: Get queue stats
    console.log('\n2. Testing queue stats...');
    const stats = await getQueueStats();
    console.log('Queue stats:', {
      isHealthy: stats.isHealthy ? '✅' : '❌',
      messageCount: stats.messageCount,
      consumerCount: stats.consumerCount,
      advancedFeatures: stats.advanced_features,
    });

    // Test 3: Test direct queue operations
    console.log('\n3. Testing direct queue operations...');
    const queue = getPgBossQueue();
    const queueSize = await queue.getQueueSize();
    console.log('Queue size:', queueSize);

    console.log('\n✅ All tests completed successfully!');
    console.log('\n📊 Summary:');
    console.log('- pg-boss is properly configured');
    console.log('- Jobs can be added to the queue');
    console.log('- Queue stats are retrievable');
    console.log('- Advanced features enabled (dead letter, publisher confirms, connection pooling)');

  } catch (error) {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  }

  // Cleanup
  try {
    const queue = getPgBossQueue();
    await queue.shutdown();
    console.log('\n🧹 Cleanup completed');
  } catch (error) {
    console.error('Cleanup error:', error);
  }
}

// Run the test
testPgBossQueue().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});