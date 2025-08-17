/**
 * Advanced Worker Pool Manager for RabbitMQ
 * Supports multiple concurrent workers, job stealing, and specialized subtask processing
 */

import type { Channel, ConsumeMessage } from 'amqplib';
import { QUEUES } from './amqp';
import type { ParallelJob, SubtaskType, SubtaskResult } from './parallel-manager';

export interface WorkerConfig {
  workerId: string;
  concurrency: number;
  queues: string[];
  specializations?: SubtaskType[];
  prefetchCount?: number;
}

export interface WorkerStats {
  workerId: string;
  isActive: boolean;
  jobsProcessed: number;
  currentJobs: number;
  avgProcessingTime: number;
  lastActivity: Date;
  errors: number;
  queuesHandled: string[];
}

export class AdvancedWorkerPool {
  private workers = new Map<string, WorkerInstance>();
  private isRunning = false;
  private channel: Channel | null = null;
  private workerStats = new Map<string, WorkerStats>();

  async initialize(workerConfigs: WorkerConfig[]) {
    console.log(`[WorkerPool] 🚀 Initializing worker pool with ${workerConfigs.length} workers`);
    
    try {
      const { getChannel } = await import('./amqp');
      this.channel = await getChannel();
      if (!this.channel) {
        throw new Error('Failed to get channel');
      }
      
      // Create worker instances
      for (const config of workerConfigs) {
        const worker = new WorkerInstance(config, this.channel);
        this.workers.set(config.workerId, worker);
        
        // Initialize stats
        this.workerStats.set(config.workerId, {
          workerId: config.workerId,
          isActive: false,
          jobsProcessed: 0,
          currentJobs: 0,
          avgProcessingTime: 0,
          lastActivity: new Date(),
          errors: 0,
          queuesHandled: config.queues
        });
      }
      
      console.log(`[WorkerPool] ✅ Worker pool initialized with workers: ${Array.from(this.workers.keys()).join(', ')}`);
    } catch (error) {
      console.error('[WorkerPool] ❌ Failed to initialize worker pool:', error);
      throw error;
    }
  }

  async startAllWorkers() {
    if (this.isRunning) {
      console.log('[WorkerPool] ⚠️  Worker pool already running');
      return;
    }

    console.log('[WorkerPool] 🎬 Starting all workers...');
    this.isRunning = true;

    const startPromises = Array.from(this.workers.values()).map(worker => 
      worker.start(this.updateWorkerStats.bind(this))
    );

    await Promise.allSettled(startPromises);
    console.log('[WorkerPool] ✅ All workers started');
  }

  async stopAllWorkers() {
    console.log('[WorkerPool] 🛑 Stopping all workers...');
    this.isRunning = false;

    const stopPromises = Array.from(this.workers.values()).map(worker => worker.stop());
    await Promise.allSettled(stopPromises);
    
    console.log('[WorkerPool] ✅ All workers stopped');
  }

  getWorkerStats(): WorkerStats[] {
    return Array.from(this.workerStats.values());
  }

  getPoolSummary() {
    const stats = this.getWorkerStats();
    const active = stats.filter(s => s.isActive).length;
    const totalJobs = stats.reduce((sum, s) => sum + s.jobsProcessed, 0);
    const currentLoad = stats.reduce((sum, s) => sum + s.currentJobs, 0);
    const avgProcessingTime = stats.reduce((sum, s) => sum + s.avgProcessingTime, 0) / stats.length;

    return {
      totalWorkers: stats.length,
      activeWorkers: active,
      totalJobsProcessed: totalJobs,
      currentLoad,
      avgProcessingTime: Math.round(avgProcessingTime),
      isRunning: this.isRunning
    };
  }

  // Scale workers up or down based on load
  async scaleWorkers(targetCount: number) {
    const currentCount = this.workers.size;
    
    if (targetCount > currentCount) {
      // Scale up - add more workers
      for (let i = currentCount; i < targetCount; i++) {
        const config: WorkerConfig = {
          workerId: `auto_worker_${i}`,
          concurrency: 2,
          queues: [QUEUES.BOOSTER_JOBS, QUEUES.SUBTASK_NAMES, QUEUES.SUBTASK_CARDS],
          prefetchCount: 3
        };
        
        const worker = new WorkerInstance(config, this.channel!);
        this.workers.set(config.workerId, worker);
        
        if (this.isRunning) {
          await worker.start(this.updateWorkerStats.bind(this));
        }
      }
      console.log(`[WorkerPool] ⬆️  Scaled up to ${targetCount} workers`);
    } else if (targetCount < currentCount) {
      // Scale down - remove excess workers
      const workersToRemove = Array.from(this.workers.keys()).slice(targetCount);
      
      for (const workerId of workersToRemove) {
        const worker = this.workers.get(workerId);
        if (worker) {
          await worker.stop();
          this.workers.delete(workerId);
          this.workerStats.delete(workerId);
        }
      }
      console.log(`[WorkerPool] ⬇️  Scaled down to ${targetCount} workers`);
    }
  }

  private updateWorkerStats(workerId: string, update: Partial<WorkerStats>) {
    const current = this.workerStats.get(workerId);
    if (current) {
      this.workerStats.set(workerId, { ...current, ...update, lastActivity: new Date() });
    }
  }
}

class WorkerInstance {
  private config: WorkerConfig;
  private channel: Channel;
  private consumerTags: string[] = [];
  private isActive = false;
  private currentJobs = new Set<string>();
  private stats = {
    jobsProcessed: 0,
    totalProcessingTime: 0,
    errors: 0
  };

  constructor(config: WorkerConfig, channel: Channel) {
    this.config = config;
    this.channel = channel;
  }

  async start(statsCallback: (workerId: string, stats: Partial<WorkerStats>) => void) {
    if (this.isActive) return;

    console.log(`[Worker:${this.config.workerId}] 🎬 Starting worker`);
    this.isActive = true;

    try {
      // Set prefetch for fair distribution
      await this.channel.prefetch(this.config.prefetchCount || 1);

      // Start consuming from assigned queues
      for (const queueName of this.config.queues) {
        const result = await this.channel.consume(
          queueName,
          (msg) => this.processMessage(msg, statsCallback),
          { 
            noAck: false,
            consumerTag: `${this.config.workerId}_${queueName}_${Date.now()}`
          }
        );
        
        this.consumerTags.push(result.consumerTag);
        console.log(`[Worker:${this.config.workerId}] 📡 Consuming from ${queueName}`);
      }

      // Update stats
      statsCallback(this.config.workerId, {
        isActive: true,
        currentJobs: 0
      });

    } catch (error) {
      console.error(`[Worker:${this.config.workerId}] ❌ Failed to start:`, error);
      this.isActive = false;
      statsCallback(this.config.workerId, { isActive: false, errors: this.stats.errors + 1 });
    }
  }

  async stop() {
    if (!this.isActive) return;

    console.log(`[Worker:${this.config.workerId}] 🛑 Stopping worker`);
    this.isActive = false;

    // Cancel all consumers
    for (const tag of this.consumerTags) {
      try {
        await this.channel.cancel(tag);
      } catch (error) {
        console.error(`[Worker:${this.config.workerId}] Error cancelling consumer:`, error);
      }
    }

    this.consumerTags = [];
    console.log(`[Worker:${this.config.workerId}] ✅ Worker stopped`);
  }

  private async processMessage(
    msg: ConsumeMessage | null, 
    statsCallback: (workerId: string, stats: Partial<WorkerStats>) => void
  ) {
    if (!msg || !this.isActive) return;

    const startTime = Date.now();
    const jobId = `${Date.now()}_${Math.random()}`;
    this.currentJobs.add(jobId);

    try {
      const job: ParallelJob = JSON.parse(msg.content.toString());
      console.log(`[Worker:${this.config.workerId}] 🔧 Processing job ${job.id}`);

      // Update current job count
      statsCallback(this.config.workerId, {
        currentJobs: this.currentJobs.size
      });

      // Route to appropriate processor based on job type
      let result;
      if (job.subtaskType) {
        result = await this.processSubtask(job);
      } else {
        result = await this.processFullJob(job);
      }

      // Job completed successfully
      this.channel.ack(msg);
      this.stats.jobsProcessed++;
      
      const duration = Date.now() - startTime;
      this.stats.totalProcessingTime += duration;

      console.log(`[Worker:${this.config.workerId}] ✅ Completed job ${job.id} in ${duration}ms`);

      // Update stats
      statsCallback(this.config.workerId, {
        jobsProcessed: this.stats.jobsProcessed,
        avgProcessingTime: this.stats.totalProcessingTime / this.stats.jobsProcessed,
        currentJobs: this.currentJobs.size - 1
      });

    } catch (error) {
      console.error(`[Worker:${this.config.workerId}] ❌ Job failed:`, error);
      
      // Reject and requeue with exponential backoff
      const retryCount = (msg.properties.headers?.['x-retry-count'] || 0) + 1;
      if (retryCount <= 3) {
        setTimeout(() => {
          this.channel.nack(msg, false, true);
        }, Math.min(1000 * Math.pow(2, retryCount), 10000));
      } else {
        // Dead letter after max retries
        this.channel.nack(msg, false, false);
      }

      this.stats.errors++;
      statsCallback(this.config.workerId, {
        errors: this.stats.errors,
        currentJobs: this.currentJobs.size - 1
      });
    } finally {
      this.currentJobs.delete(jobId);
    }
  }

  private async processSubtask(job: ParallelJob): Promise<SubtaskResult> {
    const { subtaskType } = job;
    
    switch (subtaskType) {
      case 'names':
        return await this.processNameGeneration(job);
      case 'cards': 
        return await this.processCardGeneration(job);
      case 'images':
        return await this.processImageGeneration(job);
      default:
        throw new Error(`Unknown subtask type: ${subtaskType}`);
    }
  }

  private async processNameGeneration(job: ParallelJob): Promise<SubtaskResult> {
    const startTime = Date.now();
    try {
      const { getRandomUniquePokemonName } = await import('../../utils/pokemon-pool');
      const name = await getRandomUniquePokemonName(job.baseUrl);
      
      return {
        jobId: job.id,
        subtaskType: 'names',
        result: { pokemonName: name },
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        jobId: job.id,
        subtaskType: 'names',
        result: null,
        error: error instanceof Error ? error.message : 'Unknown error',
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString()
      };
    }
  }

  private async processCardGeneration(job: ParallelJob): Promise<SubtaskResult> {
    const startTime = Date.now();
    try {
      const { generateSimpleCardData } = await import('../generation/card-service');
      const pokemonName = job.metadata?.pokemonName || `GeneratedMon${Date.now()}`;
      const cardData = await generateSimpleCardData(pokemonName);
      
      return {
        jobId: job.id,
        subtaskType: 'cards',
        result: { cardData },
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        jobId: job.id,
        subtaskType: 'cards',
        result: null,
        error: error instanceof Error ? error.message : 'Unknown error',
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString()
      };
    }
  }

  private async processImageGeneration(job: ParallelJob): Promise<SubtaskResult> {
    const startTime = Date.now();
    try {
      const { generateAndStoreImages } = await import('../generation/image-service');
      const prompt = job.metadata?.imagePrompt || 'Generated Pokemon artwork';
      const images = await generateAndStoreImages(prompt, 1, undefined, true);
      
      return {
        jobId: job.id,
        subtaskType: 'images',
        result: { images },
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        jobId: job.id,
        subtaskType: 'images',
        result: null,
        error: error instanceof Error ? error.message : 'Unknown error',
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString()
      };
    }
  }

  private async processFullJob(job: ParallelJob) {
    // Fallback to original processing for non-split jobs
    const { generateCardSafe } = await import('./processing-safe');
    return await generateCardSafe(job.id, job.userId, job.baseUrl);
  }
}

// Singleton worker pool
let workerPoolInstance: AdvancedWorkerPool | null = null;

export async function getWorkerPool(): Promise<AdvancedWorkerPool> {
  if (!workerPoolInstance) {
    workerPoolInstance = new AdvancedWorkerPool();
  }
  return workerPoolInstance;
}

// Default worker configuration with CloudAMQP optimizations
export function getDefaultWorkerConfigs(): WorkerConfig[] {
  const numCPUs = require('os').cpus().length;
  const isCloudAMQP = (process.env.AMQP_URL || '').includes('cloudamqp.com');
  
  // CloudAMQP requires more conservative worker configuration
  const workerCount = isCloudAMQP 
    ? Math.max(1, Math.min(numCPUs, 2)) // 1-2 workers for CloudAMQP
    : Math.max(2, Math.min(numCPUs, 4)); // 2-4 workers for other services
  
  const baseConfigs = [
    // General purpose workers
    {
      workerId: 'general_worker_1',
      concurrency: isCloudAMQP ? 1 : 2,
      queues: [QUEUES.BOOSTER_JOBS],
      prefetchCount: isCloudAMQP ? 1 : 2
    },
    {
      workerId: 'general_worker_2', 
      concurrency: isCloudAMQP ? 1 : 2,
      queues: [QUEUES.BOOSTER_JOBS],
      prefetchCount: isCloudAMQP ? 1 : 3
    },
    // Specialized workers for subtasks
    {
      workerId: 'subtask_worker_names',
      concurrency: isCloudAMQP ? 2 : 3,
      queues: [QUEUES.SUBTASK_NAMES],
      specializations: ['names'] as SubtaskType[],
      prefetchCount: isCloudAMQP ? 2 : 5
    },
    {
      workerId: 'subtask_worker_cards',
      concurrency: isCloudAMQP ? 1 : 2,
      queues: [QUEUES.SUBTASK_CARDS],
      specializations: ['cards'] as SubtaskType[],
      prefetchCount: isCloudAMQP ? 1 : 3
    },
    {
      workerId: 'subtask_worker_images',
      concurrency: 1, // Images are always resource intensive
      queues: [QUEUES.SUBTASK_IMAGES],
      specializations: ['images'] as SubtaskType[], 
      prefetchCount: 1 // Always 1 for images
    }
  ];

  // Adjust based on available resources and CloudAMQP limits
  const finalConfigs = baseConfigs.slice(0, workerCount + (isCloudAMQP ? 1 : 2));
  
  if (isCloudAMQP) {
    console.log('[WorkerPool] 🌤️  CloudAMQP detected: using conservative worker configuration');
  }
  
  return finalConfigs;
}