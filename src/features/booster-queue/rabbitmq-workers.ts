/**
 * RabbitMQ-Native Worker System
 * Uses RabbitMQ's fair dispatch, acknowledgments, and built-in load balancing
 * No manual coordination - let RabbitMQ optimize everything
 */

import type { Channel, ConsumeMessage } from 'amqplib';
import { getChannel, getPooledChannel } from './amqp';
import { EXCHANGES, ROUTING_KEYS, type RabbitMQJob, publishJobResult } from './rabbitmq-native';

export interface WorkerConfig {
  workerId: string;
  queues: string[];
  concurrency: number; // Number of messages to prefetch (RabbitMQ handles fair dispatch)
  usePooledChannel?: boolean; // Use pooled channel for high concurrency
}

export class RabbitMQNativeWorker {
  private config: WorkerConfig;
  private channel: Channel | null = null;
  private consumerTags: string[] = [];
  private isRunning = false;
  private activeJobs = new Set<string>();

  constructor(config: WorkerConfig) {
    this.config = config;
  }

  async start() {
    if (this.isRunning) {
      console.log(`[Worker:${this.config.workerId}] Already running`);
      return;
    }

    console.log(`[Worker:${this.config.workerId}] 🎬 Starting RabbitMQ native worker with advanced features`);
    
    try {
      // Use pooled channel for better concurrency or dedicated channel
      this.channel = this.config.usePooledChannel 
        ? await getPooledChannel()
        : await getChannel();
        
      if (!this.channel) {
        throw new Error('Failed to get channel');
      }
      this.isRunning = true;

      // Enhanced prefetch: Use per-consumer prefetch (more granular)
      await this.channel.prefetch(this.config.concurrency, false);
      
      console.log(`[Worker:${this.config.workerId}] 📊 Per-consumer prefetch set to ${this.config.concurrency} (enhanced fair dispatch)`);

      // Start consuming from each assigned queue
      for (const queueName of this.config.queues) {
        const { consumerTag } = await this.channel.consume(
          queueName,
          (msg) => this.handleMessage(msg),
          {
            noAck: false, // Manual acknowledgment for reliability
            consumerTag: `${this.config.workerId}_${queueName}`,
            exclusive: false, // Allow multiple consumers on same queue
            arguments: {
              'x-consumer-timeout': 300000 // 5 minute consumer timeout
            }
          }
        );
        
        this.consumerTags.push(consumerTag);
        console.log(`[Worker:${this.config.workerId}] 📡 Consuming from ${queueName} (Quorum Queue)`);
      }

      console.log(`[Worker:${this.config.workerId}] ✅ Worker started with DLX, Quorum Queues, advanced prefetch`);
      
    } catch (error) {
      console.error(`[Worker:${this.config.workerId}] ❌ Failed to start:`, error);
      this.isRunning = false;
      throw error;
    }
  }

  async stop() {
    if (!this.isRunning) return;

    console.log(`[Worker:${this.config.workerId}] 🛑 Stopping worker`);
    this.isRunning = false;

    // Cancel all consumers
    if (this.channel) {
      for (const tag of this.consumerTags) {
        try {
          await this.channel.cancel(tag);
        } catch (error) {
          console.error(`[Worker:${this.config.workerId}] Error cancelling consumer:`, error);
        }
      }
    }

    this.consumerTags = [];
    console.log(`[Worker:${this.config.workerId}] ✅ Worker stopped`);
  }

  private async handleMessage(msg: ConsumeMessage | null) {
    if (!msg || !this.channel || !this.isRunning) return;

    const startTime = Date.now();
    const messageId = msg.properties.messageId || `${Date.now()}_${Math.random()}`;
    
    try {
      const job: RabbitMQJob = JSON.parse(msg.content.toString());
      console.log(`[Worker:${this.config.workerId}] 🔧 Processing ${job.type} for job ${job.id}`);
      
      this.activeJobs.add(messageId);

      // Process the job based on type
      let result;
      switch (job.type) {
        case 'subtask_name':
          result = await this.processNameSubtask(job);
          break;
        case 'subtask_card':
          result = await this.processCardSubtask(job);
          break;
        case 'subtask_image':
          result = await this.processImageSubtask(job);
          break;
        case 'full_job':
          result = await this.processFullJob(job);
          break;
        default:
          throw new Error(`Unknown job type: ${job.type}`);
      }

      // Acknowledge successful processing - RabbitMQ removes message from queue
      this.channel.ack(msg);
      
      const duration = Date.now() - startTime;
      console.log(`[Worker:${this.config.workerId}] ✅ Completed ${job.type} for job ${job.id} in ${duration}ms`);

      // Publish result to results exchange
      await publishJobResult(job.id, true, result);

    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`[Worker:${this.config.workerId}] ❌ Job failed after ${duration}ms:`, error);

      try {
        const job: RabbitMQJob = JSON.parse(msg.content.toString());
        await publishJobResult(job.id, false, null, error instanceof Error ? error.message : 'Unknown error');
      } catch {}

      // Enhanced retry logic using DLX and retry headers
      if (this.shouldRetry(msg)) {
        // Reject and requeue - RabbitMQ handles retry distribution
        this.channel.nack(msg, false, true);
        console.log(`[Worker:${this.config.workerId}] 🔄 Message requeued for retry (will use DLX if max retries exceeded)`);
      } else {
        // Reject without requeue - message goes to Dead Letter Exchange
        this.channel.nack(msg, false, false);
        console.log(`[Worker:${this.config.workerId}] ❌ Message sent to DLX (max retries exceeded)`);
      }
    } finally {
      this.activeJobs.delete(messageId);
    }
  }

  private shouldRetry(msg: ConsumeMessage): boolean {
    // Enhanced retry logic using RabbitMQ headers and DLX integration
    const retryCount = (msg.properties.headers?.['x-retry-count'] || 0) as number;
    const maxRetries = parseInt(process.env.RABBITMQ_MAX_RETRIES || '3');
    const dlxRetries = (msg.properties.headers?.['x-death']?.length || 0) as number;
    
    // Check both manual retry count and DLX death count
    const totalRetries = retryCount + dlxRetries;
    
    if (totalRetries < maxRetries) {
      // Update retry headers for tracking
      msg.properties.headers = msg.properties.headers || {};
      msg.properties.headers['x-retry-count'] = retryCount + 1;
      msg.properties.headers['x-last-retry-at'] = new Date().toISOString();
      
      console.log(`[Worker:${this.config.workerId}] Retry ${totalRetries + 1}/${maxRetries} for message ${msg.properties.messageId}`);
      return true;
    }
    
    console.log(`[Worker:${this.config.workerId}] Max retries (${maxRetries}) exceeded for message ${msg.properties.messageId}`);
    return false;
  }

  private async processNameSubtask(job: RabbitMQJob) {
    const { getRandomUniquePokemonName } = await import('../../utils/pokemon-pool');
    
    // Use timeout wrapper that works with RabbitMQ
    return await this.withTimeout(
      () => getRandomUniquePokemonName(job.baseUrl),
      30000,
      `Name generation for job ${job.id}`
    );
  }

  private async processCardSubtask(job: RabbitMQJob) {
    const { generateSimpleCardData } = await import('../generation/card-service');
    
    // Get Pokemon name from job metadata or generate fallback
    const pokemonName = job.metadata?.pokemonName || `GeneratedMon${job.id}`;
    
    return await this.withTimeout(
      () => generateSimpleCardData(pokemonName),
      45000,
      `Card generation for job ${job.id}`
    );
  }

  private async processImageSubtask(job: RabbitMQJob) {
    const { generateAndStoreImages } = await import('../generation/image-service');
    const { generateImagePrompt } = await import('../prompts/image-prompts');
    
    // Get card data from job metadata or use defaults
    const cardName = job.metadata?.cardName || `GeneratedMon${job.id}`;
    const typeId = job.metadata?.typeId || 11;
    const slot = job.metadata?.slot || 'common';
    
    const prompt = generateImagePrompt(cardName, typeId, slot, {});
    
    return await this.withTimeout(
      () => generateAndStoreImages(prompt, 1, undefined, true),
      60000,
      `Image generation for job ${job.id}`
    );
  }

  private async processFullJob(job: RabbitMQJob) {
    // Process complete job in sequence (fallback mode)
    const { generateCardSafe } = await import('./processing-safe');
    
    return await this.withTimeout(
      () => generateCardSafe(job.id, job.userId, job.baseUrl),
      300000, // 5 minutes for full job
      `Full job processing for job ${job.id}`
    );
  }

  private async withTimeout<T>(
    operation: () => Promise<T>,
    timeoutMs: number,
    operationName: string
  ): Promise<T> {
    return Promise.race([
      operation(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error(`${operationName} timed out after ${timeoutMs}ms`)), timeoutMs)
      )
    ]);
  }

  getStatus() {
    return {
      workerId: this.config.workerId,
      isRunning: this.isRunning,
      activeJobs: this.activeJobs.size,
      queues: this.config.queues,
      prefetch: this.config.concurrency
    };
  }
}

export class RabbitMQWorkerPool {
  private workers: Map<string, RabbitMQNativeWorker> = new Map();
  private isRunning = false;

  async initialize() {
    console.log('[RabbitMQ-WorkerPool] 🚀 Initializing RabbitMQ native worker pool');

    // Create workers with advanced RabbitMQ features
    const workerConfigs: WorkerConfig[] = [
      {
        workerId: 'general_worker_1',
        queues: ['booster.jobs'], // Full jobs on quorum queue
        concurrency: 3, // Increased for quorum queue efficiency
        usePooledChannel: false // Dedicated channel for reliability
      },
      {
        workerId: 'general_worker_2', 
        queues: ['booster.jobs'],
        concurrency: 3,
        usePooledChannel: false
      },
      {
        workerId: 'subtask_worker_high_priority',
        queues: ['booster.subtask.names'], // Fast name generation
        concurrency: 5, // High throughput for names
        usePooledChannel: true // Use pooled channel for speed
      },
      {
        workerId: 'subtask_worker_cards',
        queues: ['booster.subtask.cards'], // Card generation (lazy queue)
        concurrency: 2, // Moderate throughput
        usePooledChannel: true
      },
      {
        workerId: 'subtask_worker_images', 
        queues: ['booster.subtask.images'], // Image generation (lazy queue)
        concurrency: 1, // Low concurrency for resource-intensive work
        usePooledChannel: false // Dedicated channel for large payloads
      }
    ];

    // Add CPU-optimized workers with advanced features
    const cpuCount = require('os').cpus().length;
    const additionalWorkers = Math.max(0, Math.floor(cpuCount * 0.75) - 5); // More conservative scaling
    
    for (let i = 0; i < additionalWorkers; i++) {
      workerConfigs.push({
        workerId: `auto_worker_${i + 1}`,
        queues: [
          'booster.jobs',
          'booster.subtask.names',
          'booster.subtask.cards'
        ],
        concurrency: 2,
        usePooledChannel: i % 2 === 0 // Alternate between pooled and dedicated
      });
    }

    // Create worker instances
    for (const config of workerConfigs) {
      const worker = new RabbitMQNativeWorker(config);
      this.workers.set(config.workerId, worker);
    }

    console.log(`[RabbitMQ-WorkerPool] ✅ Created ${this.workers.size} workers with Quorum Queues, DLX, Channel Pooling`);
  }

  async startAll() {
    if (this.isRunning) return;

    console.log('[RabbitMQ-WorkerPool] 🎬 Starting all workers');
    this.isRunning = true;

    // Start workers sequentially to avoid connection conflicts
    for (const worker of Array.from(this.workers.values())) {
      try {
        await worker.start();
        // Small delay between worker starts to avoid overwhelming the connection
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`[RabbitMQ-WorkerPool] ❌ Failed to start worker ${worker.getStatus().workerId}:`, error);
      }
    }

    console.log('[RabbitMQ-WorkerPool] ✅ All workers started, RabbitMQ managing load distribution');
  }

  async stopAll() {
    console.log('[RabbitMQ-WorkerPool] 🛑 Stopping all workers');
    this.isRunning = false;

    const stopPromises = Array.from(this.workers.values()).map(worker => worker.stop());
    await Promise.allSettled(stopPromises);

    console.log('[RabbitMQ-WorkerPool] ✅ All workers stopped');
  }

  getStatus() {
    const workerStatuses = Array.from(this.workers.values()).map(worker => worker.getStatus());
    const totalActiveJobs = workerStatuses.reduce((sum, status) => sum + status.activeJobs, 0);
    const activeWorkers = workerStatuses.filter(status => status.isRunning).length;

    return {
      isRunning: this.isRunning,
      totalWorkers: this.workers.size,
      activeWorkers,
      totalActiveJobs,
      workers: workerStatuses,
      note: 'RabbitMQ handles all load balancing and optimization automatically'
    };
  }
}

// Singleton worker pool
let workerPoolInstance: RabbitMQWorkerPool | null = null;

export async function getRabbitMQWorkerPool(): Promise<RabbitMQWorkerPool> {
  if (!workerPoolInstance) {
    workerPoolInstance = new RabbitMQWorkerPool();
    await workerPoolInstance.initialize();
  }
  return workerPoolInstance;
}

// Graceful shutdown handlers
process.on('SIGTERM', async () => {
  console.log('[RabbitMQ-Workers] SIGTERM received, shutting down gracefully...');
  if (workerPoolInstance) {
    await workerPoolInstance.stopAll();
  }
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('[RabbitMQ-Workers] SIGINT received, shutting down gracefully...');
  if (workerPoolInstance) {
    await workerPoolInstance.stopAll();
  }
  process.exit(0);
});