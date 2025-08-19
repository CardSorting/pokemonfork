import PgBoss from 'pg-boss';

export type Job = {
  id: number;
  userId: string;
  baseUrl: string;
  priority?: number;
  type?: 'full_job' | 'subtask_name' | 'subtask_card' | 'subtask_image';
  metadata?: Record<string, any>;
  timestamp?: Date;
  retries?: number;
};

export type QueueStats = {
  isHealthy: boolean;
  messageCount?: number;
  consumerCount?: number;
  lastError?: string;
  advanced_features?: {
    quorum_queues: boolean;
    dead_letter_exchange: boolean;
    publisher_confirms: boolean;
    connection_pooling: boolean;
  };
};

class PgBossQueue {
  private boss: PgBoss | null = null;
  private isConnected = false;
  private lastError: string | null = null;
  private consumerCount = 0;
  private readonly queueName = 'booster-jobs';

  constructor() {
    this.initializeBoss();
  }

  private async initializeBoss(): Promise<void> {
    try {
      const connectionString = process.env.DATABASE_URL;
      if (!connectionString) {
        throw new Error('DATABASE_URL environment variable is required');
      }

      this.boss = new PgBoss({
        connectionString,
        schema: 'pgboss',
        retryLimit: 3,
        retryDelay: 60,
        monitorStateIntervalSeconds: 60,
      });

      this.boss.on('error', (error) => {
        console.error('[PgBossQueue] Error:', error);
        this.lastError = error.message;
      });

      await this.boss.start();
      this.isConnected = true;
      this.lastError = null;
      console.log('[PgBossQueue] Connected successfully');
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : 'Unknown error';
      console.error('[PgBossQueue] Failed to initialize:', error);
      throw error;
    }
  }

  async addJob(job: Job): Promise<boolean> {
    try {
      if (!this.boss || !this.isConnected) {
        await this.initializeBoss();
      }

      const jobData = {
        ...job,
        timestamp: new Date(),
        retries: 0,
      };

      const jobId = await this.boss!.send(this.queueName, jobData, {
        priority: job.priority ?? 5,
        retryLimit: 3,
        retryDelay: 60,
      });

      console.log(`[PgBossQueue] Job ${job.id} added with pg-boss ID: ${jobId}`);
      return true;
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : 'Unknown error';
      console.error(`[PgBossQueue] Failed to add job ${job.id}:`, error);
      return false;
    }
  }

  async getNextJob(): Promise<Job | null> {
    try {
      if (!this.boss || !this.isConnected) {
        await this.initializeBoss();
      }

      const jobs = await this.boss!.fetch(this.queueName);
      if (!jobs || jobs.length === 0) {
        return null;
      }

      return jobs[0].data as Job;
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : 'Unknown error';
      console.error('[PgBossQueue] Failed to get next job:', error);
      return null;
    }
  }

  async waitForJob(timeoutMs: number = 30000): Promise<Job | null> {
    try {
      if (!this.boss || !this.isConnected) {
        await this.initializeBoss();
      }

      // pg-boss doesn't have a built-in wait mechanism, so we'll poll
      const startTime = Date.now();
      while (Date.now() - startTime < timeoutMs) {
        const job = await this.getNextJob();
        if (job) {
          return job;
        }
        // Wait 1 second before checking again
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      return null;
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : 'Unknown error';
      console.error('[PgBossQueue] Failed to wait for job:', error);
      return null;
    }
  }

  async completeJob(jobId: string): Promise<boolean> {
    try {
      if (!this.boss || !this.isConnected) {
        await this.initializeBoss();
      }

      await this.boss!.complete(this.queueName, jobId);
      return true;
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : 'Unknown error';
      console.error(`[PgBossQueue] Failed to complete job ${jobId}:`, error);
      return false;
    }
  }

  async failJob(jobId: string, errorMessage: string): Promise<boolean> {
    try {
      if (!this.boss || !this.isConnected) {
        await this.initializeBoss();
      }

      await this.boss!.fail(this.queueName, jobId);
      return true;
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : 'Unknown error';
      console.error(`[PgBossQueue] Failed to fail job ${jobId}:`, err);
      return false;
    }
  }

  async requeueJob(job: Job): Promise<boolean> {
    // pg-boss handles retries automatically, so we don't need to manually requeue
    // This method is kept for interface compatibility
    console.warn('[PgBossQueue] requeueJob called - pg-boss handles retries automatically');
    return true;
  }

  async getStats(): Promise<QueueStats> {
    try {
      if (!this.boss || !this.isConnected) {
        return {
          isHealthy: false,
          lastError: 'Not connected',
          advanced_features: {
            quorum_queues: false,
            dead_letter_exchange: true, // pg-boss has dead letter handling
            publisher_confirms: true, // pg-boss provides delivery guarantees
            connection_pooling: true, // pg-boss uses connection pooling
          }
        };
      }

      // Get queue state from pg-boss
      const queueSize = await this.boss.getQueueSize(this.queueName);
      
      return {
        isHealthy: this.lastError === null,
        messageCount: queueSize,
        consumerCount: this.consumerCount,
        lastError: this.lastError || undefined,
        advanced_features: {
          quorum_queues: false,
          dead_letter_exchange: true,
          publisher_confirms: true,
          connection_pooling: true,
        }
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.lastError = errorMessage;
      
      return {
        isHealthy: false,
        lastError: errorMessage,
        advanced_features: {
          quorum_queues: false,
          dead_letter_exchange: true,
          publisher_confirms: true,
          connection_pooling: true,
        }
      };
    }
  }

  async purge(): Promise<number> {
    try {
      if (!this.boss || !this.isConnected) {
        await this.initializeBoss();
      }

      // pg-boss doesn't have a direct purge method, but we can clear the queue
      await this.boss!.clearStorage();
      return 0; // Can't get exact count of purged jobs
    } catch (error) {
      console.error('[PgBossQueue] Failed to purge queue:', error);
      throw error;
    }
  }

  isHealthy(): boolean {
    return this.isConnected && this.lastError === null;
  }

  registerConsumer(): void {
    this.consumerCount++;
  }

  unregisterConsumer(): void {
    this.consumerCount = Math.max(0, this.consumerCount - 1);
  }

  clearError(): void {
    this.lastError = null;
  }

  setError(error: string): void {
    this.lastError = error;
  }

  async getQueueSize(): Promise<number> {
    try {
      if (!this.boss || !this.isConnected) {
        return 0;
      }
      return await this.boss.getQueueSize(this.queueName);
    } catch (error) {
      console.error('[PgBossQueue] Failed to get queue size:', error);
      return 0;
    }
  }

  async shutdown(): Promise<void> {
    if (this.boss && this.isConnected) {
      console.log('[PgBossQueue] Shutting down');
      await this.boss.stop();
      this.isConnected = false;
    }
  }
}

// Global singleton instance
declare global {
  var __pgBossQueueInstance: PgBossQueue | null;
}

export function getPgBossQueue(): PgBossQueue {
  if (!global.__pgBossQueueInstance) {
    global.__pgBossQueueInstance = new PgBossQueue();
    console.log('[PgBossQueue] Initialized new pg-boss queue instance');
  }
  return global.__pgBossQueueInstance;
}

export async function resetPgBossQueue(): Promise<void> {
  if (global.__pgBossQueueInstance) {
    await global.__pgBossQueueInstance.shutdown();
    global.__pgBossQueueInstance = null;
  }
}