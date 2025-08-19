import { NextResponse } from 'next/server';
import { addJobToQueue, getQueueStats } from '../../../features/booster-queue/manager';
import { getWorkerStatus } from '../../../features/booster-queue/worker-manager';
import { getPgBossQueue } from '../../../features/booster-queue/pg-boss-queue';

export async function GET() {
  try {
    // Create a test job
    const testJob = {
      id: Date.now(), // Use timestamp to avoid ID conflicts
      userId: 'test-user',
      baseUrl: 'http://localhost:3000',
      priority: 5,
      type: 'full_job' as const,
      metadata: { test: true }
    };
    
    console.log('[TestWorker] Adding test job to pg-boss queue...');
    const success = await addJobToQueue(testJob);
    
    const queue = getPgBossQueue();
    const queueSize = await queue.getQueueSize();
    const workerStatus = await getWorkerStatus();
    
    return NextResponse.json({
      success,
      message: 'Test job added to pg-boss queue',
      jobId: testJob.id,
      queueSize,
      workerStatus,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('[TestWorker] Error:', error);
    return NextResponse.json({ 
      error: 'Failed to add test job',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
