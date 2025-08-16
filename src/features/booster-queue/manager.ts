import { getChannel, BOOSTER_QUEUE_NAME, getConnection } from './amqp';

export type Job = {
  id: number;
  userId: string;
  baseUrl: string;
};

export type QueueStats = {
  isHealthy: boolean;
  messageCount?: number;
  consumerCount?: number;
  lastError?: string;
};

export async function addJobToQueue(job: Job): Promise<boolean> {
  console.log(`[Manager] Adding new job ${job.id} to queue.`);
  
  try {
    const channel = await getChannel();
    const message = Buffer.from(JSON.stringify({
      ...job,
      timestamp: new Date().toISOString(),
      priority: 5 // Default priority
    }));
    
    // Send message to the queue with options for reliability
    const success = channel.sendToQueue(BOOSTER_QUEUE_NAME, message, { 
      persistent: true,
      deliveryMode: 2, // Make message persistent
      timestamp: Date.now()
    });
    
    if (success) {
      console.log(`[Manager] ✅ Job ${job.id} added to RabbitMQ queue successfully.`);
      return true;
    } else {
      console.warn(`[Manager] ⚠️  Job ${job.id} queue is full, message buffered.`);
      return false;
    }
  } catch (error) {
    console.error(`[Manager] ❌ Failed to add job ${job.id} to queue:`, error);
    return false;
  }
}

export async function getQueueStats(): Promise<QueueStats> {
  try {
    const channel = await getChannel();
    const queueInfo = await channel.checkQueue(BOOSTER_QUEUE_NAME);
    
    return {
      isHealthy: true,
      messageCount: queueInfo.messageCount,
      consumerCount: queueInfo.consumerCount
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('[Manager] Failed to get queue stats:', errorMessage);
    
    return {
      isHealthy: false,
      lastError: errorMessage
    };
  }
}

export async function purgeQueue(): Promise<number> {
  try {
    const channel = await getChannel();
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

console.log('[Manager] Enhanced RabbitMQ Job Manager initialized.');
