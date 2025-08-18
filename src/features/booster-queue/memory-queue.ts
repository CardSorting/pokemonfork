import { EventEmitter } from 'events';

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

class MemoryQueue extends EventEmitter {
  private queue: Job[] = [];
  private isProcessing = false;
  private consumerCount = 0;
  private lastError: string | null = null;
  private maxRetries = 3;

  constructor() {
    super();
    this.setMaxListeners(100); // Allow many consumers
  }

  async addJob(job: Job): Promise<boolean> {
    try {
      const queueJob: Job = {
        ...job,
        timestamp: new Date(),
        retries: 0,
        priority: job.priority ?? 5
      };

      // Insert job in priority order (lower priority number = higher priority)
      const insertIndex = this.queue.findIndex(existing => 
        (existing.priority ?? 5) > (queueJob.priority ?? 5)
      );
      
      if (insertIndex === -1) {
        this.queue.push(queueJob);
      } else {
        this.queue.splice(insertIndex, 0, queueJob);
      }

      console.log(`[MemoryQueue] Job ${job.id} added to queue (priority: ${queueJob.priority}). Queue size: ${this.queue.length}`);
      
      // Emit event to wake up any waiting consumers
      this.emit('job-added', queueJob);
      
      return true;
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : 'Unknown error';
      console.error(`[MemoryQueue] Failed to add job ${job.id}:`, error);
      return false;
    }
  }

  async getNextJob(): Promise<Job | null> {
    if (this.queue.length === 0) {
      return null;
    }
    
    return this.queue.shift() || null;
  }

  async waitForJob(timeoutMs: number = 30000): Promise<Job | null> {
    const job = await this.getNextJob();
    if (job) {
      console.log(`[MemoryQueue] Found job immediately: ${job.id}`);
      return job;
    }

    console.log(`[MemoryQueue] No job available, waiting for job-added event (timeout: ${timeoutMs}ms)`);
    
    // Wait for a job to be added
    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        console.log(`[MemoryQueue] Timeout waiting for job, removing listener`);
        this.removeListener('job-added', onJobAdded);
        resolve(null);
      }, timeoutMs);

      const onJobAdded = async () => {
        console.log(`[MemoryQueue] job-added event received, getting next job`);
        clearTimeout(timeout);
        this.removeListener('job-added', onJobAdded);
        const nextJob = await this.getNextJob();
        console.log(`[MemoryQueue] Next job from event: ${nextJob?.id || 'null'}`);
        resolve(nextJob);
      };

      this.once('job-added', onJobAdded);
    });
  }

  async requeueJob(job: Job): Promise<boolean> {
    const retries = (job.retries ?? 0) + 1;
    
    if (retries > this.maxRetries) {
      console.warn(`[MemoryQueue] Job ${job.id} exceeded max retries (${this.maxRetries}), dropping`);
      return false;
    }

    const requeuedJob: Job = {
      ...job,
      retries,
      priority: Math.min((job.priority ?? 5) + 1, 10) // Reduce priority on retry
    };

    return this.addJob(requeuedJob);
  }

  getStats(): QueueStats {
    return {
      isHealthy: this.lastError === null,
      messageCount: this.queue.length,
      consumerCount: this.consumerCount,
      lastError: this.lastError || undefined,
      advanced_features: {
        quorum_queues: false,
        dead_letter_exchange: false,
        publisher_confirms: false,
        connection_pooling: false
      }
    };
  }

  async purge(): Promise<number> {
    const count = this.queue.length;
    this.queue = [];
    console.log(`[MemoryQueue] Purged ${count} jobs from queue`);
    return count;
  }

  isHealthy(): boolean {
    return this.lastError === null;
  }

  registerConsumer(): void {
    this.consumerCount++;
    console.log(`[MemoryQueue] Consumer registered. Total consumers: ${this.consumerCount}`);
  }

  unregisterConsumer(): void {
    this.consumerCount = Math.max(0, this.consumerCount - 1);
    console.log(`[MemoryQueue] Consumer unregistered. Total consumers: ${this.consumerCount}`);
  }

  clearError(): void {
    this.lastError = null;
  }

  setError(error: string): void {
    this.lastError = error;
  }

  getQueueSize(): number {
    return this.queue.length;
  }

  // Graceful shutdown
  async shutdown(): Promise<void> {
    console.log(`[MemoryQueue] Shutting down with ${this.queue.length} remaining jobs`);
    this.removeAllListeners();
  }
}

// Global singleton instance - ensure it's truly shared across all contexts
declare global {
  var __memoryQueueInstance: MemoryQueue | null;
  var __memoryQueueInstanceId: string | null;
}

export function getMemoryQueue(): MemoryQueue {
  if (!global.__memoryQueueInstance) {
    global.__memoryQueueInstance = new MemoryQueue();
    global.__memoryQueueInstanceId = `queue-${Date.now()}`;
    console.log(`[MemoryQueue] Initialized new memory queue instance (ID: ${global.__memoryQueueInstanceId})`);
  }
  console.log(`[MemoryQueue] Returning queue instance (ID: ${global.__memoryQueueInstanceId}), queue size: ${global.__memoryQueueInstance?.getQueueSize() || 0}`);
  return global.__memoryQueueInstance;
}

// Force reset the queue instance (for testing)
export function resetMemoryQueueInstance(): void {
  if (global.__memoryQueueInstance) {
    console.log(`[MemoryQueue] Resetting queue instance (ID: ${global.__memoryQueueInstanceId})`);
    global.__memoryQueueInstance = null;
    global.__memoryQueueInstanceId = null;
  }
}

export async function resetMemoryQueue(): Promise<void> {
  if (global.__memoryQueueInstance) {
    await global.__memoryQueueInstance.shutdown();
    global.__memoryQueueInstance = null;
    global.__memoryQueueInstanceId = null;
  }
}