import { NextResponse } from 'next/server';
import { stackServerApp } from '../../../stack';

export async function GET() {
  try {
    // Check if user is authenticated (optional - you might want to restrict access)
    const currentUser = await stackServerApp.getUser();
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get RabbitMQ-native queue statistics
    const statsPromises = [
      // RabbitMQ health and queue stats
      import('../../../src/features/booster-queue/rabbitmq-native').then(async m => {
        const manager = await m.getRabbitMQNativeManager();
        return manager.getQueueHealth();
      }),
      // Worker pool status
      import('../../../src/features/booster-queue/worker-manager').then(m =>
        m.getWorkerStatus().catch(() => null)
      )
    ];

    const [rabbitMQHealth, workerStatus] = await Promise.allSettled(statsPromises).then(results => 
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
      // RabbitMQ native queue health
      rabbitmq: {
        healthy: (rabbitMQHealth && 'healthy' in rabbitMQHealth) ? rabbitMQHealth.healthy : false,
        queues: (rabbitMQHealth && 'queues' in rabbitMQHealth) ? rabbitMQHealth.queues : [],
        totalMessages: (rabbitMQHealth && 'queues' in rabbitMQHealth) ? rabbitMQHealth.queues?.reduce((sum, q) => sum + q.messages, 0) || 0 : 0,
        totalConsumers: (rabbitMQHealth && 'queues' in rabbitMQHealth) ? rabbitMQHealth.queues?.reduce((sum, q) => sum + q.consumers, 0) || 0 : 0
      },
      
      // Worker pool status
      workers: workerStatus || { isRunning: false, note: 'RabbitMQ handles optimization automatically' },
      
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
        parallelProcessing: process.env.ENABLE_PARALLEL_SUBTASKS !== 'false',
        rabbitmqNative: true,
        fairDispatch: true,
        priorityQueues: true
      },
      
      // Performance metrics
      performance: {
        estimated_processing_time_ms: avgProcessingTime[0]?.avgDuration || 60000,
        throughput_per_minute: hourlyStats.find(s => s.status === 'complete')?.count || 0,
        queue_efficiency: (rabbitMQHealth && 'healthy' in rabbitMQHealth && rabbitMQHealth.healthy) ? 0.95 : 0.5, // RabbitMQ is highly efficient when healthy
        optimization_note: 'RabbitMQ handles all load balancing, fair dispatch, and optimization automatically'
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