/**
 * Special Animation Worker Manager
 * Uses pg-boss for special collection card animation processing
 */

import PgBoss from 'pg-boss';
import {
  getSpecialAnimationWorker,
  initSpecialAnimationWorker,
  stopSpecialAnimationWorker,
} from './init';

let specialAnimationWorkerStarted = false;
let bossInstance: PgBoss | null = null;

async function getBossInstance(): Promise<PgBoss> {
  if (!bossInstance) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is not set');
    }

    console.log(
      '[SpecialAnimationWorkerManager] Creating new pg-boss instance...',
    );
    bossInstance = new PgBoss(connectionString);
    await bossInstance.start();
    console.log('[SpecialAnimationWorkerManager] pg-boss instance started');
  }
  return bossInstance;
}

async function startSpecialAnimationWorkerPool() {
  if (specialAnimationWorkerStarted) {
    console.log(
      '[SpecialAnimationWorkerManager] Special animation worker already started',
    );
    return;
  }

  console.log(
    '[SpecialAnimationWorkerManager] 🚀 Starting special animation worker...',
  );

  try {
    const boss = await getBossInstance();
    await initSpecialAnimationWorker(boss);

    specialAnimationWorkerStarted = true;
    console.log(
      '[SpecialAnimationWorkerManager] ✅ Special animation worker started successfully',
    );
  } catch (error) {
    console.error(
      '[SpecialAnimationWorkerManager] ❌ Failed to start special animation worker:',
      error,
    );
    specialAnimationWorkerStarted = false;

    // Retry in production
    if (process.env.NODE_ENV === 'production') {
      console.log(
        '[SpecialAnimationWorkerManager] Will retry special animation worker in 10 seconds...',
      );
      setTimeout(() => startSpecialAnimationWorkerPool(), 10000);
    }
  }
}

async function stopSpecialAnimationWorkerPool() {
  console.log(
    '[SpecialAnimationWorkerManager] 🛑 Stopping special animation worker...',
  );

  try {
    await stopSpecialAnimationWorker();

    if (bossInstance) {
      await bossInstance.stop();
      bossInstance = null;
    }

    specialAnimationWorkerStarted = false;
    console.log(
      '[SpecialAnimationWorkerManager] ✅ Special animation worker stopped',
    );
  } catch (error) {
    console.error(
      '[SpecialAnimationWorkerManager] Error stopping special animation worker:',
      error,
    );
  }
}

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log(
    '[SpecialAnimationWorkerManager] SIGTERM received, shutting down special animation worker gracefully...',
  );
  await stopSpecialAnimationWorkerPool();
});

process.on('SIGINT', async () => {
  console.log(
    '[SpecialAnimationWorkerManager] SIGINT received, shutting down special animation worker gracefully...',
  );
  await stopSpecialAnimationWorkerPool();
});

// Export functions for external control
export async function startSpecialAnimationWorkerProcess() {
  if (process.env.DISABLE_SPECIAL_ANIMATION_WORKER === 'true') {
    console.log(
      '[SpecialAnimationWorkerManager] Special animation worker disabled by environment variable',
    );
    return;
  }

  await startSpecialAnimationWorkerPool();
}

export async function stopSpecialAnimationWorkerProcess() {
  await stopSpecialAnimationWorkerPool();
}

export function isSpecialAnimationWorkerRunning() {
  return specialAnimationWorkerStarted;
}

export async function getSpecialAnimationWorkerStatus() {
  try {
    const worker = getSpecialAnimationWorker();
    return {
      isRunning: specialAnimationWorkerStarted,
      worker: worker ? 'Active' : 'Inactive',
      note: 'Special collection card animation processing',
    };
  } catch (error) {
    return {
      isRunning: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      note: 'Special collection card animation processing',
    };
  }
}
