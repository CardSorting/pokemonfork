import { db } from '../../db';
import { boosterJobs } from '../../db/schema/booster-jobs';
import { eq } from 'drizzle-orm';
import { generateCard } from './processing';

type Job = {
  id: number;
  userId: string;
  baseUrl: string;
  priority: number;
  retries: number;
  addedAt: number; // Keep track of when the job was added for priority aging
};

const MAX_CONCURRENT_JOBS = 3;
const JOB_TIMEOUT = 90000; // 90 seconds
const MAX_RETRIES = 3;
const PRIORITY_AGING_THRESHOLD = 60000; // 1 minute
const jobQueue: Job[] = [];
let activeJobs = 0;

async function processJob(job: Job) {
  activeJobs++;
  console.log(`[Worker] Processing job ${job.id}. Active jobs: ${activeJobs}, Retries left: ${job.retries}`);

  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Job timed out')), JOB_TIMEOUT)
  );

  try {
    const result = await Promise.race([
      generateCard(job.id, job.userId, job.baseUrl),
      timeoutPromise
    ]);

    await db.update(boosterJobs)
      .set({ status: 'complete', result, updatedAt: new Date() })
      .where(eq(boosterJobs.id, job.id));

    console.log(`[Worker] Finished job ${job.id}.`);

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error(`[Worker] Failed job ${job.id}:`, errorMessage);

    if (job.retries > 0) {
      console.log(`[Worker] Retrying job ${job.id}. Retries left: ${job.retries - 1}`);
      addJobToQueue({ ...job, retries: job.retries - 1, priority: job.priority - 1 }); // Increase priority for retry
    } else {
      console.error(`[Worker] Job ${job.id} failed after max retries.`);
      await db.update(boosterJobs)
        .set({ status: 'failed', error: `Failed after ${MAX_RETRIES} retries: ${errorMessage}`, updatedAt: new Date() })
        .where(eq(boosterJobs.id, job.id));
    }
  } finally {
    activeJobs--;
    console.log(`[Worker] Job ${job.id} complete. Active jobs: ${activeJobs}`);
    checkQueue();
  }
}

function applyPriorityAging() {
  const now = Date.now();
  let changed = false;
  jobQueue.forEach(job => {
    if (now - job.addedAt > PRIORITY_AGING_THRESHOLD) {
      job.priority = Math.max(0, job.priority - 1); // Increase priority, ensuring it doesn't go below 0
      job.addedAt = now; // Reset the timer for the next aging cycle
      changed = true;
      console.log(`[Manager] Priority aging applied to job ${job.id}. New priority: ${job.priority}`);
    }
  });

  // Re-sort the queue only if any priorities were changed
  if (changed) {
    jobQueue.sort((a, b) => a.priority - b.priority);
  }
}

function checkQueue() {
  console.log(`[Manager] Checking queue. Active: ${activeJobs}, Queued: ${jobQueue.length}`);
  if (activeJobs < MAX_CONCURRENT_JOBS && jobQueue.length > 0) {
    // The queue is already sorted, so we can just take the first job
    const jobToProcess = jobQueue.shift();
    if (jobToProcess) {
      console.log(`[Manager] Starting job ${jobToProcess.id} with priority ${jobToProcess.priority}`);
      processJob(jobToProcess);
    }
  }
}

export function addJobToQueue(job: Job, isRetry = false) {
  if (!isRetry) {
    console.log(`[Manager] Adding new job ${job.id} with priority ${job.priority} to queue.`);
  }
  
  // Insert job into the queue while maintaining sorted order by priority
  const index = jobQueue.findIndex(j => j.priority > job.priority);
  if (index === -1) {
    jobQueue.push(job); // If no job has lower priority, add to the end
  } else {
    jobQueue.splice(index, 0, job); // Otherwise, insert at the correct position
  }
  
  checkQueue();
}

// Start the manager loop
setInterval(() => {
  applyPriorityAging();
  checkQueue();
}, 5000); // Check every 5 seconds

console.log('[Manager] Local Booster Job Manager initialized.');
