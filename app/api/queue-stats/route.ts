import { NextResponse } from 'next/server';
import { auth } from '../../../auth';

export async function GET() {
  try {
    // Check if user is authenticated (optional - you might want to restrict access)
    const session = await auth();
    const currentUser = session?.user;
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get memory queue statistics
    const statsPromises = [
      // Memory queue health and stats
      import('../../../src/features/booster-queue/manager').then(async m => {
        return await m.getQueueStats();
      }),
      // Worker pool status
      import('../../../src/features/booster-queue/worker-manager').then(m =>
        m.getWorkerStatus().catch(() => null)
      )
    ];

    const [queueStats, workerStatus] = await Promise.allSettled(statsPromises).then(results => 
      results.map(r => r.status === 'fulfilled' ? r.value : null)
    );

    // Get recent job statistics from database
    const { db } = await import('../../../src/db');
    const { boosterJobs } = await import('../../../src/db/schema/booster-jobs');
    const { sql, gte, lte } = await import('drizzle-orm');

    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Query job statistics
    const [hourlyStats, dailyStats] = await Promise.all([
      db
        .select({
          status: boosterJobs.status,
          count: sql<number>`count(*)::int`
        })
        .from(boosterJobs)
        .where(gte(boosterJobs.createdAt, oneHourAgo))
        .groupBy(boosterJobs.status),
      
      db
        .select({
          status: boosterJobs.status,
          count: sql<number>`count(*)::int`
        })
        .from(boosterJobs)
        .where(gte(boosterJobs.createdAt, oneDayAgo))
        .groupBy(boosterJobs.status)
    ]);

    // Calculate average processing time for completed jobs
    const avgProcessingTime = await db
      .select({
        avgDuration: sql<number>`AVG(EXTRACT(EPOCH FROM (updated_at - created_at)) * 1000)::int`
      })
      .from(boosterJobs)
      .where(
        sql`status = 'complete' AND updated_at >= ${oneHourAgo}`
      );

    return NextResponse.json({
      // Memory queue health
      queue: {
        healthy: (queueStats && 'isHealthy' in queueStats) ? queueStats.isHealthy : false,
        messageCount: (queueStats && 'messageCount' in queueStats) ? queueStats.messageCount : 0,
        consumerCount: (queueStats && 'consumerCount' in queueStats) ? queueStats.consumerCount : 0,
        lastError: (queueStats && 'lastError' in queueStats) ? queueStats.lastError : null
      },
      
      // Worker pool status
      workers: workerStatus || { isRunning: false, note: 'Memory queue processing' },
      
      // Job statistics from database
      jobs: {
        lastHour: hourlyStats.reduce((acc, stat) => {
          acc[stat.status] = stat.count;
          return acc;
        }, {} as Record<string, number>),
        last24Hours: dailyStats.reduce((acc, stat) => {
          acc[stat.status] = stat.count;
          return acc;
        }, {} as Record<string, number>),
        avgProcessingTimeMs: avgProcessingTime[0]?.avgDuration || 0
      },
      
      // System capabilities (simplified)
      capabilities: {
        memoryQueue: true,
        priorityQueues: true,
        simpleProcessing: true
      },
      
      // Performance metrics
      performance: {
        estimated_processing_time_ms: avgProcessingTime[0]?.avgDuration || 60000,
        throughput_per_minute: hourlyStats.find(s => s.status === 'complete')?.count || 0,
        queue_efficiency: (queueStats && 'isHealthy' in queueStats && queueStats.isHealthy) ? 0.90 : 0.5,
        optimization_note: 'Simple in-memory queue with priority support'
      },
      
      timestamp: now.toISOString()
    });

  } catch (error) {
    console.error('Failed to get queue stats:', error);
    return NextResponse.json({ 
      error: 'Failed to get queue statistics',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}