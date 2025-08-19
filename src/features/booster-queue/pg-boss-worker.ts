import PgBoss from 'pg-boss';
import { generateCard } from './processing';
import { db } from '../../db';
import { boosterJobs } from '../../db/schema/booster-jobs';
import { eq } from 'drizzle-orm';
import type { Job } from './pg-boss-queue';

export class PgBossWorker {
  private boss: PgBoss | null = null;
  private isRunning = false;
  private workerId: string;
  private readonly queueName = 'booster-jobs';

  constructor(workerId: string) {
    this.workerId = workerId;
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      console.log(`[PgBossWorker-${this.workerId}] Already running`);
      return;
    }

    try {
      const connectionString = process.env.DATABASE_URL;
      if (!connectionString) {
        throw new Error('DATABASE_URL environment variable is required');
      }

      this.boss = new PgBoss({
        connectionString,
        schema: 'pgboss',
        max: 2, // Connection pool size
      });

      this.boss.on('error', (error) => {
        console.error(`[PgBossWorker-${this.workerId}] Error:`, error);
      });

      await this.boss.start();
      this.isRunning = true;

      console.log(`[PgBossWorker-${this.workerId}] Starting worker`);

      // Start consuming jobs
      await this.boss.work(this.queueName, this.processJob.bind(this));

      console.log(`[PgBossWorker-${this.workerId}] Worker started successfully`);

    } catch (error) {
      console.error(`[PgBossWorker-${this.workerId}] Failed to start:`, error);
      this.isRunning = false;
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (!this.isRunning || !this.boss) return;

    console.log(`[PgBossWorker-${this.workerId}] Stopping worker`);
    this.isRunning = false;

    try {
      await this.boss.stop();
      console.log(`[PgBossWorker-${this.workerId}] Worker stopped`);
    } catch (error) {
      console.error(`[PgBossWorker-${this.workerId}] Error stopping worker:`, error);
    }
  }

  private async processJob(pgBossJob: any): Promise<void> {
    const job = pgBossJob.data as Job;
    console.log(`[PgBossWorker-${this.workerId}] Processing job ${job.id} for user ${job.userId}`);

    try {
      // For test jobs, just log and complete
      if (job.metadata?.test) {
        console.log(`[PgBossWorker-${this.workerId}] Processing test job ${job.id}`);
        await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate processing
        console.log(`[PgBossWorker-${this.workerId}] ✅ Test job ${job.id} completed successfully`);
        return;
      }

      // Update job status to processing
      await db.update(boosterJobs)
        .set({
          status: 'processing',
          updatedAt: new Date(),
          workerId: this.workerId
        })
        .where(eq(boosterJobs.id, job.id));

      // Process the job
      const result = await generateCard(job.id, job.userId, job.baseUrl);

      // Update job status to completed
      await db.update(boosterJobs)
        .set({
          status: 'complete',
          updatedAt: new Date(),
          completedAt: new Date(),
          result: {
            cardId: result.createdCardId,
            rarity: result.rarity,
            pokemonName: result.pokemonName,
            imageUrl: result.image,
            card: result.card,
            cardEditorState: result.cardEditorState
          }
        })
        .where(eq(boosterJobs.id, job.id));

      console.log(`[PgBossWorker-${this.workerId}] ✅ Job ${job.id} completed successfully`);

    } catch (error) {
      console.error(`[PgBossWorker-${this.workerId}] ❌ Job ${job.id} failed:`, error);

      // Update job status to failed
      await db.update(boosterJobs)
        .set({
          status: 'failed',
          updatedAt: new Date(),
          error: error instanceof Error ? error.message : 'Unknown error'
        })
        .where(eq(boosterJobs.id, job.id));

      // Re-throw error so pg-boss can handle retry logic
      throw error;
    }
  }

  getStatus() {
    return {
      workerId: this.workerId,
      isRunning: this.isRunning,
      processingJob: this.isRunning,
    };
  }
}

export class PgBossWorkerPool {
  private workers: PgBossWorker[] = [];
  private isStarted = false;

  constructor(private workerCount: number = 2) {}

  async startAll(): Promise<void> {
    if (this.isStarted) {
      console.log('[PgBossWorkerPool] Workers already started');
      return;
    }

    console.log(`[PgBossWorkerPool] Starting ${this.workerCount} workers`);

    for (let i = 0; i < this.workerCount; i++) {
      const worker = new PgBossWorker(`pg-boss-worker-${i + 1}`);
      this.workers.push(worker);
      await worker.start();
    }

    this.isStarted = true;
    console.log(`[PgBossWorkerPool] ✅ All ${this.workerCount} workers started`);
  }

  async stopAll(): Promise<void> {
    if (!this.isStarted) return;

    console.log(`[PgBossWorkerPool] Stopping ${this.workers.length} workers`);

    // Stop all workers in parallel
    await Promise.all(this.workers.map(worker => worker.stop()));

    this.workers = [];
    this.isStarted = false;
    console.log('[PgBossWorkerPool] ✅ All workers stopped');
  }

  getStatus() {
    return {
      isRunning: this.isStarted,
      workerCount: this.workers.length,
      workers: this.workers.map(worker => worker.getStatus())
    };
  }

  isRunning(): boolean {
    return this.isStarted;
  }
}

// Singleton worker pool
let pgBossWorkerPoolInstance: PgBossWorkerPool | null = null;

export function getPgBossWorkerPool(): PgBossWorkerPool {
  if (!pgBossWorkerPoolInstance) {
    pgBossWorkerPoolInstance = new PgBossWorkerPool(2); // Start with 2 workers
  }
  return pgBossWorkerPoolInstance;
}