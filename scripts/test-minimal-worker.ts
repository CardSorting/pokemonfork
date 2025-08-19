import { getSharedBossInstance } from '../src/features/booster-queue/pg-boss-worker';

async function testMinimalWorker() {
  console.log('🔍 Minimal worker test...');
  
  try {
    const boss = await getSharedBossInstance();
    console.log('✅ Boss instance obtained');
    
    // Add simple job
    const jobId = await boss.send('booster-jobs', { test: 'simple' });
    console.log('Job added:', jobId);
    
    // Create simple worker that just logs
    let jobsProcessed = 0;
    
    console.log('Setting up worker...');
    const workId = await boss.work('booster-jobs', async (receivedJob) => {
      console.log('\n🎯 WORKER CALLED!');
      console.log('Received:', JSON.stringify(receivedJob, null, 2));
      
      jobsProcessed++;
      console.log(`Processing job #${jobsProcessed}...`);
      
      // Just complete successfully
      await new Promise(resolve => setTimeout(resolve, 100));
      console.log('✅ Job completed successfully');
    });
    
    console.log('Worker started with ID:', workId);
    
    // Wait and see what happens
    console.log('Waiting 10 seconds...');
    await new Promise(resolve => setTimeout(resolve, 10000));
    
    console.log(`Final: ${jobsProcessed} jobs processed`);
    
    await boss.stop();
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    console.error((error as any).stack);
  }
}

testMinimalWorker().catch(console.error);