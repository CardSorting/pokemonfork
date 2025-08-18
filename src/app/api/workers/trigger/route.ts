import { NextRequest, NextResponse } from 'next/server';
import { getMemoryQueue } from '../../../../features/booster-queue/memory-queue';
import { getMemoryWorkerPool } from '../../../../features/booster-queue/memory-worker';
import { addJobToQueue } from '../../../../features/booster-queue/manager';

export async function GET(request: NextRequest) {
  try {
    const queue = getMemoryQueue();
    const workerPool = getMemoryWorkerPool();
    
    const queueStats = queue.getStats();
    const workerStatus = workerPool.getStatus();
    
    return NextResponse.json({
      success: true,
      queue: {
        size: queue.getQueueSize(),
        stats: queueStats,
        isHealthy: queue.isHealthy()
      },
      workers: workerStatus,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('[Workers/Trigger] GET error:', error);
    return NextResponse.json({ 
      error: 'Failed to get queue status',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('[Workers/Trigger] Manual job processing triggered');
    
    const queue = getMemoryQueue();
    const workerPool = getMemoryWorkerPool();
    
    // Get current queue status
    const queueSize = queue.getQueueSize();
    const workerStatus = workerPool.getStatus();
    
    console.log(`[Workers/Trigger] Queue size: ${queueSize}, Workers running: ${workerStatus.isRunning}`);
    
    if (queueSize === 0) {
      return NextResponse.json({
        success: true,
        message: 'No jobs in queue to process',
        queueSize: 0,
        processed: 0
      });
    }
    
    // Manually trigger processing by emitting an event
    // This should wake up any waiting workers
    queue.emit('job-added');
    
    return NextResponse.json({
      success: true,
      message: 'Job processing triggered',
      queueSize,
      workersRunning: workerStatus.isRunning,
      workerCount: workerStatus.workerCount
    });
    
  } catch (error) {
    console.error('[Workers/Trigger] POST error:', error);
    return NextResponse.json({ 
      error: 'Failed to trigger job processing',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
