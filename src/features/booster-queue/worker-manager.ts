/**
 * Simplified Worker Manager
 * Uses in-memory workers for job processing
 */

import { getMemoryWorkerPool } from './memory-worker';

let workerPoolStarted = false;

async function startWorkerPool() {
  if (workerPoolStarted) {
    console.log('[WorkerManager] Memory worker pool already started');
    return;
  }

  console.log('[WorkerManager] 🚀 Starting memory worker pool...');
  
  try {
    const workerPool = getMemoryWorkerPool();
    console.log('[WorkerManager] Got worker pool instance');
    
    await workerPool.startAll();
    console.log('[WorkerManager] Worker pool startAll completed');
    
    workerPoolStarted = true;
    console.log('[WorkerManager] ✅ Memory worker pool started successfully');
    
    // Log worker status after starting
    const status = workerPool.getStatus();
    console.log('[WorkerManager] Worker status after start:', status);
    
  } catch (error) {
    console.error('[WorkerManager] ❌ Failed to start worker pool:', error);
    workerPoolStarted = false;
    
    // Retry in production
    if (process.env.NODE_ENV === 'production') {
      console.log('[WorkerManager] Will retry in 5 seconds...');
      setTimeout(() => startWorkerPool(), 5000);
    }
  }
}

async function stopWorkerPool() {
  console.log('[WorkerManager] 🛑 Stopping memory worker pool...');
  
  try {
    const workerPool = getMemoryWorkerPool();
    await workerPool.stopAll();
    
    workerPoolStarted = false;
    console.log('[WorkerManager] ✅ Memory worker pool stopped');
    
  } catch (error) {
    console.error('[WorkerManager] Error stopping worker pool:', error);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('[WorkerManager] SIGTERM received, shutting down gracefully...');
  await stopWorkerPool();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('[WorkerManager] SIGINT received, shutting down gracefully...');
  await stopWorkerPool();
  process.exit(0);
});

// Export functions for external control
export async function startWorkerProcess() {
  if (process.env.DISABLE_BOOSTER_WORKER === 'true') {
    console.log('[WorkerManager] Booster workers disabled by environment variable');
    return;
  }
  
  await startWorkerPool();
}

export async function stopWorkerProcess() {
  await stopWorkerPool();
}

export function isWorkerRunning() {
  return workerPoolStarted;
}

export async function getWorkerStatus() {
  try {
    const workerPool = getMemoryWorkerPool();
    return workerPool.getStatus();
  } catch (error) {
    return { 
      isRunning: false, 
      error: error instanceof Error ? error.message : 'Unknown error',
      note: 'Memory queue processing'
    };
  }
}
