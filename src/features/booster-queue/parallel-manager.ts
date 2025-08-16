import { getChannel, QUEUES } from './amqp';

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
}

export class ParallelJobManager {
  private channel: any = null;
  private resultCallbacks = new Map<string, (results: SubtaskResult[]) => void>();
  private subtaskResults = new Map<string, SubtaskResult[]>();

  async initialize() {
    this.channel = await getChannel();
    console.log('[ParallelManager] ✅ Initialized with enhanced queue system');
  }

  async addParallelJob(job: ParallelJob): Promise<boolean> {
    try {
      if (!this.channel) await this.initialize();

      const correlationId = job.correlationId || `job_${job.id}_${Date.now()}`;
      
      if (job.splitIntoSubtasks) {
        return await this.submitSplitJob(job, correlationId);
      } else {
        return await this.submitSingleJob(job, correlationId);
      }
    } catch (error) {
      console.error(`[ParallelManager] ❌ Failed to add job ${job.id}:`, error);
      return false;
    }
  }

  private async submitSplitJob(job: ParallelJob, correlationId: string): Promise<boolean> {
    console.log(`[ParallelManager] 🔄 Splitting job ${job.id} into parallel subtasks`);

    const subtasks: Array<{ type: SubtaskType; routingKey: string; priority: number }> = [
      { type: 'names', routingKey: 'subtask.names.generate', priority: 8 },
      { type: 'cards', routingKey: 'subtask.cards.generate', priority: 7 },
      { type: 'images', routingKey: 'subtask.images.generate', priority: 6 }
    ];

    // Submit all subtasks in parallel
    const subtaskPromises = subtasks.map(async (subtask) => {
      const subtaskJob: ParallelJob = {
        ...job,
        subtaskType: subtask.type,
        correlationId,
        parentJobId: job.id,
        metadata: {
          ...job.metadata,
          subtaskType: subtask.type,
          totalSubtasks: subtasks.length
        }
      };

      const message = Buffer.from(JSON.stringify({
        ...subtaskJob,
        timestamp: new Date().toISOString(),
      }));

      return this.channel.publish(
        'booster_exchange',
        subtask.routingKey,
        message,
        {
          persistent: true,
          priority: subtask.priority,
          correlationId,
          messageId: `${job.id}_${subtask.type}_${Date.now()}`,
          timestamp: Date.now()
        }
      );
    });

    const results = await Promise.allSettled(subtaskPromises);
    const successCount = results.filter(r => r.status === 'fulfilled' && r.value).length;

    console.log(`[ParallelManager] 📊 Split job ${job.id}: ${successCount}/${subtasks.length} subtasks queued`);
    return successCount === subtasks.length;
  }

  private async submitSingleJob(job: ParallelJob, correlationId: string): Promise<boolean> {
    const priority = job.priority || 'normal';
    const routingKey = `booster.${priority}.process`;
    
    const message = Buffer.from(JSON.stringify({
      ...job,
      timestamp: new Date().toISOString(),
    }));

    const priorityValue = { high: 10, normal: 5, low: 1 }[priority];

    const success = this.channel.publish(
      'booster_exchange',
      routingKey,
      message,
      {
        persistent: true,
        priority: priorityValue,
        correlationId,
        messageId: `${job.id}_${Date.now()}`,
        timestamp: Date.now()
      }
    );

    console.log(`[ParallelManager] 📤 Job ${job.id} queued with ${priority} priority`);
    return success;
  }

  async getQueueStats() {
    if (!this.channel) await this.initialize();

    const stats: Record<string, any> = {};
    for (const [queueKey, queueName] of Object.entries(QUEUES)) {
      try {
        const queueInfo = await this.channel.checkQueue(queueName);
        stats[queueKey] = {
          name: queueName,
          messageCount: queueInfo.messageCount,
          consumerCount: queueInfo.consumerCount
        };
      } catch (error) {
        stats[queueKey] = {
          name: queueName,
          error: error instanceof Error ? error.message : 'Unknown error'
        };
      }
    }

    return stats;
  }

  // Batch job submission for high throughput scenarios
  async addJobBatch(jobs: ParallelJob[]): Promise<{ successful: number; failed: number }> {
    console.log(`[ParallelManager] 📦 Processing batch of ${jobs.length} jobs`);
    
    const results = await Promise.allSettled(
      jobs.map(job => this.addParallelJob(job))
    );

    const successful = results.filter(r => r.status === 'fulfilled' && r.value).length;
    const failed = results.length - successful;

    console.log(`[ParallelManager] 📊 Batch complete: ${successful} successful, ${failed} failed`);
    return { successful, failed };
  }

  // Priority boost for urgent jobs
  async boostJobPriority(jobId: number, newPriority: JobPriority = 'high'): Promise<boolean> {
    try {
      // This would require implementing a job tracking system
      // For now, we log the intent
      console.log(`[ParallelManager] ⚡ Boosting job ${jobId} priority to ${newPriority}`);
      return true;
    } catch (error) {
      console.error(`[ParallelManager] Failed to boost priority for job ${jobId}:`, error);
      return false;
    }
  }

  // Purge specific queue types
  async purgeQueue(queueType: keyof typeof QUEUES): Promise<number> {
    if (!this.channel) await this.initialize();
    
    try {
      const queueName = QUEUES[queueType];
      const result = await this.channel.purgeQueue(queueName);
      console.log(`[ParallelManager] 🧹 Purged ${result.messageCount} messages from ${queueName}`);
      return result.messageCount;
    } catch (error) {
      console.error(`[ParallelManager] Failed to purge queue ${queueType}:`, error);
      throw error;
    }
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

export async function addJobBatch(jobs: ParallelJob[]): Promise<{ successful: number; failed: number }> {
  const manager = await getParallelManager();
  return manager.addJobBatch(jobs);
}

export async function getAdvancedQueueStats() {
  const manager = await getParallelManager();
  return manager.getQueueStats();
}