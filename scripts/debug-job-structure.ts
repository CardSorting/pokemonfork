import { getSharedBossInstance } from '../src/features/booster-queue/pg-boss-worker';

async function debugJobStructure() {
  console.log('🔍 Debugging job structure received by worker...');
  
  try {
    const boss = await getSharedBossInstance();
    
    // Add a simple job
    console.log('\n1. Adding simple job...');
    const jobId = await boss.send('booster-jobs', {
      simple: 'test-data',
      id: 999,
      userId: 'struct-test'
    });
    console.log('Job added with ID:', jobId);
    
    // Set up worker with comprehensive logging
    console.log('\n2. Setting up debug worker...');
    
    const workId = await boss.work('booster-jobs', async (receivedJob) => {
      console.log('\n🎯 WORKER RECEIVED JOB:');
      console.log('Full job object:', JSON.stringify(receivedJob, null, 2));
      console.log('Job properties:');
      console.log('- receivedJob.id:', (receivedJob as any).id);
      console.log('- receivedJob.name:', (receivedJob as any).name);
      console.log('- receivedJob.data:', JSON.stringify((receivedJob as any).data, null, 2));
      console.log('- receivedJob.data type:', typeof (receivedJob as any).data);
      
      if ((receivedJob as any).data) {
        console.log('Data properties:');
        Object.keys((receivedJob as any).data).forEach(key => {
          console.log(`  - data.${key}:`, (receivedJob as any).data[key]);
        });
      }
      
      console.log('Processing job...');
      
      // Simulate success
      await new Promise(resolve => setTimeout(resolve, 500));
      console.log('✅ Job completed successfully');
      
      return Promise.resolve();
    });
    
    console.log('Worker set up with ID:', workId);
    
    // Wait for processing
    console.log('\n3. Waiting for job processing...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Check final state
    const queueSize = await boss.getQueueSize('booster-jobs');
    console.log('Final queue size:', queueSize);
    
    await boss.stop();
    console.log('✅ Debug completed');
    
  } catch (error) {
    console.error('❌ Debug failed:', error);
    console.error('Stack:', (error as any).stack);
  }
}

debugJobStructure().catch(console.error);