import { type Job, type QueueStats, getPgBossQueue } from './pg-boss-queue';

export async function addJobToQueue(job: Job): Promise<boolean> {
  console.log(`[Manager] Adding new job ${job.id} to pg-boss queue system.`);

  try {
    const queue = getPgBossQueue();
    const success = await queue.addJob(job);

    if (success) {
      console.log(`[Manager] ✅ Job ${job.id} added to pg-boss queue.`);
      return true;
    } else {
      console.warn(`[Manager] ⚠️  Job ${job.id} submission failed.`);
      return false;
    }
  } catch (error) {
    console.error(
      `[Manager] ❌ Failed to add job ${job.id} to pg-boss queue:`,
      error,
    );
    return false;
  }
}

export async function getQueueStats(): Promise<QueueStats> {
  try {
    const queue = getPgBossQueue();
    return await queue.getStats();
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    console.error('[Manager] Failed to get queue stats:', errorMessage);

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

export async function purgeQueue(): Promise<number> {
  try {
    const queue = getPgBossQueue();
    const count = await queue.purge();
    console.log(`[Manager] Purged messages from queue.`);
    return count;
  } catch (error) {
    console.error('[Manager] Failed to purge queue:', error);
    throw error;
  }
}

export async function isQueueHealthy(): Promise<boolean> {
  try {
    const queue = getPgBossQueue();
    return queue.isHealthy();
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
      console.warn(
        `[Manager] Queue health check failed on attempt ${attempt}:`,
        error,
      );
    }

    if (attempt < maxRetries) {
      const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
      console.log(`[Manager] Retrying queue health check in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  console.error(
    `[Manager] Queue health could not be restored after ${maxRetries} attempts.`,
  );
  return false;
}

console.log('[Manager] Pg-Boss Queue Job Manager initialized.');
