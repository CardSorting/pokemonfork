import { NextResponse } from 'next/server';
import { getMemoryQueue } from '../../../features/booster-queue/memory-queue';
import { getMemoryWorkerPool } from '../../../features/booster-queue/memory-worker';
import { addJobToQueue } from '../../../features/booster-queue/manager';

export async function GET() {
  try {
    const queue = getMemoryQueue();
    const workerPool = getMemoryWorkerPool();
    
    // Create a test job
    const testJob = {
      id: 999,
      userId: 'test-user',
      baseUrl: 'http://localhost:3000',
      priority: 5,
      type: 'full_job' as const,
      metadata: { test: true }
    };
    
    console.log('[TestWorker] Adding test job to queue...');
    const success = await addJobToQueue(testJob);
    
    const queueSize = queue.getQueueSize();
    const workerStatus = workerPool.getStatus();
    
    return NextResponse.json({
      success,
      message: 'Test job added to queue',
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
