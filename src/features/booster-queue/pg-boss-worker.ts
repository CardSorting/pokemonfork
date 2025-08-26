import PgBoss from 'pg-boss';
import { generateCard } from './processing';
import { generateCardEnhanced } from '../pregeneration/enhanced-processing';
import { db } from '../../db';
import { boosterJobs } from '../../db/schema/booster-jobs';
import { eq } from 'drizzle-orm';
import type { Job } from './types';
import { CustomBoosterService } from '@services/CustomBoosterService';

// Shared PgBoss instance
let sharedBossInstance: PgBoss | null = null;
let sharedBossPromise: Promise<PgBoss> | null = null;

export async function getSharedBossInstance(): Promise<PgBoss> {
  if (sharedBossInstance) {
    return sharedBossInstance;
  }

  if (sharedBossPromise) {
    return sharedBossPromise;
  }

  sharedBossPromise = initializePgBoss();
  return sharedBossPromise;
}

async function initializePgBoss(): Promise<PgBoss> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is required');
  }

  console.log('[PgBossShared] Initializing shared PgBoss instance...');

  const boss = new PgBoss({
    connectionString,
    schema: 'pgboss',
    retryLimit: 3,
    retryDelay: 60,
    monitorStateIntervalSeconds: 60,
  });

  boss.on('error', error => {
    console.error('[PgBossShared] Error:', error);
  });

  await boss.start();

  // Ensure the booster-jobs queue exists
  console.log('[PgBossShared] Creating booster-jobs queue...');
  await boss.createQueue('booster-jobs');
  console.log('[PgBossShared] ✅ booster-jobs queue ready');

  sharedBossInstance = boss;

  console.log('[PgBossShared] ✅ Shared PgBoss instance initialized');
  return boss;
}

export class PgBossWorker {
  private boss: PgBoss | null = null;
  private isRunning = false;
  private workerId: string;
  private readonly queueName = 'booster-jobs';
  private workJobId: string | null = null;

  constructor(workerId: string) {
    this.workerId = workerId;
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      console.log(`[PgBossWorker-${this.workerId}] Already running`);
      return;
    }

    try {
      console.log(`[PgBossWorker-${this.workerId}] Starting worker`);

      // Get shared PgBoss instance
      this.boss = await getSharedBossInstance();
      this.isRunning = true;

      // Start consuming jobs with the shared instance
      this.workJobId = await this.boss.work(
        this.queueName,
        this.processJob.bind(this),
      );

      console.log(
        `[PgBossWorker-${this.workerId}] ✅ Worker started successfully with work job ID: ${this.workJobId}`,
      );
    } catch (error) {
      console.error(`[PgBossWorker-${this.workerId}] Failed to start:`, error);
      this.isRunning = false;
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (!this.isRunning) return;

    console.log(`[PgBossWorker-${this.workerId}] Stopping worker`);
    this.isRunning = false;

    try {
      if (this.boss && this.workJobId) {
        await this.boss.offWork(this.queueName);
        console.log(`[PgBossWorker-${this.workerId}] Worker stopped`);
      }
    } catch (error) {
      console.error(
        `[PgBossWorker-${this.workerId}] Error stopping worker:`,
        error,
      );
    }
  }

  private async processJob(pgBossJobs: any): Promise<void> {
    // pg-boss passes an array of jobs, we need the first one
    const pgBossJob = Array.isArray(pgBossJobs) ? pgBossJobs[0] : pgBossJobs;

    if (!pgBossJob) {
      console.error(`[PgBossWorker-${this.workerId}] No job received`);
      throw new Error('No job received');
    }

    // pgBossJob has structure: { id, name, data }
    // Our job data is in pgBossJob.data
    const job = pgBossJob.data as Job;

    console.log(
      `[PgBossWorker-${this.workerId}] Processing pg-boss job ${pgBossJob.id}`,
    );
    console.log(`[PgBossWorker-${this.workerId}] Job data:`, job);

    if (!job || !job.id) {
      console.error(`[PgBossWorker-${this.workerId}] Invalid job data:`, job);
      throw new Error('Invalid job data received');
    }

    try {
      // For test jobs, just log and complete
      if (job.metadata?.test) {
        console.log(
          `[PgBossWorker-${this.workerId}] Processing test job ${job.id}`,
        );
        await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate processing
        console.log(
          `[PgBossWorker-${this.workerId}] ✅ Test job ${job.id} completed successfully`,
        );
        return;
      }

      // Handle custom booster pack jobs differently
      if (job.type === 'custom_booster_pack') {
        console.log(
          `[PgBossWorker-${this.workerId}] Processing custom booster pack job ${job.id}`,
        );

        const result = await CustomBoosterService.processCustomPackOpening(job);

        console.log(
          `[PgBossWorker-${this.workerId}] ✅ Custom booster pack job ${job.id} completed with ${result.length} pack(s) opened`,
        );
        return;
      }

      // Update job status to processing for standard booster jobs
      await db
        .update(boosterJobs)
        .set({
          status: 'processing',
          updatedAt: new Date(),
          workerId: this.workerId,
        })
        .where(eq(boosterJobs.id, job.id));

      // Process the standard booster job using enhanced processing with pre-generation
      const result = await generateCardEnhanced(job.id, job.userId, job.baseUrl, job.packSlug);

      // Update job status to completed
      await db
        .update(boosterJobs)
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
            cardEditorState: result.cardEditorState,
          },
        })
        .where(eq(boosterJobs.id, job.id));

      console.log(
        `[PgBossWorker-${this.workerId}] ✅ Job ${job.id} completed successfully`,
      );
    } catch (error) {
      console.error(
        `[PgBossWorker-${this.workerId}] ❌ Job ${job.id} failed:`,
        error,
      );

      // Update job status to failed
      await db
        .update(boosterJobs)
        .set({
          status: 'failed',
          updatedAt: new Date(),
          error: error instanceof Error ? error.message : 'Unknown error',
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

    try {
      // Initialize shared PgBoss instance first
      await getSharedBossInstance();

      for (let i = 0; i < this.workerCount; i++) {
        const worker = new PgBossWorker(`pg-boss-worker-${i + 1}`);
        this.workers.push(worker);
        await worker.start();
      }

      this.isStarted = true;
      console.log(
        `[PgBossWorkerPool] ✅ All ${this.workerCount} workers started`,
      );
    } catch (error) {
      console.error('[PgBossWorkerPool] Failed to start workers:', error);
      // Clean up any started workers
      await this.stopAll();
      throw error;
    }
  }

  async stopAll(): Promise<void> {
    if (!this.isStarted && this.workers.length === 0) return;

    console.log(`[PgBossWorkerPool] Stopping ${this.workers.length} workers`);

    // Stop all workers in parallel
    await Promise.all(this.workers.map(worker => worker.stop()));

    this.workers = [];
    this.isStarted = false;

    // Stop shared PgBoss instance if no more workers
    if (sharedBossInstance) {
      try {
        await sharedBossInstance.stop();
        sharedBossInstance = null;
        sharedBossPromise = null;
        console.log('[PgBossWorkerPool] ✅ Shared PgBoss instance stopped');
      } catch (error) {
        console.error(
          '[PgBossWorkerPool] Error stopping shared PgBoss instance:',
          error,
        );
      }
    }

    console.log('[PgBossWorkerPool] ✅ All workers stopped');
  }

  getStatus() {
    return {
      isRunning: this.isStarted,
      workerCount: this.workers.length,
      workers: this.workers.map(worker => worker.getStatus()),
      sharedInstanceActive: sharedBossInstance !== null,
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
