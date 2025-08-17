const amqpUrl = process.env.AMQP_URL || '';

if (!amqpUrl) {
  console.warn('⚠️  AMQP_URL is not set - RabbitMQ features will be disabled in development');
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

// Dynamic channel pool sizing based on service type
const getOptimalChannelPoolSize = (): number => {
  const envSize = process.env.RABBITMQ_CHANNEL_POOL_SIZE;
  if (envSize) return parseInt(envSize);
  
  const amqpUrl = process.env.AMQP_URL || '';
  if (amqpUrl.includes('cloudamqp.com')) {
    return 2; // CloudAMQP has stricter limits, use smaller pool
  } else if (amqpUrl.includes('amazonaws.com')) {
    return 3; // AWS managed service, moderate pool
  }
  return 5; // Default for self-hosted or other services
};

let channelPool: ChannelPool = {
  channels: [],
  currentIndex: 0,
  maxChannels: getOptimalChannelPoolSize()
};

async function loadAmqp(): Promise<any> {
  // Use dynamic import to avoid type conflicts between Promise and callback APIs
  const mod = await import('amqplib');
  return mod as any;
}

export async function getConnection(): Promise<any> {
  if (!connection) {
    if (!amqpUrl) {
      throw new Error('AMQP_URL is not configured - RabbitMQ connection cannot be established');
    }
    
    const amqp = await loadAmqp();
    
    console.log('[AMQP] Attempting to connect to RabbitMQ...');
    console.log('[AMQP] URL format:', amqpUrl.replace(/:\/\/[^@]+@/, '://***:***@')); // Hide credentials
    
    const maxRetries = 3;
    let retryCount = 0;
    
    while (retryCount < maxRetries) {
      try {
        // Start with basic connection options
        const connectionOptions: any = {
          heartbeat: 30,
          connectionTimeout: 15000,
        };
        
        // Enhanced CloudAMQP compatibility optimizations
        const isCloudAMQP = amqpUrl.includes('cloudamqp.com');
        const isAWS = amqpUrl.includes('amazonaws.com');
        const isHostedService = isCloudAMQP || isAWS || amqpUrl.includes('amqp.eu-') || amqpUrl.includes('amqp.us-');
        
        if (isHostedService) {
          // CloudAMQP specific optimizations
          connectionOptions.frameMax = isCloudAMQP ? 0x800 : 0x1000; // 2KB for CloudAMQP, 4KB for others
          connectionOptions.channelMax = isCloudAMQP ? 50 : 100;     // Lower channel limit for CloudAMQP
          connectionOptions.heartbeat = 60;                          // Longer heartbeat for hosted services
          connectionOptions.connectionTimeout = 20000;               // Extended timeout for network latency
          
          // CloudAMQP has stricter memory and connection limits
          if (isCloudAMQP) {
            connectionOptions.maxMessageSize = 128 * 1024; // 128KB max message size
            console.log('[AMQP] 🌤️  CloudAMQP optimizations applied');
          }
        }
        
        console.log(`[AMQP] Connection attempt ${retryCount + 1}/${maxRetries}`);
        
        const connectionPromise = amqp.connect(amqpUrl, connectionOptions);
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Connection timeout after 15 seconds')), 15000)
        );
        
        connection = await Promise.race([connectionPromise, timeoutPromise]);
        console.log('[AMQP] ✅ Successfully connected to RabbitMQ');
        
        // Enhanced error handling
        connection.on('error', (err: unknown) => {
          console.error('[AMQP] ❌ Connection error:', err);
          connection = null;
          channel = null;
          channelPool.channels = [];
          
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
          channelPool.channels = [];
        });
        
        connection.on('blocked', (reason: string) => {
          console.warn('[AMQP] ⚠️  Connection blocked:', reason);
        });
        
        connection.on('unblocked', () => {
          console.log('[AMQP] ✅ Connection unblocked');
        });
        
        // Test the connection with a simple operation
        const testChannel = await connection.createChannel();
        await testChannel.checkQueue('amq.direct'); // Built-in exchange exists on all RabbitMQ instances
        await testChannel.close();
        console.log('[AMQP] ✅ Connection verified');
        
        break; // Success, exit retry loop
        
      } catch (error) {
        retryCount++;
        console.error(`[AMQP] ❌ Connection attempt ${retryCount} failed:`, error);
        
        if (retryCount >= maxRetries) {
          console.error('[AMQP] ❌ All connection attempts failed. Check your AMQP_URL and RabbitMQ server.');
          console.error('[AMQP] Common issues:');
          console.error('  - Incorrect credentials in AMQP_URL');
          console.error('  - RabbitMQ server not running or unreachable');
          console.error('  - Network connectivity issues');
          console.error('  - CloudAMQP instance limits or maintenance');
          connection = null;
          throw error;
        }
        
        // Wait before retry with exponential backoff
        const delay = Math.min(1000 * Math.pow(2, retryCount - 1), 5000);
        console.log(`[AMQP] Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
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
    
    try {
      // Create exchanges
      await channel.assertExchange('booster.work', 'topic', {
        durable: true,
        autoDelete: false
      });

      await channel.assertExchange('booster.results', 'topic', {
        durable: true,
        autoDelete: false
      });

      await channel.assertExchange('booster.dlx', 'topic', {
        durable: true,
        autoDelete: false
      });
      console.log('[AMQP] ✅ Dead Letter Exchange created');

      await channel.assertExchange('booster.stream', 'topic', {
        durable: true,
        autoDelete: false
      });
      
      // Check RabbitMQ version support for advanced features
      const isCloudAMQP = amqpUrl.includes('cloudamqp.com');
      const supportsQuorum = isCloudAMQP ? false : await checkQuorumSupport(channel); // CloudAMQP often doesn't support quorum
      const supportsStreams = isCloudAMQP ? false : await checkStreamSupport(channel); // CloudAMQP doesn't support streams
      
      console.log(`[AMQP] Feature support - Quorum: ${supportsQuorum}, Streams: ${supportsStreams}${isCloudAMQP ? ' (CloudAMQP detected - using classic queues)' : ''}`);
      
      const workQueues = [
        { 
          name: QUEUES.BOOSTER_JOBS, 
          routingKey: 'job.submit', 
          type: supportsQuorum ? 'quorum' : 'classic',
          lazy: false 
        },
        { 
          name: QUEUES.SUBTASK_NAMES, 
          routingKey: 'subtask.name', 
          type: supportsQuorum ? 'quorum' : 'classic',
          lazy: false 
        },
        { 
          name: QUEUES.SUBTASK_CARDS, 
          routingKey: 'subtask.card', 
          type: supportsQuorum ? 'quorum' : 'classic',
          lazy: true
        },
        { 
          name: QUEUES.SUBTASK_IMAGES, 
          routingKey: 'subtask.image', 
          type: supportsQuorum ? 'quorum' : 'classic',
          lazy: true
        }
      ];
      
      for (const queue of workQueues) {
        const queueArgs: Record<string, any> = {};
        
        // CloudAMQP-optimized queue configuration
        if (isCloudAMQP) {
          // Conservative settings for CloudAMQP
          queueArgs['x-max-priority'] = 5;           // Lower priority levels for CloudAMQP
          queueArgs['x-message-ttl'] = 300000;       // 5 minutes TTL (shorter for CloudAMQP)
          queueArgs['x-max-length'] = 1000;          // Limit queue size for CloudAMQP
          // Skip DLX for CloudAMQP as it may not be supported on all plans
        } else {
          // Full feature set for other providers
          queueArgs['x-max-priority'] = 10;
          queueArgs['x-message-ttl'] = 600000;
          queueArgs['x-dead-letter-exchange'] = 'booster.dlx';
          queueArgs['x-dead-letter-routing-key'] = `failed.${queue.name}`;
        }

        // Add quorum-specific features if supported
        if (queue.type === 'quorum' && supportsQuorum) {
          queueArgs['x-queue-type'] = 'quorum';
          queueArgs['x-max-in-memory-length'] = isCloudAMQP ? 500 : 1000;
          queueArgs['x-max-in-memory-bytes'] = isCloudAMQP ? 5242880 : 10485760; // 5MB for CloudAMQP, 10MB for others
        }

        // Add lazy queue mode if supported and not CloudAMQP
        if (queue.lazy && !isCloudAMQP) {
          try {
            queueArgs['x-queue-mode'] = 'lazy';
          } catch (error) {
            console.warn(`[AMQP] Lazy queues not supported, using regular mode for ${queue.name}`);
          }
        }

        await channel.assertQueue(queue.name, {
          durable: true,
          arguments: queueArgs
        });

        await channel.bindQueue(queue.name, 'booster.work', queue.routingKey);
      }

      // Dead Letter Queue (only if not CloudAMQP)
      if (!isCloudAMQP) {
        const dlxArgs: Record<string, any> = {
          'x-message-ttl': 86400000,
          'x-max-length': 10000
        };
        
        if (supportsQuorum) {
          dlxArgs['x-queue-type'] = 'quorum';
        }

        await channel.assertQueue('booster.failed', {
          durable: true,
          arguments: dlxArgs
        });
        await channel.bindQueue('booster.failed', 'booster.dlx', 'failed.*');
      }

      // Results queue with CloudAMQP optimizations
      const resultsArgs: Record<string, any> = {};
      
      if (isCloudAMQP) {
        resultsArgs['x-message-ttl'] = 1800000;      // 30 minutes for CloudAMQP
        resultsArgs['x-max-length'] = 500;           // Smaller queue for CloudAMQP
      } else {
        resultsArgs['x-message-ttl'] = 3600000;      // 1 hour for other services
        if (supportsQuorum) {
          resultsArgs['x-queue-type'] = 'quorum';
          resultsArgs['x-max-in-memory-length'] = 500;
        }
      }

      await channel.assertQueue(QUEUES.RESULTS, {
        durable: true,
        arguments: resultsArgs
      });
      await channel.bindQueue(QUEUES.RESULTS, 'booster.results', 'job.*');

      // Metrics queue with CloudAMQP optimizations
      if (supportsStreams && !isCloudAMQP) {
        await channel.assertQueue('booster.metrics.stream', {
          durable: true,
          arguments: {
            'x-queue-type': 'stream',
            'x-max-age': '7D',
            'x-stream-max-segment-size-bytes': 500000000
          }
        });
      } else {
        console.log(`[AMQP] ${isCloudAMQP ? 'CloudAMQP detected' : 'Streams not supported'}, using regular queue for metrics`);
        const metricsArgs: Record<string, any> = {};
        
        if (isCloudAMQP) {
          metricsArgs['x-message-ttl'] = 43200000;   // 12 hours for CloudAMQP
          metricsArgs['x-max-length'] = 10000;       // Smaller queue for CloudAMQP
        } else {
          metricsArgs['x-message-ttl'] = 86400000;   // 24 hours for others
          metricsArgs['x-max-length'] = 100000;
        }
        
        await channel.assertQueue('booster.metrics.stream', {
          durable: true,
          arguments: metricsArgs
        });
      }
      await channel.bindQueue('booster.metrics.stream', 'booster.stream', 'metrics.*');
      
      const features = [];
      if (supportsQuorum) features.push('Quorum Queues');
      if (supportsStreams) features.push('Streams');
      features.push('DLX', 'Publisher Confirms');
      
      console.log(`[AMQP] ✅ RabbitMQ configured with: ${features.join(', ')}`);
      
    } catch (error) {
      console.error('[AMQP] Error setting up advanced features, falling back to basic configuration:', error);
      await setupBasicQueues(channel);
    }
  }
  return channel;
}

// Check if quorum queues are supported
async function checkQuorumSupport(channel: any): Promise<boolean> {
  try {
    const testQueueName = `test_quorum_${Date.now()}`;
    await channel.assertQueue(testQueueName, {
      durable: true,
      arguments: { 'x-queue-type': 'quorum' }
    });
    await channel.deleteQueue(testQueueName);
    return true;
  } catch (error) {
    console.log('[AMQP] Quorum queues not supported, using classic queues');
    return false;
  }
}

// Check if streams are supported
async function checkStreamSupport(channel: any): Promise<boolean> {
  try {
    const testStreamName = `test_stream_${Date.now()}`;
    await channel.assertQueue(testStreamName, {
      durable: true,
      arguments: { 'x-queue-type': 'stream' }
    });
    await channel.deleteQueue(testStreamName);
    return true;
  } catch (error) {
    console.log('[AMQP] Streams not supported, using classic queues for metrics');
    return false;
  }
}

// Fallback to basic queue setup
async function setupBasicQueues(channel: any): Promise<void> {
  console.log('[AMQP] Setting up basic queue configuration...');
  
  const queues = [
    QUEUES.BOOSTER_JOBS,
    QUEUES.SUBTASK_NAMES,
    QUEUES.SUBTASK_CARDS,
    QUEUES.SUBTASK_IMAGES,
    QUEUES.RESULTS,
    'booster.failed',
    'booster.metrics.stream'
  ];

  for (const queueName of queues) {
    await channel.assertQueue(queueName, {
      durable: true,
      arguments: {
        'x-message-ttl': 600000,
        'x-max-priority': 10
      }
    });
  }

  // Basic bindings
  await channel.bindQueue(QUEUES.BOOSTER_JOBS, 'booster.work', 'job.submit');
  await channel.bindQueue(QUEUES.SUBTASK_NAMES, 'booster.work', 'subtask.name');
  await channel.bindQueue(QUEUES.SUBTASK_CARDS, 'booster.work', 'subtask.card');
  await channel.bindQueue(QUEUES.SUBTASK_IMAGES, 'booster.work', 'subtask.image');
  await channel.bindQueue(QUEUES.RESULTS, 'booster.results', 'job.*');
  await channel.bindQueue('booster.failed', 'booster.dlx', 'failed.*');
  await channel.bindQueue('booster.metrics.stream', 'booster.stream', 'metrics.*');
  
  console.log('[AMQP] ✅ Basic queue configuration complete');
}

// Get a channel from the pool (round-robin)
export async function getPooledChannel(): Promise<any> {
  if (channelPool.channels.length === 0) {
    // Initialize pool
    const conn = await getConnection();
    const isCloudAMQP = (process.env.AMQP_URL || '').includes('cloudamqp.com');
    
    for (let i = 0; i < channelPool.maxChannels; i++) {
      const pooledChannel = await conn.createChannel();
      await pooledChannel.confirmSelect();
      
      // CloudAMQP-optimized prefetch settings
      const prefetchCount = isCloudAMQP ? 1 : 2; // Lower prefetch for CloudAMQP
      await pooledChannel.prefetch(prefetchCount, false);
      
      channelPool.channels.push(pooledChannel);
    }
    console.log(`[AMQP] ✅ Channel pool initialized with ${channelPool.maxChannels} channels${isCloudAMQP ? ' (CloudAMQP optimized)' : ''}`);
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
  // No prefetch limit for streams (use default)
  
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
