import { addJobToQueue, getQueueStats } from '../src/features/booster-queue/manager';
import type { Job } from '../src/features/booster-queue/pg-boss-queue';

async function quickTest() {
  console.log('🧪 Quick pg-boss test...');

  const testJob: Job = {
    id: Date.now(),
    userId: 'test-user',
    baseUrl: 'http://localhost:3000',
    priority: 1,
    metadata: { test: true },
  };

  console.log('Adding test job...');
  const result = await addJobToQueue(testJob);
  console.log('Result:', result ? '✅' : '❌');

  console.log('Getting queue stats...');
  const stats = await getQueueStats();
  console.log('Health:', stats.isHealthy ? '✅' : '❌');

  console.log('✅ Quick test completed');
}

quickTest().catch(console.error);