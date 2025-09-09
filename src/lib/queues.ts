import { Queue, Worker } from 'bullmq';
import redis from './redis';

// Queue names
export const QUEUE_NAMES = {
  IMAGE_GENERATION: 'image-generation',
  IMAGE_EDITING: 'image-editing',
} as const;

// Job types
export interface ImageGenerationJobData {
  prompt: string;
  userId?: string;
  sessionId?: string;
  jobId: string;
}

export interface ImageEditJobData {
  imageUrl: string;
  editPrompt: string;
  userId?: string;
  jobId: string;
}

// Job result types
export interface ImageGenerationJobResult {
  success: boolean;
  imageUrl?: string;
  error?: string;
  metadata?: {
    model: string;
    size: number;
    mimeType?: string;
  };
}

export interface ImageEditJobResult {
  success: boolean;
  editedImageUrl?: string;
  originalImageUrl?: string;
  error?: string;
}

// Create queues
export const imageGenerationQueue = new Queue<ImageGenerationJobData, ImageGenerationJobResult>(
  QUEUE_NAMES.IMAGE_GENERATION,
  {
    connection: redis,
    defaultJobOptions: {
      removeOnComplete: 10,
      removeOnFail: 5,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
    },
  }
);

export const imageEditQueue = new Queue<ImageEditJobData, ImageEditJobResult>(
  QUEUE_NAMES.IMAGE_EDITING,
  {
    connection: redis,
    defaultJobOptions: {
      removeOnComplete: 10,
      removeOnFail: 5,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
    },
  }
);

// Queue management functions
export async function addImageGenerationJob(data: ImageGenerationJobData) {
  return await imageGenerationQueue.add('generate-image', data, {
    jobId: data.jobId,
  });
}

export async function addImageEditJob(data: ImageEditJobData) {
  return await imageEditQueue.add('edit-image', data, {
    jobId: data.jobId,
  });
}

export async function getJobStatus(queueName: string, jobId: string) {
  const queue = queueName === QUEUE_NAMES.IMAGE_GENERATION ? imageGenerationQueue : imageEditQueue;
  const job = await queue.getJob(jobId);
  
  if (!job) {
    return null;
  }

  return {
    id: job.id,
    name: job.name,
    data: job.data,
    progress: job.progress,
    returnvalue: job.returnvalue,
    failedReason: job.failedReason,
    processedOn: job.processedOn,
    finishedOn: job.finishedOn,
    state: await job.getState(),
  };
}

export async function getQueueStats() {
  const [generationStats, editStats] = await Promise.all([
    imageGenerationQueue.getJobCounts(),
    imageEditQueue.getJobCounts(),
  ]);

  return {
    imageGeneration: generationStats,
    imageEditing: editStats,
  };
}

// Cleanup function
export async function closeQueues() {
  await Promise.all([
    imageGenerationQueue.close(),
    imageEditQueue.close(),
  ]);
}
