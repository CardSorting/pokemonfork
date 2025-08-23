import {
  type AnimationJob,
  type AnimationQueueStats,
  getAnimationPgBossQueue,
} from './animation-queue';

export async function addAnimationJobToQueue(
  job: AnimationJob,
): Promise<boolean> {
  console.log(
    `[AnimationManager] Adding new animation job ${job.id} to pg-boss queue system.`,
  );

  try {
    const queue = getAnimationPgBossQueue();
    const success = await queue.addJob(job);

    if (success) {
      console.log(
        `[AnimationManager] ✅ Animation job ${job.id} added to pg-boss queue.`,
      );
      return true;
    } else {
      console.warn(
        `[AnimationManager] ⚠️  Animation job ${job.id} submission failed.`,
      );
      return false;
    }
  } catch (error) {
    console.error(
      `[AnimationManager] ❌ Failed to add animation job ${job.id} to pg-boss queue:`,
      error,
    );
    return false;
  }
}

export async function getAnimationQueueStats(): Promise<AnimationQueueStats> {
  try {
    const queue = getAnimationPgBossQueue();
    return await queue.getStats();
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    console.error(
      '[AnimationManager] Failed to get animation queue stats:',
      errorMessage,
    );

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

export async function isAnimationQueueHealthy(): Promise<boolean> {
  try {
    const queue = getAnimationPgBossQueue();
    return queue.isHealthy();
  } catch {
    return false;
  }
}

// Health check with retry logic
export async function ensureAnimationQueueHealth(
  maxRetries = 3,
): Promise<boolean> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const isHealthy = await isAnimationQueueHealthy();
      if (isHealthy) {
        if (attempt > 1) {
          console.log(
            `[AnimationManager] Animation queue health restored on attempt ${attempt}.`,
          );
        }
        return true;
      }
    } catch (error) {
      console.warn(
        `[AnimationManager] Animation queue health check failed on attempt ${attempt}:`,
        error,
      );
    }

    if (attempt < maxRetries) {
      const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
      console.log(
        `[AnimationManager] Retrying animation queue health check in ${delay}ms...`,
      );
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  console.error(
    `[AnimationManager] Animation queue health could not be restored after ${maxRetries} attempts.`,
  );
  return false;
}

console.log('[AnimationManager] Animation Queue Job Manager initialized.');
