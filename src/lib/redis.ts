import Redis from 'ioredis';

// Redis client configuration
// Supports both local Redis and Fly.io Upstash Redis
// Upstash Redis URLs are automatically handled (supports both redis:// and rediss://)
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  enableReadyCheck: false,
  maxRetriesPerRequest: null,
  lazyConnect: true,
  // TLS is automatically handled by ioredis based on the URL protocol (rediss://)
});

redis.on('error', error => {
  console.error('Redis connection error:', error);
});

redis.on('connect', () => {
  console.log('Redis connected successfully');
});

export default redis;
