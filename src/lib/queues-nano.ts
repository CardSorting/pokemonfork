import { Job, Queue } from 'bullmq';
import { z } from 'zod';
import redis from './redis';

// Nano Composite Queue Schemas and Types

export const NanoCompositeJobDataSchema = z.object({
  jobId: z.string(),
  userId: z.string(),
  secondImageData: z.string(), // base64 encoded image data
  templateImageUrl: z.string(),
});

export const NanoCompositeJobResultSchema = z.object({
  success: z.boolean(),
  imageData: z.string().optional(),
  error: z.string().optional(),
});

export const NanoCompositeSaveJobDataSchema = z.object({
  jobId: z.string(),
  userId: z.string(),
  imageData: z.string(), // base64 image data
  cardName: z.string().optional(),
});

export const NanoCompositeSaveJobResultSchema = z.object({
  success: z.boolean(),
  card: z.any().optional(), // Card object from database
  imageUrl: z.string().optional(),
  error: z.string().optional(),
});

// Type definitions
export type NanoCompositeJobData = z.infer<typeof NanoCompositeJobDataSchema>;
export type NanoCompositeJobResult = z.infer<
  typeof NanoCompositeJobResultSchema
>;
export type NanoCompositeSaveJobData = z.infer<
  typeof NanoCompositeSaveJobDataSchema
>;
export type NanoCompositeSaveJobResult = z.infer<
  typeof NanoCompositeSaveJobResultSchema
>;

// Queue names
export const NANO_COMPOSITE_QUEUE = 'nano-composite';
export const NANO_COMPOSITE_SAVE_QUEUE = 'nano-composite-save';

// Queue instances with improved concurrency settings
let nanoCompositeQueue: Queue<
  NanoCompositeJobData,
  NanoCompositeJobResult
> | null = null;
let nanoCompositeSaveQueue: Queue<
  NanoCompositeSaveJobData,
  NanoCompositeSaveJobResult
> | null = null;

// Initialize queues
export function getNanoCompositeQueue(): Queue<
  NanoCompositeJobData,
  NanoCompositeJobResult
> {
  if (!nanoCompositeQueue) {
    nanoCompositeQueue = new Queue<
      NanoCompositeJobData,
      NanoCompositeJobResult
    >(NANO_COMPOSITE_QUEUE, {
      connection: redis,
      defaultJobOptions: {
        removeOnComplete: 50, // Keep last 50 completed jobs
        removeOnFail: 20, // Keep last 20 failed jobs
        attempts: 3, // Retry failed jobs 3 times
        backoff: {
          type: 'exponential',
          delay: 1000, // Start with 1 second
        },
      },
    });
  }
  return nanoCompositeQueue;
}

export function getNanoCompositeSaveQueue(): Queue<
  NanoCompositeSaveJobData,
  NanoCompositeSaveJobResult
> {
  if (!nanoCompositeSaveQueue) {
    nanoCompositeSaveQueue = new Queue<
      NanoCompositeSaveJobData,
      NanoCompositeSaveJobResult
    >(NANO_COMPOSITE_SAVE_QUEUE, {
      connection: redis,
      defaultJobOptions: {
        removeOnComplete: 50,
        removeOnFail: 20,
        attempts: 2,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      },
    });
  }
  return nanoCompositeSaveQueue;
}

// Queue management functions
export async function addNanoCompositeJob(
  data: NanoCompositeJobData,
): Promise<Job<NanoCompositeJobData, NanoCompositeJobResult>> {
  const queue = getNanoCompositeQueue();
  return await queue.add('composite', data, {
    priority: 1, // Higher priority for immediate processing
  });
}

export async function addNanoCompositeSaveJob(
  data: NanoCompositeSaveJobData,
): Promise<Job<NanoCompositeSaveJobData, NanoCompositeSaveJobResult>> {
  const queue = getNanoCompositeSaveQueue();
  return await queue.add('save', data, {
    priority: 2, // Higher priority for saves
  });
}

export async function getNanoCompositeJobStatus(
  jobId: string,
): Promise<Job<NanoCompositeJobData, NanoCompositeJobResult> | undefined> {
  const queue = getNanoCompositeQueue();
  return await queue.getJob(jobId);
}

export async function getNanoCompositeSaveJobStatus(
  jobId: string,
): Promise<
  Job<NanoCompositeSaveJobData, NanoCompositeSaveJobResult> | undefined
> {
  const queue = getNanoCompositeSaveQueue();
  return await queue.getJob(jobId);
}

// Queue stats
export async function getNanoCompositeQueueStats() {
  const queue = getNanoCompositeQueue();
  const [waiting, active, completed, failed, delayed] = await Promise.all([
    queue.getWaiting(),
    queue.getActive(),
    queue.getCompleted(),
    queue.getFailed(),
    queue.getDelayed(),
  ]);

  return {
    waiting: waiting.length,
    active: active.length,
    completed: completed.length,
    failed: failed.length,
    delayed: delayed.length,
    total:
      waiting.length +
      active.length +
      completed.length +
      failed.length +
      delayed.length,
  };
}

// Close all queues
export async function closeNanoQueues(): Promise<void> {
  const promises: Promise<void>[] = [];

  if (nanoCompositeQueue) {
    promises.push(nanoCompositeQueue.close());
  }

  if (nanoCompositeSaveQueue) {
    promises.push(nanoCompositeSaveQueue.close());
  }

  await Promise.all(promises);
  nanoCompositeQueue = null;
  nanoCompositeSaveQueue = null;
}
