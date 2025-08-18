/**
 * RabbitMQ-Native Queue System
 * Uses RabbitMQ's built-in features for automatic optimization and load balancing
 * No manual worker coordination - let RabbitMQ handle everything
 */

import { getChannel, getPooledChannel, getStreamChannel } from './amqp';

// Simple exchange and queue configuration using RabbitMQ best practices
export const EXCHANGES = {
  BOOSTER_WORK: 'booster.work',
  BOOSTER_RESULTS: 'booster.results',
  BOOSTER_DLX: 'booster.dlx',
  BOOSTER_STREAM: 'booster.stream'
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
  private isInitialized = false;

  async initialize() {
    console.log('[RabbitMQ-Native] 🚀 Initializing RabbitMQ native queue system with shared connections');
    
    // Don't create dedicated channels - use shared pool instead
    // Channels will be retrieved on-demand to prevent multiplication
    
    this.isInitialized = true;
    console.log('[RabbitMQ-Native] ✅ RabbitMQ native system initialized with shared channel pool');
  }

  private async getWorkChannel() {
    // Use pooled channel for job submissions to reduce channel count
    return await getPooledChannel();
  }

  private async getStreamChannel() {
    // Only create stream channel when metrics are enabled
    if (process.env.ENABLE_METRICS_QUEUE !== 'true') {
      return null;
    }
    return await getStreamChannel();
  }

  async submitJob(job: Omit<RabbitMQJob, 'timestamp'>): Promise<boolean> {
    if (!this.isInitialized) await this.initialize();

    const isCloudAMQP = (process.env.AMQP_URL || '').includes('cloudamqp.com');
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

      const message = Buffer.from(JSON.stringify(fullJob));
      
      // CloudAMQP message size check
      if (isCloudAMQP && message.length > 128 * 1024) {
        console.warn(`[RabbitMQ-Native] ⚠️  Message size ${message.length} bytes exceeds CloudAMQP recommended limit for job ${job.id}`);
      }

      // Publish with simpler approach - CloudAMQP may not support publisher confirms reliably
      const messageOptions: any = {
        persistent: true,
        priority: Math.min(job.priority, isCloudAMQP ? 5 : 10), // CloudAMQP supports max 5 priority levels
        messageId: `${job.id}_${job.type}_${Date.now()}`,
        correlationId: job.correlationId || `job_${job.id}`,
        timestamp: Date.now(),
        deliveryMode: 2,
        headers: {
          'x-retry-count': 0,
          'x-job-type': job.type,
          'x-submitted-at': new Date().toISOString()
        }
      };

      // Add expiration for CloudAMQP to prevent queue buildup
      if (isCloudAMQP) {
        messageOptions.expiration = '300000'; // 5 minutes for CloudAMQP
      }

      const channel = await this.getWorkChannel();
      
      // Use basic publish for CloudAMQP compatibility
      const published = channel.publish(
        EXCHANGES.BOOSTER_WORK,
        routingKey,
        message,
        messageOptions
      );

      if (published) {
        console.log(`[RabbitMQ-Native] ✅ Job ${job.id} (${job.type}) published with priority ${Math.min(job.priority, isCloudAMQP ? 5 : 10)}${isCloudAMQP ? ' (CloudAMQP optimized)' : ''}`);
        
        // Send metrics to stream for real-time monitoring (skip if CloudAMQP to reduce load)
        if (!isCloudAMQP) {
          await this.publishMetrics({
            event: 'job_submitted',
            jobId: job.id,
            jobType: job.type,
            priority: job.priority,
            timestamp: new Date().toISOString()
          });
        }
        
        // Trigger serverless job processing if in serverless environment
        const isServerless = process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.DISABLE_PERSISTENT_WORKERS;
        if (isServerless) {
          // Import dynamically to avoid issues in non-serverless environments
          import('./serverless-trigger').then(({ afterJobSubmission }) => {
            afterJobSubmission();
          }).catch(error => {
            console.warn('[RabbitMQ-Native] Failed to trigger serverless processing:', error);
          });
        }
        
        return true;
      } else {
        console.error(`[RabbitMQ-Native] ❌ Failed to publish job ${job.id}`);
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

    const isCloudAMQP = (process.env.AMQP_URL || '').includes('cloudamqp.com');
    const correlationId = `parallel_${jobId}_${Date.now()}`;

    // CloudAMQP-adjusted priority calculations
    const maxPriority = isCloudAMQP ? 5 : 10;
    const normalizedPriority = Math.min(priority, maxPriority);

    // Submit all subtasks to RabbitMQ - let it handle the distribution
    const subtasks: Array<Omit<RabbitMQJob, 'timestamp'>> = [
      {
        id: jobId,
        userId,
        baseUrl,
        type: 'subtask_name',
        priority: Math.min(normalizedPriority + (isCloudAMQP ? 1 : 2), maxPriority), // Names get higher priority
        parentJobId: jobId,
        correlationId,
        metadata: { subtask: 'name' }
      },
      {
        id: jobId,
        userId,
        baseUrl,
        type: 'subtask_card',
        priority: normalizedPriority,
        parentJobId: jobId,
        correlationId,
        metadata: { subtask: 'card' }
      },
      {
        id: jobId,
        userId,
        baseUrl,
        type: 'subtask_image',
        priority: Math.max(normalizedPriority - 1, 1), // Images get lower priority
        parentJobId: jobId,
        correlationId,
        metadata: { subtask: 'image' }
      }
    ];

    // CloudAMQP: Submit sequentially to avoid overwhelming the connection
    // Other services: Submit in parallel for speed
    let results;
    if (isCloudAMQP) {
      console.log(`[RabbitMQ-Native] 🌤️  CloudAMQP detected: submitting ${subtasks.length} subtasks sequentially`);
      results = [];
      for (const subtask of subtasks) {
        try {
          const result = await this.submitJob(subtask);
          results.push({ status: 'fulfilled', value: result });
          // Small delay between submissions for CloudAMQP
          await new Promise(resolve => setTimeout(resolve, 50));
        } catch (error) {
          results.push({ status: 'rejected', reason: error });
        }
      }
    } else {
      // Submit all subtasks in parallel - RabbitMQ will distribute them optimally
      results = await Promise.allSettled(
        subtasks.map(subtask => this.submitJob(subtask))
      );
    }

    const successCount = results.filter(r => r.status === 'fulfilled' && r.value).length;
    
    if (successCount === subtasks.length) {
      console.log(`[RabbitMQ-Native] ✅ All ${subtasks.length} subtasks submitted for job ${jobId}${isCloudAMQP ? ' (CloudAMQP sequential)' : ''}`);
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

    // Publish result with simpler approach for CloudAMQP compatibility
    try {
      const channel = await this.getWorkChannel();
      const published = channel.publish(
        EXCHANGES.BOOSTER_RESULTS,
        routingKey,
        Buffer.from(JSON.stringify(resultMessage)),
        {
          persistent: true,
          timestamp: Date.now(),
          headers: {
            'x-result-type': success ? 'success' : 'failure',
            'x-completed-at': new Date().toISOString()
          }
        }
      );

      if (published) {
        // Send completion metrics to stream
        await this.publishMetrics({
          event: success ? 'job_completed' : 'job_failed',
          jobId,
          success,
          error: error || null,
          timestamp: new Date().toISOString()
        }).catch(console.error);
        
        console.log(`[RabbitMQ-Native] ✅ Result published for job ${jobId}`);
      } else {
        console.error(`[RabbitMQ-Native] ❌ Failed to publish result for job ${jobId}`);
      }
    } catch (err) {
      console.error(`[RabbitMQ-Native] ❌ Result publish failed for job ${jobId}:`, err);
      throw err;
    }
  }

  // High-throughput metrics publishing to stream
  private async publishMetrics(metrics: Record<string, any>): Promise<void> {
    // Skip metrics publishing if not enabled
    if (process.env.ENABLE_METRICS_QUEUE !== 'true') {
      return;
    }
    
    const streamChannel = await this.getStreamChannel();
    if (!streamChannel) return;

    try {
      streamChannel.publish(
        EXCHANGES.BOOSTER_STREAM,
        'metrics.job',
        Buffer.from(JSON.stringify({
          ...metrics,
          timestamp: metrics.timestamp || new Date().toISOString(),
          source: 'rabbitmq-native-manager'
        })),
        {
          persistent: false, // Streams handle persistence differently
          timestamp: Date.now()
        }
      );
    } catch (error) {
      // Don't let metrics failures affect main job processing
      console.warn('[RabbitMQ-Native] ⚠️  Metrics publish failed:', error);
    }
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

      const channel = await this.getWorkChannel();
      const queueStats = await Promise.all(
        queueNames.map(async (name) => {
          try {
            const info = await channel.checkQueue(name);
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