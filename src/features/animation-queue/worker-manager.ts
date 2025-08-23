/**
 * Animation Worker Manager
 * Uses pg-boss workers for animation job processing
 */

import { getAnimationWorkerPool } from './animation-worker';

let animationWorkerPoolStarted = false;

async function startAnimationWorkerPool() {
  if (animationWorkerPoolStarted) {
    console.log(
      '[AnimationWorkerManager] Animation worker pool already started',
    );
    return;
  }

  console.log('[AnimationWorkerManager] 🚀 Starting animation worker pool...');

  try {
    const workerPool = getAnimationWorkerPool();
    console.log('[AnimationWorkerManager] Got animation worker pool instance');

    await workerPool.startAll();
    console.log(
      '[AnimationWorkerManager] Animation worker pool startAll completed',
    );

    animationWorkerPoolStarted = true;
    console.log(
      '[AnimationWorkerManager] ✅ Animation worker pool started successfully',
    );

    // Log worker status after starting
    const status = workerPool.getStatus();
    console.log(
      '[AnimationWorkerManager] Animation worker status after start:',
      status,
    );
  } catch (error) {
    console.error(
      '[AnimationWorkerManager] ❌ Failed to start animation worker pool:',
      error,
    );
    animationWorkerPoolStarted = false;

    // Retry in production
    if (process.env.NODE_ENV === 'production') {
      console.log(
        '[AnimationWorkerManager] Will retry animation workers in 5 seconds...',
      );
      setTimeout(() => startAnimationWorkerPool(), 5000);
    }
  }
}

async function stopAnimationWorkerPool() {
  console.log('[AnimationWorkerManager] 🛑 Stopping animation worker pool...');

  try {
    const workerPool = getAnimationWorkerPool();
    await workerPool.stopAll();

    animationWorkerPoolStarted = false;
    console.log('[AnimationWorkerManager] ✅ Animation worker pool stopped');
  } catch (error) {
    console.error(
      '[AnimationWorkerManager] Error stopping animation worker pool:',
      error,
    );
  }
}

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log(
    '[AnimationWorkerManager] SIGTERM received, shutting down animation workers gracefully...',
  );
  await stopAnimationWorkerPool();
});

process.on('SIGINT', async () => {
  console.log(
    '[AnimationWorkerManager] SIGINT received, shutting down animation workers gracefully...',
  );
  await stopAnimationWorkerPool();
});

// Export functions for external control
export async function startAnimationWorkerProcess() {
  if (process.env.DISABLE_ANIMATION_WORKER === 'true') {
    console.log(
      '[AnimationWorkerManager] Animation workers disabled by environment variable',
    );
    return;
  }

  await startAnimationWorkerPool();
}

export async function stopAnimationWorkerProcess() {
  await stopAnimationWorkerPool();
}

export function isAnimationWorkerRunning() {
  return animationWorkerPoolStarted;
}

export async function getAnimationWorkerStatus() {
  try {
    const workerPool = getAnimationWorkerPool();
    return workerPool.getStatus();
  } catch (error) {
    return {
      isRunning: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      note: 'Animation queue processing',
    };
  }
}
