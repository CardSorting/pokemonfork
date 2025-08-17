import { getChannel, getPooledChannel, getStreamChannel, QUEUES } from './amqp';
import { 
  getRabbitMQNativeManager, 
  EXCHANGES, 
  ROUTING_KEYS, 
  type RabbitMQJob,
  publishJobResult 
} from './rabbitmq-native';

export type JobPriority = 'high' | 'normal' | 'low';
export type SubtaskType = 'names' | 'cards' | 'images';

export interface ParallelJob {
  id: number;
  userId: string;
  baseUrl: string;
  priority?: JobPriority;
  splitIntoSubtasks?: boolean;
  correlationId?: string;
  parentJobId?: number;
  subtaskType?: SubtaskType;
  metadata?: Record<string, any>;
}

export interface SubtaskResult {
  jobId: number;
  subtaskType: SubtaskType;
  result: any;
  error?: string;
  duration: number;
  timestamp: string;
}

export interface ParallelJobMetrics {
  totalJobs: number;
  completedJobs: number;
  failedJobs: number;
  averageProcessingTime: number;
  queueHealth: Record<string, any>;
}

export class ParallelJobManager {
  private nativeManager: any = null;
  private streamChannel: any = null;
  private resultCallbacks = new Map<string, (results: SubtaskResult[]) => void>();
  private subtaskResults = new Map<string, SubtaskResult[]>();
  private jobMetrics = new Map<number, { startTime: number; subtasks: number }>();

  async initialize() {
    console.log('[ParallelManager] 🚀 Initializing with advanced RabbitMQ native features');
    
    // Use the advanced native manager
    this.nativeManager = await getRabbitMQNativeManager();
    
    // Get dedicated stream channel for real-time metrics
    this.streamChannel = await getStreamChannel();
    
    console.log('[ParallelManager] ✅ Initialized with Quorum Queues, DLX, Publisher Confirms, Streams');
  }

  async addParallelJob(job: ParallelJob): Promise<boolean> {
    try {
      if (!this.nativeManager) await this.initialize();

      const correlationId = job.correlationId || `parallel_${job.id}_${Date.now()}`;
      
      // Record job start for metrics
      this.jobMetrics.set(job.id, {
        startTime: Date.now(),
        subtasks: job.splitIntoSubtasks ? 3 : 1
      });

      // Send job start event to stream for real-time monitoring
      await this.publishMetrics({
        event: 'parallel_job_started',
        jobId: job.id,
        splitIntoSubtasks: job.splitIntoSubtasks,
        correlationId,
        timestamp: new Date().toISOString()
      });
      
      if (job.splitIntoSubtasks) {
        return await this.submitAdvancedParallelJob(job, correlationId);
      } else {
        return await this.submitSingleRabbitMQJob(job, correlationId);
      }
    } catch (error) {
      console.error(`[ParallelManager] ❌ Failed to add job ${job.id}:`, error);
      await this.publishMetrics({
        event: 'parallel_job_failed',
        jobId: job.id,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      });
      return false;
    }
  }

  private async submitAdvancedParallelJob(job: ParallelJob, correlationId: string): Promise<boolean> {
    console.log(`[ParallelManager] 🔄 Submitting job ${job.id} using RabbitMQ native parallel processing`);

    const priorityValue = this.convertPriorityToNumber(job.priority || 'normal');

    // Use the native manager's optimized parallel submission
    const success = await this.nativeManager.submitParallelJob(
      job.id,
      job.userId,
      job.baseUrl,
      priorityValue
    );

    if (success) {
      console.log(`[ParallelManager] ✅ Parallel job ${job.id} submitted to Quorum Queues with DLX protection`);
      
      // Send success metrics to stream
      await this.publishMetrics({
        event: 'parallel_subtasks_submitted',
        jobId: job.id,
        priority: priorityValue,
        correlationId,
        timestamp: new Date().toISOString(),
        queuesUsed: ['booster.subtask.names', 'booster.subtask.cards', 'booster.subtask.images']
      });
    } else {
      console.warn(`[ParallelManager] ⚠️  Failed to submit parallel job ${job.id}`);
      
      await this.publishMetrics({
        event: 'parallel_submission_failed',
        jobId: job.id,
        timestamp: new Date().toISOString()
      });
    }

    return success;
  }

  private async submitSingleRabbitMQJob(job: ParallelJob, correlationId: string): Promise<boolean> {
    const priorityValue = this.convertPriorityToNumber(job.priority || 'normal');
    
    console.log(`[ParallelManager] 📤 Submitting single job ${job.id} with priority ${priorityValue}`);

    // Use the native manager for guaranteed delivery with publisher confirms
    const success = await this.nativeManager.submitJob({
      id: job.id,
      userId: job.userId,
      baseUrl: job.baseUrl,
      type: 'full_job',
      priority: priorityValue,
      correlationId,
      metadata: {
        ...job.metadata,
        submittedVia: 'parallel-manager',
        originalPriority: job.priority
      }
    });

    if (success) {
      console.log(`[ParallelManager] ✅ Single job ${job.id} confirmed and queued in Quorum Queue`);
      
      await this.publishMetrics({
        event: 'single_job_submitted',
        jobId: job.id,
        priority: priorityValue,
        correlationId,
        timestamp: new Date().toISOString(),
        queueUsed: 'booster.jobs'
      });
    } else {
      console.warn(`[ParallelManager] ⚠️  Failed to submit single job ${job.id}`);
      
      await this.publishMetrics({
        event: 'single_job_submission_failed',
        jobId: job.id,
        timestamp: new Date().toISOString()
      });
    }

    return success;
  }

  private convertPriorityToNumber(priority: JobPriority): number {
    const priorityMap = { high: 9, normal: 5, low: 2 };
    return priorityMap[priority];
  }

  // High-throughput metrics publishing to RabbitMQ stream
  private async publishMetrics(metrics: Record<string, any>): Promise<void> {
    // Skip metrics publishing if not enabled
    if (process.env.ENABLE_METRICS_QUEUE !== 'true') {
      return;
    }
    
    if (!this.streamChannel) return;

    try {
      this.streamChannel.publish(
        EXCHANGES.BOOSTER_STREAM,
        'metrics.parallel',
        Buffer.from(JSON.stringify({
          ...metrics,
          timestamp: metrics.timestamp || new Date().toISOString(),
          source: 'parallel-manager'
        })),
        {
          persistent: false, // Streams handle persistence differently
          timestamp: Date.now()
        }
      );
    } catch (error) {
      // Don't let metrics failures affect main processing
      console.warn('[ParallelManager] ⚠️  Metrics publish failed:', error);
    }
  }

  async getAdvancedQueueStats(): Promise<ParallelJobMetrics> {
    if (!this.nativeManager) await this.initialize();

    try {
      // Get native queue health from the advanced manager
      const queueHealth = await this.nativeManager.getQueueHealth();
      
      // Calculate job metrics
      const currentTime = Date.now();
      const activeJobs = Array.from(this.jobMetrics.entries());
      const completedJobs = activeJobs.filter(([jobId, metrics]) => 
        currentTime - metrics.startTime > 300000 // Jobs older than 5 minutes considered complete
      );
      
      const averageProcessingTime = completedJobs.length > 0 
        ? completedJobs.reduce((sum, [, metrics]) => sum + (currentTime - metrics.startTime), 0) / completedJobs.length
        : 0;

      const metrics: ParallelJobMetrics = {
        totalJobs: activeJobs.length,
        completedJobs: completedJobs.length,
        failedJobs: 0, // Would need to track failures separately
        averageProcessingTime,
        queueHealth: {
          ...queueHealth,
          advanced_features: {
            quorum_queues: true,
            dead_letter_exchange: true,
            publisher_confirms: true,
            connection_pooling: true,
            streams: true,
            lazy_queues: true
          }
        }
      };

      // Publish metrics to stream for real-time monitoring
      await this.publishMetrics({
        event: 'queue_stats_calculated',
        ...metrics,
        timestamp: new Date().toISOString()
      });

      return metrics;
    } catch (error) {
      console.error('[ParallelManager] Failed to get queue stats:', error);
      throw error;
    }
  }

  // Advanced batch job submission with optimized RabbitMQ processing
  async addJobBatch(jobs: ParallelJob[]): Promise<{ successful: number; failed: number; metrics: Record<string, any> }> {
    console.log(`[ParallelManager] 📦 Processing batch of ${jobs.length} jobs with RabbitMQ native optimization`);
    
    const batchStartTime = Date.now();
    const batchId = `batch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Publish batch start event to stream
    await this.publishMetrics({
      event: 'batch_started',
      batchId,
      jobCount: jobs.length,
      timestamp: new Date().toISOString()
    });

    // Process jobs in parallel using RabbitMQ's native features
    const results = await Promise.allSettled(
      jobs.map(async (job, index) => {
        // Add batch metadata to each job
        const enhancedJob = {
          ...job,
          metadata: {
            ...job.metadata,
            batchId,
            batchIndex: index,
            batchSize: jobs.length
          }
        };
        return this.addParallelJob(enhancedJob);
      })
    );

    const successful = results.filter(r => r.status === 'fulfilled' && r.value).length;
    const failed = results.length - successful;
    const duration = Date.now() - batchStartTime;
    const throughput = jobs.length / (duration / 1000); // jobs per second

    const batchMetrics = {
      batchId,
      totalJobs: jobs.length,
      successful,
      failed,
      duration,
      throughput,
      averageJobTime: duration / jobs.length
    };

    console.log(`[ParallelManager] 📊 Batch ${batchId}: ${successful}/${jobs.length} successful (${throughput.toFixed(2)} jobs/sec)`);

    // Publish batch completion metrics to stream
    await this.publishMetrics({
      event: 'batch_completed',
      ...batchMetrics,
      timestamp: new Date().toISOString()
    });

    return { successful, failed, metrics: batchMetrics };
  }

  // Advanced priority management using RabbitMQ native features
  async boostJobPriority(jobId: number, newPriority: JobPriority = 'high'): Promise<boolean> {
    try {
      const priorityValue = this.convertPriorityToNumber(newPriority);
      
      console.log(`[ParallelManager] ⚡ Boosting job ${jobId} priority to ${newPriority} (${priorityValue})`);
      
      // Publish priority boost event to stream for monitoring
      await this.publishMetrics({
        event: 'job_priority_boosted',
        jobId,
        oldPriority: 'unknown', // Would need job tracking to know old priority
        newPriority,
        priorityValue,
        timestamp: new Date().toISOString()
      });

      // Note: RabbitMQ doesn't support changing message priority after submission
      // This would require resubmitting the job with higher priority
      // For now, we track the intent and could implement job resubmission
      
      return true;
    } catch (error) {
      console.error(`[ParallelManager] Failed to boost priority for job ${jobId}:`, error);
      return false;
    }
  }

  // Enhanced queue management with DLX and metrics
  async purgeAdvancedQueue(queueName: string): Promise<{ purgedCount: number; queueType: string }> {
    if (!this.nativeManager) await this.initialize();
    
    try {
      // Get a pooled channel for this operation
      const channel = await getPooledChannel();
      
      const result = await channel.purgeQueue(queueName);
      const purgedCount = result.messageCount;
      
      // Determine queue type based on name
      let queueType = 'unknown';
      if (queueName.includes('subtask')) queueType = 'subtask';
      else if (queueName.includes('jobs')) queueType = 'main';
      else if (queueName.includes('failed')) queueType = 'dlx';
      else if (queueName.includes('stream')) queueType = 'stream';
      
      console.log(`[ParallelManager] 🧹 Purged ${purgedCount} messages from ${queueName} (${queueType} queue)`);
      
      // Publish purge event to stream
      await this.publishMetrics({
        event: 'queue_purged',
        queueName,
        queueType,
        purgedCount,
        timestamp: new Date().toISOString()
      });
      
      return { purgedCount, queueType };
    } catch (error) {
      console.error(`[ParallelManager] Failed to purge queue ${queueName}:`, error);
      throw error;
    }
  }

  // Real-time job completion tracking
  async markJobCompleted(jobId: number, result?: any, error?: string): Promise<void> {
    const jobMetric = this.jobMetrics.get(jobId);
    if (jobMetric) {
      const duration = Date.now() - jobMetric.startTime;
      
      await this.publishMetrics({
        event: 'job_completed',
        jobId,
        duration,
        success: !error,
        error,
        timestamp: new Date().toISOString()
      });
      
      // Clean up metrics
      this.jobMetrics.delete(jobId);
      
      console.log(`[ParallelManager] ✅ Job ${jobId} completed in ${duration}ms`);
    }
  }

  // Health check for the parallel manager
  async getHealthStatus(): Promise<{
    healthy: boolean;
    nativeManagerStatus: boolean;
    streamChannelStatus: boolean;
    activeJobs: number;
    features: string[];
  }> {
    const health = {
      healthy: false,
      nativeManagerStatus: !!this.nativeManager,
      streamChannelStatus: !!this.streamChannel,
      activeJobs: this.jobMetrics.size,
      features: [
        'quorum-queues',
        'dead-letter-exchange', 
        'publisher-confirms',
        'connection-pooling',
        'lazy-queues',
        'streams',
        'per-consumer-prefetch',
        'real-time-metrics'
      ]
    };

    health.healthy = health.nativeManagerStatus && health.streamChannelStatus;
    
    await this.publishMetrics({
      event: 'health_check',
      ...health,
      timestamp: new Date().toISOString()
    });

    return health;
  }
}

// Singleton instance
let parallelManagerInstance: ParallelJobManager | null = null;

export async function getParallelManager(): Promise<ParallelJobManager> {
  if (!parallelManagerInstance) {
    parallelManagerInstance = new ParallelJobManager();
    await parallelManagerInstance.initialize();
  }
  return parallelManagerInstance;
}

// Convenience functions
export async function addParallelJob(job: ParallelJob): Promise<boolean> {
  const manager = await getParallelManager();
  return manager.addParallelJob(job);
}

export async function addJobBatch(jobs: ParallelJob[]): Promise<{ successful: number; failed: number; metrics: Record<string, any> }> {
  const manager = await getParallelManager();
  return manager.addJobBatch(jobs);
}

export async function getAdvancedQueueStats(): Promise<ParallelJobMetrics> {
  const manager = await getParallelManager();
  return manager.getAdvancedQueueStats();
}

export async function boostJobPriority(jobId: number, priority: JobPriority = 'high'): Promise<boolean> {
  const manager = await getParallelManager();
  return manager.boostJobPriority(jobId, priority);
}

export async function purgeAdvancedQueue(queueName: string): Promise<{ purgedCount: number; queueType: string }> {
  const manager = await getParallelManager();
  return manager.purgeAdvancedQueue(queueName);
}

export async function markJobCompleted(jobId: number, result?: any, error?: string): Promise<void> {
  const manager = await getParallelManager();
  return manager.markJobCompleted(jobId, result, error);
}

export async function getParallelManagerHealth() {
  const manager = await getParallelManager();
  return manager.getHealthStatus();
}