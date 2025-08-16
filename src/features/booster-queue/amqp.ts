const amqpUrl = process.env.AMQP_URL || '';

if (!amqpUrl) {
  throw new Error('AMQP_URL is not set in the environment variables');
}

// Simple queue names - let RabbitMQ handle routing via exchanges
export const QUEUES = {
  BOOSTER_JOBS: 'booster.jobs',
  SUBTASK_NAMES: 'booster.subtask.names',
  SUBTASK_CARDS: 'booster.subtask.cards', 
  SUBTASK_IMAGES: 'booster.subtask.images',
  RESULTS: 'booster.results'
} as const;

export const BOOSTER_QUEUE_NAME = QUEUES.BOOSTER_JOBS; // Backwards compatibility

let connection: any = null;
let channel: any = null;

// Connection pool for high-concurrency scenarios
interface ChannelPool {
  channels: any[];
  currentIndex: number;
  maxChannels: number;
}

let channelPool: ChannelPool = {
  channels: [],
  currentIndex: 0,
  maxChannels: parseInt(process.env.RABBITMQ_CHANNEL_POOL_SIZE || '5')
};

async function loadAmqp(): Promise<any> {
  // Use dynamic import to avoid type conflicts between Promise and callback APIs
  const mod = await import('amqplib');
  return mod as any;
}

export async function getConnection(): Promise<any> {
  if (!connection) {
    const amqp = await loadAmqp();
    
    console.log('[AMQP] Attempting to connect to RabbitMQ...');
    console.log('[AMQP] URL format:', amqpUrl.replace(/:\/\/[^@]+@/, '://***:***@')); // Hide credentials
    
    try {
      // Add connection timeout (10 seconds)
      const connectionPromise = amqp.connect(amqpUrl, {
        heartbeat: 30,
        connectionTimeout: 10000,
      });
      
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Connection timeout after 10 seconds')), 10000)
      );
      
      connection = await Promise.race([connectionPromise, timeoutPromise]);
      console.log('[AMQP] ✅ Successfully connected to RabbitMQ');
      
      // Enhanced error handling
      connection.on('error', (err: unknown) => {
        console.error('[AMQP] ❌ Connection error:', err);
        connection = null;
        channel = null;
        
        // Attempt reconnection after a delay
        setTimeout(() => {
          console.log('[AMQP] Attempting to reconnect...');
          getConnection().catch(console.error);
        }, 5000);
      });
      
      connection.on('close', () => {
        console.log('[AMQP] ⚠️  Connection closed');
        connection = null;
        channel = null;
      });
      
      connection.on('blocked', (reason: string) => {
        console.warn('[AMQP] ⚠️  Connection blocked:', reason);
      });
      
      connection.on('unblocked', () => {
        console.log('[AMQP] ✅ Connection unblocked');
      });
      
    } catch (error) {
      console.error('[AMQP] ❌ Connection failed:', error);
      console.error('[AMQP] Check your AMQP_URL format and RabbitMQ server status');
      connection = null;
      throw error;
    }
  }
  return connection;
}

export async function getChannel(): Promise<any> {
  if (!channel) {
    const conn = await getConnection();
    channel = await conn.createChannel();
    
    // Enable publisher confirms for delivery guarantees
    await channel.confirmSelect();
    console.log('[AMQP] ✅ Publisher confirms enabled');
    
    // Create work exchange for job distribution
    await channel.assertExchange('booster.work', 'topic', {
      durable: true,
      autoDelete: false
    });

    // Create results exchange for job completion
    await channel.assertExchange('booster.results', 'topic', {
      durable: true,
      autoDelete: false
    });

    // Create Dead Letter Exchange for failed messages
    await channel.assertExchange('booster.dlx', 'topic', {
      durable: true,
      autoDelete: false
    });
    console.log('[AMQP] ✅ Dead Letter Exchange created');

    // Create high-throughput stream for analytics/monitoring
    await channel.assertExchange('booster.stream', 'topic', {
      durable: true,
      autoDelete: false
    });
    
    // Assert work queues with advanced RabbitMQ optimizations
    const workQueues = [
      { 
        name: QUEUES.BOOSTER_JOBS, 
        routingKey: 'job.submit', 
        type: 'quorum',
        lazy: false 
      },
      { 
        name: QUEUES.SUBTASK_NAMES, 
        routingKey: 'subtask.name', 
        type: 'quorum',
        lazy: false 
      },
      { 
        name: QUEUES.SUBTASK_CARDS, 
        routingKey: 'subtask.card', 
        type: 'quorum',
        lazy: true  // Cards can be memory-optimized
      },
      { 
        name: QUEUES.SUBTASK_IMAGES, 
        routingKey: 'subtask.image', 
        type: 'quorum',
        lazy: true  // Images are large, use lazy queue
      }
    ];
    
    for (const queue of workQueues) {
      // Advanced queue configuration with native RabbitMQ features
      const queueArgs: Record<string, any> = {
        'x-queue-type': queue.type, // Use quorum queues for reliability
        'x-max-priority': 10, // Enable priority queues
        'x-message-ttl': 600000, // 10 minute TTL
        'x-dead-letter-exchange': 'booster.dlx', // DLX for failed messages
        'x-dead-letter-routing-key': `failed.${queue.name}`,
        'x-max-retries': 3, // Max retry attempts
        'x-overflow': 'reject-publish' // Prevent memory issues
      };

      // Add lazy queue mode for memory optimization
      if (queue.lazy) {
        queueArgs['x-queue-mode'] = 'lazy';
      }

      // Add memory limits for quorum queues
      if (queue.type === 'quorum') {
        queueArgs['x-max-in-memory-length'] = 1000;
        queueArgs['x-max-in-memory-bytes'] = 10485760; // 10MB
      }

      await channel.assertQueue(queue.name, {
        durable: true,
        arguments: queueArgs
      });

      // Bind to work exchange
      await channel.bindQueue(queue.name, 'booster.work', queue.routingKey);
    }

    // Dead Letter Queue for failed messages
    await channel.assertQueue('booster.failed', {
      durable: true,
      arguments: {
        'x-queue-type': 'quorum',
        'x-message-ttl': 86400000, // 24 hour TTL for failed messages
        'x-max-length': 10000 // Limit failed queue size
      }
    });
    await channel.bindQueue('booster.failed', 'booster.dlx', 'failed.*');

    // Results queue with quorum reliability
    await channel.assertQueue(QUEUES.RESULTS, {
      durable: true,
      arguments: {
        'x-queue-type': 'quorum',
        'x-message-ttl': 3600000, // 1 hour TTL for results
        'x-max-in-memory-length': 500
      }
    });
    await channel.bindQueue(QUEUES.RESULTS, 'booster.results', 'job.*');

    // High-throughput stream for real-time monitoring
    await channel.assertQueue('booster.metrics.stream', {
      durable: true,
      arguments: {
        'x-queue-type': 'stream',
        'x-max-age': '7D', // 7 day retention
        'x-stream-max-segment-size-bytes': 500000000 // 500MB segments
      }
    });
    await channel.bindQueue('booster.metrics.stream', 'booster.stream', 'metrics.*');
    
    console.log('[AMQP] ✅ RabbitMQ advanced features configured: DLX, Quorum Queues, Lazy Queues, Streams');
  }
  return channel;
}

// Get a channel from the pool (round-robin)
export async function getPooledChannel(): Promise<any> {
  if (channelPool.channels.length === 0) {
    // Initialize pool
    const conn = await getConnection();
    for (let i = 0; i < channelPool.maxChannels; i++) {
      const pooledChannel = await conn.createChannel();
      await pooledChannel.confirmSelect();
      
      // Set per-consumer prefetch (more granular than channel-level)
      await pooledChannel.basicQos(2, 0, false); // prefetchCount=2, global=false
      
      channelPool.channels.push(pooledChannel);
    }
    console.log(`[AMQP] ✅ Channel pool initialized with ${channelPool.maxChannels} channels`);
  }

  // Round-robin channel selection
  const selectedChannel = channelPool.channels[channelPool.currentIndex];
  channelPool.currentIndex = (channelPool.currentIndex + 1) % channelPool.maxChannels;
  
  return selectedChannel;
}

// Get a dedicated channel for streams (high-throughput)
export async function getStreamChannel(): Promise<any> {
  const conn = await getConnection();
  const streamChannel = await conn.createChannel();
  
  // Optimize for stream throughput
  await streamChannel.confirmSelect();
  await streamChannel.basicQos(0, 0, false); // No prefetch limit for streams
  
  return streamChannel;
}

export async function closeConnection(): Promise<void> {
  // Close pooled channels
  for (const pooledChannel of channelPool.channels) {
    try {
      await pooledChannel.close();
    } catch (error) {
      console.error('[AMQP] Error closing pooled channel:', error);
    }
  }
  channelPool.channels = [];
  channelPool.currentIndex = 0;

  if (channel) {
    await channel.close();
    channel = null;
  }
  if (connection) {
    await connection.close();
    connection = null;
  }
}
