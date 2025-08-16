/**
 * RabbitMQ-Native Queue System
 * Uses RabbitMQ's built-in features for automatic optimization and load balancing
 * No manual worker coordination - let RabbitMQ handle everything
 */

import { getChannel } from './amqp';

// Simple exchange and queue configuration using RabbitMQ best practices
export const EXCHANGES = {
  BOOSTER_WORK: 'booster.work',
  BOOSTER_RESULTS: 'booster.results'
} as const;

export const ROUTING_KEYS = {
  JOB_SUBMIT: 'job.submit',
  SUBTASK_NAME: 'subtask.name',
  SUBTASK_CARD: 'subtask.card', 
  SUBTASK_IMAGE: 'subtask.image',
  JOB_COMPLETE: 'job.complete',
  JOB_FAILED: 'job.failed'
} as const;

export interface RabbitMQJob {
  id: number;
  userId: string;
  baseUrl: string;
  type: 'full_job' | 'subtask_name' | 'subtask_card' | 'subtask_image';
  priority: number; // 1-10, RabbitMQ handles priority ordering
  parentJobId?: number;
  correlationId?: string;
  metadata?: Record<string, any>;
  timestamp: string;
}

export class RabbitMQNativeManager {
  private channel: any = null;
  private isInitialized = false;

  async initialize() {
    console.log('[RabbitMQ-Native] 🚀 Initializing RabbitMQ native queue system');
    
    this.channel = await getChannel();
    
    // Declare exchanges - let RabbitMQ handle routing
    await this.channel.assertExchange(EXCHANGES.BOOSTER_WORK, 'topic', {
      durable: true,
      autoDelete: false
    });
    
    await this.channel.assertExchange(EXCHANGES.BOOSTER_RESULTS, 'topic', {
      durable: true,
      autoDelete: false
    });

    // Declare work queues with RabbitMQ optimizations
    const workQueues = [
      { name: 'booster.jobs', routingKey: ROUTING_KEYS.JOB_SUBMIT, priority: 5 },
      { name: 'booster.subtask.names', routingKey: ROUTING_KEYS.SUBTASK_NAME, priority: 8 },
      { name: 'booster.subtask.cards', routingKey: ROUTING_KEYS.SUBTASK_CARD, priority: 7 },
      { name: 'booster.subtask.images', routingKey: ROUTING_KEYS.SUBTASK_IMAGE, priority: 6 }
    ];

    for (const queue of workQueues) {
      // Let RabbitMQ handle all queue optimization
      await this.channel.assertQueue(queue.name, {
        durable: true,
        arguments: {
          'x-max-priority': 10, // Enable priority
          'x-message-ttl': 600000, // 10 minute TTL
          // RabbitMQ will handle fair dispatch automatically with proper prefetch
        }
      });

      // Bind queue to work exchange
      await this.channel.bindQueue(queue.name, EXCHANGES.BOOSTER_WORK, queue.routingKey);
    }

    // Result queue for job completion notifications
    await this.channel.assertQueue('booster.results', {
      durable: true,
      arguments: {
        'x-message-ttl': 3600000, // 1 hour TTL for results
      }
    });

    await this.channel.bindQueue('booster.results', EXCHANGES.BOOSTER_RESULTS, 'job.*');

    this.isInitialized = true;
    console.log('[RabbitMQ-Native] ✅ RabbitMQ native system initialized');
  }

  async submitJob(job: Omit<RabbitMQJob, 'timestamp'>): Promise<boolean> {
    if (!this.isInitialized) await this.initialize();

    const fullJob: RabbitMQJob = {
      ...job,
      timestamp: new Date().toISOString()
    };

    try {
      // Determine routing key based on job type
      let routingKey: string;
      switch (job.type) {
        case 'subtask_name':
          routingKey = ROUTING_KEYS.SUBTASK_NAME;
          break;
        case 'subtask_card':
          routingKey = ROUTING_KEYS.SUBTASK_CARD;
          break;
        case 'subtask_image':
          routingKey = ROUTING_KEYS.SUBTASK_IMAGE;
          break;
        default:
          routingKey = ROUTING_KEYS.JOB_SUBMIT;
      }

      // Publish to exchange - RabbitMQ routes to appropriate queue automatically
      const published = this.channel.publish(
        EXCHANGES.BOOSTER_WORK,
        routingKey,
        Buffer.from(JSON.stringify(fullJob)),
        {
          persistent: true, // Survive broker restart
          priority: job.priority, // RabbitMQ handles priority ordering
          messageId: `${job.id}_${job.type}_${Date.now()}`,
          correlationId: job.correlationId || `job_${job.id}`,
          timestamp: Date.now(),
          deliveryMode: 2 // Persistent
        }
      );

      if (published) {
        console.log(`[RabbitMQ-Native] ✅ Job ${job.id} (${job.type}) submitted with priority ${job.priority}`);
        return true;
      } else {
        console.warn(`[RabbitMQ-Native] ⚠️  Job ${job.id} publish returned false (flow control)`);
        return false;
      }
    } catch (error) {
      console.error(`[RabbitMQ-Native] ❌ Failed to submit job ${job.id}:`, error);
      return false;
    }
  }

  async submitParallelJob(
    jobId: number, 
    userId: string, 
    baseUrl: string, 
    priority: number = 5
  ): Promise<boolean> {
    if (!this.isInitialized) await this.initialize();

    const correlationId = `parallel_${jobId}_${Date.now()}`;

    // Submit all subtasks to RabbitMQ - let it handle the distribution
    const subtasks: Array<Omit<RabbitMQJob, 'timestamp'>> = [
      {
        id: jobId,
        userId,
        baseUrl,
        type: 'subtask_name',
        priority: Math.min(priority + 2, 10), // Names get higher priority
        parentJobId: jobId,
        correlationId,
        metadata: { subtask: 'name' }
      },
      {
        id: jobId,
        userId,
        baseUrl,
        type: 'subtask_card',
        priority: priority,
        parentJobId: jobId,
        correlationId,
        metadata: { subtask: 'card' }
      },
      {
        id: jobId,
        userId,
        baseUrl,
        type: 'subtask_image',
        priority: Math.max(priority - 1, 1), // Images get lower priority
        parentJobId: jobId,
        correlationId,
        metadata: { subtask: 'image' }
      }
    ];

    // Submit all subtasks - RabbitMQ will distribute them optimally
    const results = await Promise.allSettled(
      subtasks.map(subtask => this.submitJob(subtask))
    );

    const successCount = results.filter(r => r.status === 'fulfilled' && r.value).length;
    
    if (successCount === subtasks.length) {
      console.log(`[RabbitMQ-Native] ✅ All ${subtasks.length} subtasks submitted for job ${jobId}`);
      return true;
    } else {
      console.warn(`[RabbitMQ-Native] ⚠️  Only ${successCount}/${subtasks.length} subtasks submitted for job ${jobId}`);
      return false;
    }
  }

  async publishResult(
    jobId: number, 
    success: boolean, 
    result?: any, 
    error?: string
  ): Promise<void> {
    if (!this.isInitialized) await this.initialize();

    const routingKey = success ? ROUTING_KEYS.JOB_COMPLETE : ROUTING_KEYS.JOB_FAILED;
    const resultMessage = {
      jobId,
      success,
      result,
      error,
      timestamp: new Date().toISOString()
    };

    this.channel.publish(
      EXCHANGES.BOOSTER_RESULTS,
      routingKey,
      Buffer.from(JSON.stringify(resultMessage)),
      {
        persistent: true,
        timestamp: Date.now()
      }
    );
  }

  // Simple health check that uses RabbitMQ's built-in queue inspection
  async getQueueHealth(): Promise<{
    healthy: boolean;
    queues: Array<{ name: string; messages: number; consumers: number }>;
  }> {
    if (!this.isInitialized) await this.initialize();

    try {
      const queueNames = [
        'booster.jobs',
        'booster.subtask.names', 
        'booster.subtask.cards',
        'booster.subtask.images'
      ];

      const queueStats = await Promise.all(
        queueNames.map(async (name) => {
          try {
            const info = await this.channel.checkQueue(name);
            return {
              name,
              messages: info.messageCount,
              consumers: info.consumerCount
            };
          } catch {
            return { name, messages: -1, consumers: 0 };
          }
        })
      );

      const healthy = queueStats.every(q => q.messages >= 0);

      return { healthy, queues: queueStats };
    } catch (error) {
      console.error('[RabbitMQ-Native] Health check failed:', error);
      return { healthy: false, queues: [] };
    }
  }
}

// Singleton instance
let nativeManagerInstance: RabbitMQNativeManager | null = null;

export async function getRabbitMQNativeManager(): Promise<RabbitMQNativeManager> {
  if (!nativeManagerInstance) {
    nativeManagerInstance = new RabbitMQNativeManager();
    await nativeManagerInstance.initialize();
  }
  return nativeManagerInstance;
}

// Convenience functions
export async function submitRabbitMQJob(
  jobId: number,
  userId: string, 
  baseUrl: string,
  useParallel: boolean = true,
  priority: number = 5
): Promise<boolean> {
  const manager = await getRabbitMQNativeManager();
  
  if (useParallel) {
    return manager.submitParallelJob(jobId, userId, baseUrl, priority);
  } else {
    return manager.submitJob({
      id: jobId,
      userId,
      baseUrl,
      type: 'full_job',
      priority
    });
  }
}

export async function publishJobResult(
  jobId: number,
  success: boolean,
  result?: any,
  error?: string
): Promise<void> {
  const manager = await getRabbitMQNativeManager();
  return manager.publishResult(jobId, success, result, error);
}