import { NextResponse } from 'next/server';
import { getQueueStats } from '../../../features/booster-queue/manager';
import { getWorkerStatus } from '../../../features/booster-queue/worker-manager';
import { getPgBossQueue } from '../../../features/booster-queue/pg-boss-queue';

export async function GET() {
  try {
    const queueStats = await getQueueStats();
    const workerStatus = await getWorkerStatus();
    const queue = getPgBossQueue();
    const queueSize = await queue.getQueueSize();

    console.log(`[TestQueue] Queue size: ${queueSize}`);
    console.log(`[TestQueue] Worker status:`, workerStatus);

    return NextResponse.json({
      queue: {
        size: queueSize,
        stats: queueStats,
        isHealthy: queueStats.isHealthy,
      },
      workers: workerStatus,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[TestQueue] Error:', error);
    return NextResponse.json(
      {
        error: 'Failed to get queue status',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 },
    );
  }
}
