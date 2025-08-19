import { getSharedBossInstance, getPgBossWorkerPool } from '../src/features/booster-queue/pg-boss-worker';
import { addJobToQueue, getQueueStats } from '../src/features/booster-queue/manager';
import { getPgBossQueue } from '../src/features/booster-queue/pg-boss-queue';
import type { Job } from '../src/features/booster-queue/pg-boss-queue';

async function investigatePgBoss() {
  console.log('🔍 Deep investigation of pg-boss implementation...');
  
  try {
    // Step 1: Check shared instance initialization
    console.log('\n1. Testing shared instance initialization...');
    const boss = await getSharedBossInstance();
    console.log('✅ Shared instance obtained');
    
    // Step 2: Check pg-boss internal state
    console.log('\n2. Checking pg-boss internal state...');
    
    // Add a job directly through pg-boss to see what happens
    console.log('\n3. Adding job directly through pg-boss...');
    const directJobId = await boss.send('booster-jobs', {
      id: Date.now(),
      userId: 'direct-test',
      baseUrl: 'http://localhost:3000',
      metadata: { direct: true }
    });
    console.log('Direct job added with ID:', directJobId);
    
    // Check queue size
    const queueSize = await boss.getQueueSize('booster-jobs');
    console.log('Queue size after direct add:', queueSize);
    
    // Step 4: Test through our manager
    console.log('\n4. Testing through our manager...');
    const testJob: Job = {
      id: Date.now() + 1,
      userId: 'manager-test',
      baseUrl: 'http://localhost:3000',
      priority: 1,
      metadata: { manager: true },
    };
    
    const managerResult = await addJobToQueue(testJob);
    console.log('Manager add result:', managerResult);
    
    const newQueueSize = await boss.getQueueSize('booster-jobs');
    console.log('Queue size after manager add:', newQueueSize);
    
    // Step 5: Start workers and see what happens
    console.log('\n5. Starting workers...');
    const workerPool = getPgBossWorkerPool();
    await workerPool.startAll();
    console.log('✅ Workers started');
    
    // Wait and check again
    console.log('\n6. Monitoring for 10 seconds...');
    for (let i = 0; i < 10; i++) {
      const currentSize = await boss.getQueueSize('booster-jobs');
      console.log(`${i + 1}s: Queue size = ${currentSize}`);
      
      if (currentSize === 0 && i > 0) {
        console.log('✅ Jobs processed!');
        break;
      }
      
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    // Step 7: Check what workers are doing
    console.log('\n7. Worker status:');
    const status = workerPool.getStatus();
    console.log(JSON.stringify(status, null, 2));
    
    // Cleanup
    console.log('\n8. Cleanup...');
    await workerPool.stopAll();
    console.log('✅ Workers stopped');
    
  } catch (error) {
    console.error('❌ Investigation failed:', error);
    console.error((error as any).stack);
  }
}

investigatePgBoss().catch(console.error);