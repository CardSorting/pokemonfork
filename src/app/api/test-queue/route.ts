import { NextResponse } from 'next/server';
import { getMemoryQueue } from '../../../features/booster-queue/memory-queue';
import { getMemoryWorkerPool } from '../../../features/booster-queue/memory-worker';

export async function GET() {
  try {
    const queue = getMemoryQueue();
    const workerPool = getMemoryWorkerPool();
    
    const queueSize = queue.getQueueSize();
    const queueStats = queue.getStats();
    const workerStatus = workerPool.getStatus();
    
    console.log(`[TestQueue] Queue size: ${queueSize}`);
    console.log(`[TestQueue] Worker status:`, workerStatus);
    
    return NextResponse.json({
      queue: {
        size: queueSize,
        stats: queueStats,
        isHealthy: queue.isHealthy()
      },
      workers: workerStatus,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('[TestQueue] Error:', error);
    return NextResponse.json({ 
      error: 'Failed to get queue status',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
