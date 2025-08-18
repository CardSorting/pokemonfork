import { getPooledChannel, BOOSTER_QUEUE_NAME, getConnection } from './amqp';
import { getRabbitMQNativeManager, type RabbitMQJob } from './rabbitmq-native';

export type Job = {
  id: number;
  userId: string;
  baseUrl: string;
  priority?: number;
  type?: 'full_job' | 'subtask_name' | 'subtask_card' | 'subtask_image';
  metadata?: Record<string, any>;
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

export async function addJobToQueue(job: Job): Promise<boolean> {
  console.log(`[Manager] Adding new job ${job.id} to advanced RabbitMQ native queue system.`);
  
  try {
    // Use the advanced native manager with publisher confirms and DLX
    const nativeManager = await getRabbitMQNativeManager();
    
    const rabbitMQJob: Omit<RabbitMQJob, 'timestamp'> = {
      id: job.id,
      userId: job.userId,
      baseUrl: job.baseUrl,
      type: job.type || 'full_job',
      priority: job.priority || 5,
      metadata: {
        ...job.metadata,
        submittedVia: 'legacy-manager',
        legacyCompatibility: true
      }
    };
    
    // Submit using native manager with guaranteed delivery
    const success = await nativeManager.submitJob(rabbitMQJob);
    
    if (success) {
      console.log(`[Manager] ✅ Job ${job.id} added to Quorum Queue with publisher confirms and DLX protection.`);
      return true;
    } else {
      console.warn(`[Manager] ⚠️  Job ${job.id} submission failed through native manager.`);
      return false;
    }
  } catch (error) {
    console.error(`[Manager] ❌ Failed to add job ${job.id} to native queue:`, error);
    return false;
  }
}

export async function getQueueStats(): Promise<QueueStats> {
  try {
    // Use native manager for enhanced queue health information
    const nativeManager = await getRabbitMQNativeManager();
    const queueHealth = await nativeManager.getQueueHealth();
    
    // Calculate aggregate stats from all queues
    const totalMessages = queueHealth.queues.reduce((sum, q) => sum + q.messages, 0);
    const totalConsumers = queueHealth.queues.reduce((sum, q) => sum + q.consumers, 0);
    
    return {
      isHealthy: queueHealth.healthy,
      messageCount: totalMessages,
      consumerCount: totalConsumers,
      advanced_features: {
        quorum_queues: true,
        dead_letter_exchange: true,
        publisher_confirms: true,
        connection_pooling: true
      }
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('[Manager] Failed to get advanced queue stats:', errorMessage);
    
    return {
      isHealthy: false,
      lastError: errorMessage,
      advanced_features: {
        quorum_queues: false,
        dead_letter_exchange: false,
        publisher_confirms: false,
        connection_pooling: false
      }
    };
  }
}

export async function purgeQueue(): Promise<number> {
  try {
    const channel = await getPooledChannel();
    const result = await channel.purgeQueue(BOOSTER_QUEUE_NAME);
    console.log(`[Manager] Purged ${result.messageCount} messages from queue.`);
    return result.messageCount;
  } catch (error) {
    console.error('[Manager] Failed to purge queue:', error);
    throw error;
  }
}

export async function isQueueHealthy(): Promise<boolean> {
  try {
    const stats = await getQueueStats();
    return stats.isHealthy;
  } catch {
    return false;
  }
}

// Health check with retry logic
export async function ensureQueueHealth(maxRetries = 3): Promise<boolean> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const isHealthy = await isQueueHealthy();
      if (isHealthy) {
        if (attempt > 1) {
          console.log(`[Manager] Queue health restored on attempt ${attempt}.`);
        }
        return true;
      }
    } catch (error) {
      console.warn(`[Manager] Queue health check failed on attempt ${attempt}:`, error);
    }
    
    if (attempt < maxRetries) {
      const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
      console.log(`[Manager] Retrying queue health check in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  console.error(`[Manager] Queue health could not be restored after ${maxRetries} attempts.`);
  return false;
}

console.log('[Manager] RabbitMQ Native Job Manager initialized with Quorum Queues, DLX, Publisher Confirms.');
