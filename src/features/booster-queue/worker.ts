import 'dotenv/config';
import { redis, BOOSTER_QUEUE_KEY } from './redis';
import { generateCard } from './processing';
import { db } from '../../db';
import { boosterJobs } from '../../db/schema/booster-jobs';
import { eq } from 'drizzle-orm';
import type { Job } from './manager';

async function processJob(job: Job) {
  console.log(`[Worker] Processing job ${job.id}.`);
  try {
    const result = await generateCard(job.id, job.userId, job.baseUrl);
    await db.update(boosterJobs)
      .set({ status: 'complete', result, updatedAt: new Date() })
      .where(eq(boosterJobs.id, job.id));
    console.log(`[Worker] Finished job ${job.id}.`);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error(`[Worker] Failed job ${job.id}:`, errorMessage);
    await db.update(boosterJobs)
      .set({ status: 'failed', error: errorMessage, updatedAt: new Date() })
      .where(eq(boosterJobs.id, job.id));
  }
}

async function startWorker() {
  console.log('[Worker] Starting...');
  while (true) {
    try {
      const result = await redis.brpop(BOOSTER_QUEUE_KEY, 0);
      if (result) {
        const job: Job = JSON.parse(result[1]);
        await processJob(job);
      }
    } catch (error) {
      console.error('[Worker] Error fetching job from queue:', error);
      // Wait a bit before trying again to avoid spamming logs
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
}

startWorker();
