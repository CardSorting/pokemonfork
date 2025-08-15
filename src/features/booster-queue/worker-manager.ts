/**
 * Worker Manager
 * Manages the lifecycle of the booster queue worker
 */

import type { Job } from './manager';
import type { Channel, ConsumeMessage } from 'amqplib';

let workerStarted = false;
let consumerTag: string | null = null;
let channelInstance: Channel | null = null;

async function processJob(job: Job) {
  console.log(`[Worker] Processing job ${job.id}.`);
  try {
    // Dynamically import to avoid loading database at module initialization
    const { generateCardSafe } = await import('./processing-safe');
    const result = await generateCardSafe(job.id, job.userId, job.baseUrl);
    if (result) {
      console.log(`[Worker] Finished job ${job.id}.`);
    } else {
      console.log(`[Worker] Job ${job.id} was handled by another worker.`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error(`[Worker] Failed job ${job.id}:`, errorMessage);
    // Error is already recorded in the database by generateCardSafe
  }
}

async function startWorker() {
  if (workerStarted) {
    console.log('[Worker] Already started, skipping initialization');
    return;
  }

  console.log('[Worker] Starting RabbitMQ consumer...');
  
  try {
    // Load AMQP lazily to avoid throwing if AMQP_URL is missing
    const amqpMod = await import('./amqp');
    const channel = await amqpMod.getChannel();
    channelInstance = channel;
    
    // Set prefetch to 1 to ensure fair work distribution
    await channel.prefetch(1);
    
    console.log('[Worker] Waiting for messages from RabbitMQ...');
    
    // Consume messages from the queue
    const result = await channel.consume(amqpMod.BOOSTER_QUEUE_NAME, async (msg: ConsumeMessage | null) => {
      if (msg && channelInstance) {
        try {
          const job: Job = JSON.parse(msg.content.toString());
          await processJob(job);
          
          // Acknowledge the message after successful processing
          channelInstance.ack(msg);
        } catch (error) {
          console.error('[Worker] Error processing message:', error);
          
          // Reject the message and requeue it for retry
          channelInstance.nack(msg, false, true);
        }
      }
    });
    
    consumerTag = result.consumerTag;
    workerStarted = true;
    console.log('[Worker] Successfully started with consumer tag:', consumerTag);
    
  } catch (error) {
    console.error('[Worker] Failed to start consumer:', error);
    workerStarted = false;
    
    // In production, we might want to retry after a delay
    if (process.env.NODE_ENV === 'production') {
      console.log('[Worker] Will retry in 5 seconds...');
      setTimeout(() => startWorker(), 5000);
    }
  }
}

async function stopWorker() {
  console.log('[Worker] Stopping...');
  
  if (channelInstance && consumerTag) {
    try {
      await channelInstance.cancel(consumerTag);
      console.log('[Worker] Consumer cancelled');
    } catch (error) {
      console.error('[Worker] Error cancelling consumer:', error);
    }
  }
  
  try {
    const amqpMod = await import('./amqp');
    await amqpMod.closeConnection();
  } catch {}
  workerStarted = false;
  consumerTag = null;
  channelInstance = null;
  
  console.log('[Worker] Stopped');
}

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('[Worker] SIGTERM received, shutting down gracefully...');
  await stopWorker();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('[Worker] SIGINT received, shutting down gracefully...');
  await stopWorker();
  process.exit(0);
});

// Export functions for external control
export async function startWorkerProcess() {
  if (process.env.DISABLE_BOOSTER_WORKER === 'true') {
    console.log('[Worker] Booster worker disabled by environment variable');
    return;
  }
  
  await startWorker();
}

export async function stopWorkerProcess() {
  await stopWorker();
}

export function isWorkerRunning() {
  return workerStarted;
}
