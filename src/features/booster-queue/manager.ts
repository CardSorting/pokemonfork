import { db } from '../../db';
import { boosterJobs } from '../../db/schema/booster-jobs';
import { eq } from 'drizzle-orm';
import { generateCard } from './processing';

type Job = {
  id: number;
  userId: string;
  baseUrl: string;
};

const MAX_CONCURRENT_JOBS = 3;
const jobQueue: Job[] = [];
let activeJobs = 0;

async function processJob(job: Job) {
  activeJobs++;
  console.log(`[Worker] Processing job ${job.id}. Active jobs: ${activeJobs}`);
  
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
  } finally {
    activeJobs--;
    console.log(`[Worker] Job ${job.id} complete. Active jobs: ${activeJobs}`);
    checkQueue();
  }
}

function checkQueue() {
  console.log(`[Manager] Checking queue. Active: ${activeJobs}, Queued: ${jobQueue.length}`);
  if (activeJobs < MAX_CONCURRENT_JOBS && jobQueue.length > 0) {
    const jobToProcess = jobQueue.shift();
    if (jobToProcess) {
      console.log(`[Manager] Starting job ${jobToProcess.id}`);
      processJob(jobToProcess);
    }
  }
}

export function addJobToQueue(job: Job) {
  console.log(`[Manager] Adding job ${job.id} to queue.`);
  jobQueue.push(job);
  checkQueue();
}

// Start the manager loop
setInterval(checkQueue, 5000); // Check every 5 seconds to be safe

console.log('[Manager] Local Booster Job Manager initialized.');
