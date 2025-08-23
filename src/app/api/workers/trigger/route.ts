import { NextRequest, NextResponse } from 'next/server';
import { getWorkerStatus } from '../../../../features/booster-queue/worker-manager';
import { getPgBossQueue } from '../../../../features/booster-queue/pg-boss-queue';
import { startWorkerProcess } from '../../../../features/booster-queue/worker-manager';
import { startAnimationWorkerProcess } from '../../../../features/animation-queue/worker-manager';

export async function GET(_request: NextRequest) {
  try {
    console.log('🔄 Triggering worker processes...');

    // Trigger both worker types
    await startWorkerProcess();
    await startAnimationWorkerProcess();

    console.log('✅ Worker processes triggered successfully');

    return NextResponse.json({
      success: true,
      message: 'Worker processes triggered successfully',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('❌ Error triggering worker processes:', error);
    return NextResponse.json(
      { error: 'Failed to trigger worker processes' },
      { status: 500 },
    );
  }
}

export async function POST(_request: NextRequest) {
  try {
    console.log('[Workers/Trigger] Manual job processing status check');

    const workerStatus = await getWorkerStatus();
    const queue = getPgBossQueue();
    const queueSize = await queue.getQueueSize();

    return NextResponse.json({
      success: true,
      queue: {
        size: queueSize,
        isHealthy: true,
      },
      workers: workerStatus,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[Workers/Trigger] POST error:', error);
    return NextResponse.json(
      {
        error: 'Failed to get queue status',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 },
    );
  }
}
