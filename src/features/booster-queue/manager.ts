import { redis, BOOSTER_QUEUE_KEY } from './redis';

export type Job = {
  id: number;
  userId: string;
  baseUrl: string;
};

export async function addJobToQueue(job: Job) {
  console.log(`[Manager] Adding new job ${job.id} to queue.`);
  await redis.lpush(BOOSTER_QUEUE_KEY, JSON.stringify(job));
  console.log(`[Manager] Job ${job.id} added to Redis queue.`);
}

console.log('[Manager] Redis Job Manager initialized.');
