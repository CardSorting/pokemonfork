import PgBoss from 'pg-boss';
import { getSharedBossInstance } from '../booster-queue/pg-boss-worker';

export type AnimationJob = {
  id: number;
  userId: string;
  cardId: number;
  imageUrl: string;
  cardData: {
    name: string;
    type: string;
    supertype: string;
    subtype?: string;
    dexEntry?: string;
  };
  priority?: number;
  timestamp?: Date;
  retries?: number;
};

export type AnimationQueueStats = {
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

class AnimationPgBossQueue {
  private boss: PgBoss | null = null;
  private isConnected = false;
  private lastError: string | null = null;
  private consumerCount = 0;
  private readonly queueName = 'animation-jobs';

  constructor() {
    // Don't initialize in constructor, do it lazily
  }

  private async ensureConnected(): Promise<void> {
    if (this.boss && this.isConnected) {
      return;
    }

    try {
      this.boss = await getSharedBossInstance();
      this.isConnected = true;
      this.lastError = null;
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : 'Unknown error';
      console.error(
        '[AnimationPgBossQueue] Failed to get shared instance:',
        error,
      );
      throw error;
    }
  }

  async addJob(job: AnimationJob): Promise<boolean> {
    try {
      await this.ensureConnected();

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

      console.log(
        `[AnimationPgBossQueue] Animation job ${job.id} added with pg-boss ID: ${jobId}`,
      );
      return true;
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : 'Unknown error';
      console.error(
        `[AnimationPgBossQueue] Failed to add animation job ${job.id}:`,
        error,
      );
      return false;
    }
  }

  async getNextJob(): Promise<AnimationJob | null> {
    try {
      await this.ensureConnected();

      const jobs = await this.boss!.fetch(this.queueName);
      if (!jobs || jobs.length === 0) {
        return null;
      }

      return jobs[0].data as AnimationJob;
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : 'Unknown error';
      console.error(
        '[AnimationPgBossQueue] Failed to get next animation job:',
        error,
      );
      return null;
    }
  }

  async completeJob(jobId: string): Promise<boolean> {
    try {
      await this.ensureConnected();

      await this.boss!.complete(this.queueName, jobId);
      return true;
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : 'Unknown error';
      console.error(
        `[AnimationPgBossQueue] Failed to complete animation job ${jobId}:`,
        error,
      );
      return false;
    }
  }

  async failJob(jobId: string, errorMessage: string): Promise<boolean> {
    try {
      await this.ensureConnected();

      await this.boss!.fail(this.queueName, jobId, new Error(errorMessage));
      return true;
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : 'Unknown error';
      console.error(
        `[AnimationPgBossQueue] Failed to fail animation job ${jobId}:`,
        err,
      );
      return false;
    }
  }

  async getStats(): Promise<AnimationQueueStats> {
    try {
      await this.ensureConnected();

      const queueSize = await this.boss!.getQueueSize(this.queueName);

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
        },
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.lastError = errorMessage;

      return {
        isHealthy: false,
        lastError: errorMessage,
        advanced_features: {
          quorum_queues: false,
          dead_letter_exchange: true,
          publisher_confirms: true,
          connection_pooling: true,
        },
      };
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

  async getQueueSize(): Promise<number> {
    try {
      await this.ensureConnected();
      return await this.boss!.getQueueSize(this.queueName);
    } catch (error) {
      console.error('[AnimationPgBossQueue] Failed to get queue size:', error);
      return 0;
    }
  }

  async shutdown(): Promise<void> {
    if (this.boss && this.isConnected) {
      console.log('[AnimationPgBossQueue] Shutting down');
      await this.boss.stop();
      this.isConnected = false;
    }
  }
}

// Global singleton instance
declare global {
  // eslint-disable-next-line no-var
  var __animationPgBossQueueInstance: AnimationPgBossQueue | null;
}

export function getAnimationPgBossQueue(): AnimationPgBossQueue {
  if (!global.__animationPgBossQueueInstance) {
    global.__animationPgBossQueueInstance = new AnimationPgBossQueue();
    console.log(
      '[AnimationPgBossQueue] Initialized new animation pg-boss queue instance',
    );
  }
  return global.__animationPgBossQueueInstance;
}

export async function resetAnimationPgBossQueue(): Promise<void> {
  if (global.__animationPgBossQueueInstance) {
    await global.__animationPgBossQueueInstance.shutdown();
    global.__animationPgBossQueueInstance = null;
  }
}
