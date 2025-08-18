/**
 * Serverless Job Trigger API
 * Triggers processing of all queues for Vercel serverless deployment
 */

import { NextRequest, NextResponse } from 'next/server';
import { QUEUES } from '@features/booster-queue/amqp';

export const runtime = 'nodejs';
export const maxDuration = 30;

interface QueueProcessingResult {
  queue: string;
  processed: number;
  errors: number;
  status: 'success' | 'error';
  message?: string;
}

async function triggerQueueProcessing(queue: string, maxJobs: number = 3): Promise<QueueProcessingResult> {
  try {
    // Call our job processing endpoint
    const response = await fetch(`${process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000'}/api/workers/process-jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ queue, maxJobs }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    
    return {
      queue,
      processed: result.processed || 0,
      errors: result.errors || 0,
      status: 'success',
    };

  } catch (error) {
    console.error(`[Job Trigger] Failed to process queue ${queue}:`, error);
    
    return {
      queue,
      processed: 0,
      errors: 1,
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export async function POST(request: NextRequest) {
  try {
    const { queues = 'all', maxJobsPerQueue = 3 } = await request.json();
    
    // Determine which queues to process
    const queuesToProcess = queues === 'all' 
      ? [QUEUES.BOOSTER_JOBS, QUEUES.SUBTASK_NAMES, QUEUES.SUBTASK_CARDS, QUEUES.SUBTASK_IMAGES]
      : Array.isArray(queues) ? queues : [queues];

    console.log(`[Job Trigger] Processing queues: ${queuesToProcess.join(', ')}`);
    
    // Process all queues in parallel for speed
    const processingPromises = queuesToProcess.map(queue => 
      triggerQueueProcessing(queue, maxJobsPerQueue)
    );
    
    const results = await Promise.all(processingPromises);
    
    // Calculate totals
    const totalProcessed = results.reduce((sum, r) => sum + r.processed, 0);
    const totalErrors = results.reduce((sum, r) => sum + r.errors, 0);
    const hasErrors = results.some(r => r.status === 'error');
    
    return NextResponse.json({
      success: !hasErrors,
      summary: {
        totalProcessed,
        totalErrors,
        queuesProcessed: results.length
      },
      results,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('[Job Trigger] Failed:', error);
    
    return NextResponse.json(
      { 
        error: 'Job trigger failed', 
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    // Quick health check of all queues
    const { getChannel } = await import('@features/booster-queue/amqp');
    const channel = await getChannel();
    
    if (!channel) {
      throw new Error('Failed to connect to RabbitMQ');
    }

    const queueStatuses = await Promise.all(
      Object.values(QUEUES).map(async (queueName) => {
        try {
          const queueInfo = await channel.checkQueue(queueName);
          return {
            queue: queueName,
            messages: queueInfo.messageCount,
            consumers: queueInfo.consumerCount,
            status: 'healthy'
          };
        } catch (error) {
          return {
            queue: queueName,
            messages: -1,
            consumers: -1,
            status: 'error',
            error: error instanceof Error ? error.message : 'Unknown error'
          };
        }
      })
    );

    const totalMessages = queueStatuses.reduce((sum, q) => sum + Math.max(0, q.messages), 0);
    
    return NextResponse.json({
      status: 'ready',
      message: 'Serverless job trigger is ready',
      queues: queueStatuses,
      totalPendingJobs: totalMessages,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    return NextResponse.json(
      { 
        status: 'error',
        message: error instanceof Error ? error.message : 'Health check failed',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
}