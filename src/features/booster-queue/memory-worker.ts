import { getMemoryQueue, type Job } from './memory-queue';
import { generateCard } from './processing';
import { db } from '../../db';
import { boosterJobs } from '../../db/schema/booster-jobs';
import { eq } from 'drizzle-orm';

export class MemoryWorker {
  private isRunning = false;
  private workerId: string;
  private queue = getMemoryQueue();
  private processingJob = false;
  private currentJobId: number | null = null;

  constructor(workerId: string) {
    this.workerId = workerId;
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      console.log(`[MemoryWorker-${this.workerId}] Already running`);
      return;
    }

    this.isRunning = true;
    this.queue.registerConsumer();
    
    console.log(`[MemoryWorker-${this.workerId}] Starting worker`);
    
    // Start the processing loop
    this.processLoop().catch((error) => {
      console.error(`[MemoryWorker-${this.workerId}] Processing loop error:`, error);
      this.stop();
    });
  }

  async stop(): Promise<void> {
    if (!this.isRunning) return;
    
    console.log(`[MemoryWorker-${this.workerId}] Stopping worker`);
    this.isRunning = false;
    this.queue.unregisterConsumer();
    
    // Wait for current job to finish if processing
    let waitCount = 0;
    while (this.processingJob && waitCount < 30) { // Wait up to 30 seconds
      await new Promise(resolve => setTimeout(resolve, 1000));
      waitCount++;
    }
    
    console.log(`[MemoryWorker-${this.workerId}] Worker stopped`);
  }

  private async processLoop(): Promise<void> {
    while (this.isRunning) {
      try {
        // Wait for a job with timeout
        const job = await this.queue.waitForJob(5000);
        
        if (!job) {
          // No job available, continue loop
          continue;
        }

        if (!this.isRunning) {
          // Worker was stopped, requeue the job
          await this.queue.requeueJob(job);
          break;
        }

        await this.processJob(job);
        
      } catch (error) {
        console.error(`[MemoryWorker-${this.workerId}] Loop error:`, error);
        await new Promise(resolve => setTimeout(resolve, 1000)); // Brief pause before retry
      }
    }
  }

  private async processJob(job: Job): Promise<void> {
    this.processingJob = true;
    this.currentJobId = job.id;
    
    console.log(`[MemoryWorker-${this.workerId}] Processing job ${job.id} for user ${job.userId}`);
    
    try {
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
            imageUrl: result.image 
          }
        })
        .where(eq(boosterJobs.id, job.id));
      
      console.log(`[MemoryWorker-${this.workerId}] ✅ Job ${job.id} completed successfully`);
      
    } catch (error) {
      console.error(`[MemoryWorker-${this.workerId}] ❌ Job ${job.id} failed:`, error);
      
      // Check if we should retry
      const retries = (job.retries ?? 0) + 1;
      const maxRetries = 3;
      
      if (retries <= maxRetries) {
        console.log(`[MemoryWorker-${this.workerId}] Requeuing job ${job.id} (retry ${retries}/${maxRetries})`);
        await this.queue.requeueJob(job);
      } else {
        console.error(`[MemoryWorker-${this.workerId}] Job ${job.id} exceeded max retries, marking as failed`);
        
        // Update job status to failed
        await db.update(boosterJobs)
          .set({ 
            status: 'failed', 
            updatedAt: new Date(),
            error: error instanceof Error ? error.message : 'Unknown error'
          })
          .where(eq(boosterJobs.id, job.id));
      }
    } finally {
      this.processingJob = false;
      this.currentJobId = null;
    }
  }

  getStatus() {
    return {
      workerId: this.workerId,
      isRunning: this.isRunning,
      processingJob: this.processingJob,
      currentJobId: this.currentJobId
    };
  }
}

export class MemoryWorkerPool {
  private workers: MemoryWorker[] = [];
  private isStarted = false;

  constructor(private workerCount: number = 2) {}

  async startAll(): Promise<void> {
    if (this.isStarted) {
      console.log('[MemoryWorkerPool] Workers already started');
      return;
    }

    console.log(`[MemoryWorkerPool] Starting ${this.workerCount} workers`);
    
    for (let i = 0; i < this.workerCount; i++) {
      const worker = new MemoryWorker(`worker-${i + 1}`);
      this.workers.push(worker);
      await worker.start();
    }
    
    this.isStarted = true;
    console.log(`[MemoryWorkerPool] ✅ All ${this.workerCount} workers started`);
  }

  async stopAll(): Promise<void> {
    if (!this.isStarted) return;
    
    console.log(`[MemoryWorkerPool] Stopping ${this.workers.length} workers`);
    
    // Stop all workers in parallel
    await Promise.all(this.workers.map(worker => worker.stop()));
    
    this.workers = [];
    this.isStarted = false;
    console.log('[MemoryWorkerPool] ✅ All workers stopped');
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
let workerPoolInstance: MemoryWorkerPool | null = null;

export function getMemoryWorkerPool(): MemoryWorkerPool {
  if (!workerPoolInstance) {
    workerPoolInstance = new MemoryWorkerPool(2); // Start with 2 workers
  }
  return workerPoolInstance;
}