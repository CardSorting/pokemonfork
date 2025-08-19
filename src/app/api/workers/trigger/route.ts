import { NextRequest, NextResponse } from 'next/server';
import { getQueueStats } from '../../../../features/booster-queue/manager';
import { getWorkerStatus } from '../../../../features/booster-queue/worker-manager';
import { getPgBossQueue } from '../../../../features/booster-queue/pg-boss-queue';

export async function GET(request: NextRequest) {
  try {
    const queueStats = await getQueueStats();
    const workerStatus = await getWorkerStatus();
    const queue = getPgBossQueue();
    const queueSize = await queue.getQueueSize();
    
    return NextResponse.json({
      success: true,
      queue: {
        size: queueSize,
        stats: queueStats,
        isHealthy: queueStats.isHealthy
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
    console.log('[Workers/Trigger] Manual job processing status check');
    
    const queueStats = await getQueueStats();
    const workerStatus = await getWorkerStatus();
    const queue = getPgBossQueue();
    const queueSize = await queue.getQueueSize();
    
    console.log(`[Workers/Trigger] Queue size: ${queueSize}, Workers running: ${workerStatus.isRunning}`);
    
    return NextResponse.json({
      success: true,
      message: 'Queue status checked - pg-boss handles processing automatically',
      queueSize,
      workersRunning: workerStatus.isRunning,
      workerCount: 'workerCount' in workerStatus ? workerStatus.workerCount : 0,
      note: 'pg-boss processes jobs automatically when workers are running'
    });
    
  } catch (error) {
    console.error('[Workers/Trigger] POST error:', error);
    return NextResponse.json({ 
      error: 'Failed to check queue status',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
