import Redis from 'ioredis';

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
  throw new Error('REDIS_URL is not set in the environment variables');
}

export const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
});

redis.on('error', (err: Error) => console.error('[Redis] Error connecting', err));
redis.on('connect', () => console.log('[Redis] Connected'));

export const BOOSTER_QUEUE_KEY = 'booster:queue';
