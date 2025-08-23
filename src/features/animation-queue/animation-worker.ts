import PgBoss from 'pg-boss';
import { getSharedBossInstance } from '../booster-queue/pg-boss-worker';
import { processAnimationJob } from './processing';
import type { AnimationJob } from './animation-queue';

export class AnimationPgBossWorker {
  private boss: PgBoss | null = null;
  private isRunning = false;
  private workerId: string;
  private readonly queueName = 'animation-jobs';
  private workJobId: string | null = null;

  constructor(workerId: string) {
    this.workerId = workerId;
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      console.log(`[AnimationPgBossWorker-${this.workerId}] Already running`);
      return;
    }

    try {
      console.log(
        `[AnimationPgBossWorker-${this.workerId}] Starting animation worker`,
      );

      // Get shared PgBoss instance
      this.boss = await getSharedBossInstance();

      // Ensure the animation-jobs queue exists
      await this.boss.createQueue(this.queueName);
      console.log(
        `[AnimationPgBossWorker-${this.workerId}] ✅ animation-jobs queue ready`,
      );

      this.isRunning = true;

      // Start consuming animation jobs with the shared instance
      this.workJobId = await this.boss.work(
        this.queueName,
        this.processJob.bind(this),
      );

      console.log(
        `[AnimationPgBossWorker-${this.workerId}] ✅ Animation worker started successfully with work job ID: ${this.workJobId}`,
      );
    } catch (error) {
      console.error(
        `[AnimationPgBossWorker-${this.workerId}] Failed to start:`,
        error,
      );
      this.isRunning = false;
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (!this.isRunning) return;

    console.log(
      `[AnimationPgBossWorker-${this.workerId}] Stopping animation worker`,
    );
    this.isRunning = false;

    try {
      if (this.boss && this.workJobId) {
        await this.boss.offWork(this.queueName);
        console.log(
          `[AnimationPgBossWorker-${this.workerId}] Animation worker stopped`,
        );
      }
    } catch (error) {
      console.error(
        `[AnimationPgBossWorker-${this.workerId}] Error stopping animation worker:`,
        error,
      );
    }
  }

  private async processJob(pgBossJobs: any): Promise<void> {
    // pg-boss passes an array of jobs, we need the first one
    const pgBossJob = Array.isArray(pgBossJobs) ? pgBossJobs[0] : pgBossJobs;

    if (!pgBossJob) {
      console.error(
        `[AnimationPgBossWorker-${this.workerId}] No animation job received`,
      );
      throw new Error('No animation job received');
    }

    // pgBossJob has structure: { id, name, data }
    // Our job data is in pgBossJob.data
    const job = pgBossJob.data as AnimationJob;

    console.log(
      `[AnimationPgBossWorker-${this.workerId}] Processing pg-boss animation job ${pgBossJob.id}`,
    );
    console.log(
      `[AnimationPgBossWorker-${this.workerId}] Animation job data:`,
      job,
    );

    if (!job || !job.id) {
      console.error(
        `[AnimationPgBossWorker-${this.workerId}] Invalid animation job data:`,
        job,
      );
      throw new Error('Invalid animation job data received');
    }

    try {
      // Process the animation job
      await processAnimationJob(job, this.workerId);

      console.log(
        `[AnimationPgBossWorker-${this.workerId}] ✅ Animation job ${job.id} completed successfully`,
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      console.error(
        `[AnimationPgBossWorker-${this.workerId}] ❌ Animation job ${job.id} failed: ${errorMessage}`,
      );
      throw error; // Let pg-boss handle retries
    }
  }

  isRunning_(): boolean {
    return this.isRunning;
  }

  getWorkerId(): string {
    return this.workerId;
  }
}

export class AnimationWorkerPool {
  private workers: AnimationPgBossWorker[] = [];
  private isStarted = false;

  constructor(workerCount = 1) {
    for (let i = 1; i <= workerCount; i++) {
      this.workers.push(new AnimationPgBossWorker(`animation-worker-${i}`));
    }
  }

  async startAll(): Promise<void> {
    if (this.isStarted) {
      console.log('[AnimationWorkerPool] Animation workers already started');
      return;
    }

    console.log(
      `[AnimationWorkerPool] Starting ${this.workers.length} animation workers`,
    );

    const startPromises = this.workers.map(worker => worker.start());
    await Promise.all(startPromises);

    this.isStarted = true;
    console.log('[AnimationWorkerPool] ✅ All animation workers started');
  }

  async stopAll(): Promise<void> {
    if (!this.isStarted) return;

    console.log('[AnimationWorkerPool] Stopping all animation workers');

    const stopPromises = this.workers.map(worker => worker.stop());
    await Promise.all(stopPromises);

    this.isStarted = false;
    console.log('[AnimationWorkerPool] All animation workers stopped');
  }

  getStatus() {
    return {
      isRunning: this.isStarted,
      workerCount: this.workers.length,
      workers: this.workers.map(worker => ({
        workerId: worker.getWorkerId(),
        isRunning: worker.isRunning_(),
      })),
    };
  }
}

// Global singleton instance
declare global {
  // eslint-disable-next-line no-var
  var __animationWorkerPoolInstance: AnimationWorkerPool | null;
}

export function getAnimationWorkerPool(): AnimationWorkerPool {
  if (!global.__animationWorkerPoolInstance) {
    global.__animationWorkerPoolInstance = new AnimationWorkerPool(1); // Start with 1 animation worker
    console.log('[AnimationWorkerPool] Initialized new animation worker pool');
  }
  return global.__animationWorkerPoolInstance;
}
