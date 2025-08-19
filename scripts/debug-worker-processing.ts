import { getSharedBossInstance } from '../src/features/booster-queue/pg-boss-worker';

async function debugWorkerProcessing() {
  console.log('🔍 Debugging worker processing...');
  
  try {
    const boss = await getSharedBossInstance();
    
    // Add a job
    console.log('\n1. Adding job...');
    const jobId = await boss.send('booster-jobs', {
      id: 12345,
      userId: 'debug-user',
      baseUrl: 'http://localhost:3000',
      metadata: { debug: true }
    });
    console.log('Job ID:', jobId);
    
    const queueSize = await boss.getQueueSize('booster-jobs');
    console.log('Queue size after add:', queueSize);
    
    // Set up worker with detailed logging
    console.log('\n2. Setting up worker with detailed logging...');
    let jobsReceived = 0;
    let jobsProcessed = 0;
    
    const workId = await boss.work('booster-jobs', async (job) => {
      jobsReceived++;
      console.log('🎯 Received job:', {
        id: (job as any).id,
        name: (job as any).name,
        data: (job as any).data,
        dataType: typeof (job as any).data
      });
      
      try {
        // Simulate processing
        await new Promise(resolve => setTimeout(resolve, 1000));
        jobsProcessed++;
        console.log('✅ Job processed successfully');
        return Promise.resolve();
      } catch (error) {
        console.error('❌ Job processing failed:', error);
        throw error;
      }
    });
    
    console.log('Worker ID:', workId);
    
    // Monitor for a while
    console.log('\n3. Monitoring for 10 seconds...');
    for (let i = 0; i < 10; i++) {
      const size = await boss.getQueueSize('booster-jobs');
      console.log(`${i + 1}s: Queue=${size}, Received=${jobsReceived}, Processed=${jobsProcessed}`);
      
      if (size === 0 && jobsProcessed > 0) {
        console.log('✅ Job processed!');
        break;
      }
      
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    // Add another job while worker is running
    console.log('\n4. Adding another job...');
    const jobId2 = await boss.send('booster-jobs', { live: 'test' });
    console.log('Second job ID:', jobId2);
    
    // Wait a bit more
    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('Final stats: Received=', jobsReceived, 'Processed=', jobsProcessed);
    
    // Cleanup
    await boss.stop();
    console.log('✅ Test completed');
    
  } catch (error) {
    console.error('❌ Debug failed:', error);
  }
}

debugWorkerProcessing().catch(console.error);