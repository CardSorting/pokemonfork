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

// Global connection tracking to prevent multiple instances
const GLOBAL_CONNECTION_KEY = 'amqp_connection_singleton';
declare global {
  var __amqp_singleton: ConnectionState | undefined;
}

// Connection state management
interface ConnectionState {
  connection: any;
  channel: any;
  isConnecting: boolean;
  isReconnecting: boolean;
  lastConnectAttempt: number;
  consecutiveFailures: number;
  healthCheckInterval?: NodeJS.Timeout;
  instanceId: string;
}

// Use global singleton to prevent multiple connections across modules
let connectionState: ConnectionState = global.__amqp_singleton || {
  connection: null,
  channel: null,
  isConnecting: false,
  isReconnecting: false,
  lastConnectAttempt: 0,
  consecutiveFailures: 0,
  instanceId: `${process.pid}_${Date.now()}`
};

// Store in global to persist across imports
global.__amqp_singleton = connectionState;

// Connection configuration
const CONNECTION_CONFIG = {
  MAX_RETRIES: 5,
  INITIAL_RETRY_DELAY: 1000,
  MAX_RETRY_DELAY: 30000,
  HEALTH_CHECK_INTERVAL: 30000,
  CONNECTION_TIMEOUT: 15000,
  GRACEFUL_SHUTDOWN_TIMEOUT: 5000
};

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

// Exponential backoff retry delay calculation
function calculateRetryDelay(attemptNumber: number): number {
  const delay = CONNECTION_CONFIG.INITIAL_RETRY_DELAY * Math.pow(2, attemptNumber - 1);
  return Math.min(delay, CONNECTION_CONFIG.MAX_RETRY_DELAY);
}

// Setup connection event handlers for graceful error handling
function setupConnectionEventHandlers(connection: any): void {
  connection.on('error', async (err: unknown) => {
    console.error('[AMQP] ❌ Connection error:', err);
    await cleanupConnection();
    
    // Schedule reconnection with backoff
    if (!connectionState.isReconnecting) {
      scheduleReconnection();
    }
  });
  
  connection.on('close', async () => {
    console.log('[AMQP] ⚠️  Connection closed');
    await cleanupConnection();
    
    // Schedule reconnection if not intentionally closed
    if (!connectionState.isReconnecting) {
      scheduleReconnection();
    }
  });
  
  connection.on('blocked', (reason: string) => {
    console.warn('[AMQP] ⚠️  Connection blocked:', reason);
    console.warn('[AMQP] This may indicate resource constraints on the server');
  });
  
  connection.on('unblocked', () => {
    console.log('[AMQP] ✅ Connection unblocked');
  });
}

// Schedule automatic reconnection with exponential backoff
function scheduleReconnection(): void {
  if (connectionState.isReconnecting) {
    return;
  }
  
  connectionState.isReconnecting = true;
  const delay = calculateRetryDelay(connectionState.consecutiveFailures);
  
  console.log(`[AMQP] Scheduling reconnection in ${delay}ms...`);
  
  setTimeout(async () => {
    try {
      console.log('[AMQP] Attempting automatic reconnection...');
      await getConnection();
      connectionState.isReconnecting = false;
      console.log('[AMQP] ✅ Automatic reconnection successful');
    } catch (error) {
      connectionState.isReconnecting = false;
      console.error('[AMQP] ❌ Automatic reconnection failed:', error);
      
      // Schedule another attempt if we haven't exceeded max retries
      if (connectionState.consecutiveFailures < CONNECTION_CONFIG.MAX_RETRIES) {
        scheduleReconnection();
      } else {
        console.error('[AMQP] ❌ Max reconnection attempts reached. Manual intervention required.');
      }
    }
  }, delay);
}

// Clean up connection resources
async function cleanupConnection(): Promise<void> {
  // Stop health checks
  if (connectionState.healthCheckInterval) {
    clearInterval(connectionState.healthCheckInterval);
    connectionState.healthCheckInterval = undefined;
  }
  
  // Close pooled channels
  for (const pooledChannel of channelPool.channels) {
    try {
      if (pooledChannel && !pooledChannel.closed) {
        await pooledChannel.close();
      }
    } catch (error) {
      console.warn('[AMQP] Error closing pooled channel during cleanup:', error);
    }
  }
  channelPool.channels = [];
  channelPool.currentIndex = 0;
  
  // Reset initialization flag to allow re-initialization
  isInitializingPool = false;
  
  // Close main channel
  if (connectionState.channel && !connectionState.channel.closed) {
    try {
      await connectionState.channel.close();
    } catch (error) {
      console.warn('[AMQP] Error closing main channel during cleanup:', error);
    }
  }
  connectionState.channel = null;
  
  // Connection will be set to null by the event handlers
  connectionState.connection = null;
}

// Check if enough time has passed since last connection attempt
function shouldAttemptConnection(): boolean {
  if (connectionState.isConnecting || connectionState.isReconnecting) {
    return false;
  }
  
  const timeSinceLastAttempt = Date.now() - connectionState.lastConnectAttempt;
  const minDelay = calculateRetryDelay(connectionState.consecutiveFailures);
  
  return timeSinceLastAttempt >= minDelay;
}

export async function getConnection(): Promise<any> {
  if (connectionState.connection) {
    console.log(`[AMQP] ♻️  Reusing existing connection (instance: ${connectionState.instanceId})`);
    return connectionState.connection;
  }
  
  if (!shouldAttemptConnection()) {
    throw new Error(`Connection attempt too soon. Wait ${calculateRetryDelay(connectionState.consecutiveFailures)}ms`);
  }
  
  if (!connectionState.connection) {
    if (!amqpUrl) {
      throw new Error('AMQP_URL is not configured - RabbitMQ connection cannot be established');
    }
    
    const amqp = await loadAmqp();
    
    console.log('[AMQP] Attempting to connect to RabbitMQ...');
    console.log('[AMQP] URL format:', amqpUrl.replace(/:\/\/[^@]+@/, '://***:***@')); // Hide credentials
    
    connectionState.isConnecting = true;
    connectionState.lastConnectAttempt = Date.now();
    
    const maxRetries = CONNECTION_CONFIG.MAX_RETRIES;
    let retryCount = 0;
    
    while (retryCount < maxRetries) {
      try {
        // Start with basic connection options
        const connectionOptions: any = {
          heartbeat: 30,
          connectionTimeout: CONNECTION_CONFIG.CONNECTION_TIMEOUT,
        };
        
        // Enhanced CloudAMQP compatibility optimizations
        const isCloudAMQP = amqpUrl.includes('cloudamqp.com');
        const isAWS = amqpUrl.includes('amazonaws.com');
        const isHostedService = isCloudAMQP || isAWS || amqpUrl.includes('amqp.eu-') || amqpUrl.includes('amqp.us-');
        
        if (isHostedService) {
          // CloudAMQP specific optimizations - use standard values that work
          connectionOptions.frameMax = isCloudAMQP ? 131072 : 0x1000; // Use CloudAMQP standard 128KB frame
          connectionOptions.channelMax = isCloudAMQP ? 200 : 100;      // Use CloudAMQP standard channel limit
          connectionOptions.heartbeat = 60;                           // Longer heartbeat for hosted services
          connectionOptions.connectionTimeout = 20000;                // Extended timeout for network latency
          
          // CloudAMQP memory optimizations
          if (isCloudAMQP) {
            console.log('[AMQP] 🌤️  CloudAMQP optimizations applied');
          }
        }
        
        console.log(`[AMQP] Connection attempt ${retryCount + 1}/${maxRetries}`);
        
        const connectionPromise = amqp.connect(amqpUrl, connectionOptions);
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error(`Connection timeout after ${CONNECTION_CONFIG.CONNECTION_TIMEOUT}ms`)), CONNECTION_CONFIG.CONNECTION_TIMEOUT)
        );
        
        connectionState.connection = await Promise.race([connectionPromise, timeoutPromise]);
        console.log(`[AMQP] ✅ Successfully connected to RabbitMQ (instance: ${connectionState.instanceId})`);
        connectionState.consecutiveFailures = 0;
        connectionState.isConnecting = false;
        
        // Enhanced error handling with graceful reconnection
        setupConnectionEventHandlers(connectionState.connection);
        
        // Test the connection with a simple operation
        const testChannel = await connectionState.connection.createChannel();
        await testChannel.checkExchange('amq.direct'); // Built-in exchange exists on all RabbitMQ instances
        await testChannel.close();
        console.log('[AMQP] ✅ Connection verified');
        
        // Start health check monitoring
        startHealthCheck();
        
        break; // Success, exit retry loop
        
      } catch (error) {
        retryCount++;
        connectionState.consecutiveFailures++;
        console.error(`[AMQP] ❌ Connection attempt ${retryCount} failed:`, error);
        
        if (retryCount >= maxRetries) {
          connectionState.isConnecting = false;
          console.error('[AMQP] ❌ All connection attempts failed. Check your AMQP_URL and RabbitMQ server.');
          console.error('[AMQP] Common issues:');
          console.error('  - Incorrect credentials in AMQP_URL');
          console.error('  - RabbitMQ server not running or unreachable');
          console.error('  - Network connectivity issues');
          console.error('  - CloudAMQP instance limits or maintenance');
          connectionState.connection = null;
          throw error;
        }
        
        // Wait before retry with exponential backoff
        const delay = calculateRetryDelay(retryCount);
        console.log(`[AMQP] Retrying in ${delay}ms... (attempt ${retryCount}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  return connectionState.connection;
}

// Start health check monitoring
function startHealthCheck(): void {
  if (connectionState.healthCheckInterval) {
    clearInterval(connectionState.healthCheckInterval);
  }
  
  connectionState.healthCheckInterval = setInterval(async () => {
    try {
      if (!connectionState.connection || connectionState.connection.closed) {
        console.warn('[AMQP] Health check: Connection is closed');
        return;
      }
      
      // Simple health check using management info
      const testChannel = await connectionState.connection.createChannel();
      await testChannel.checkExchange('amq.direct');
      await testChannel.close();
      
      console.log('[AMQP] ✅ Health check passed');
    } catch (error) {
      console.error('[AMQP] ❌ Health check failed:', error);
      // Health check failure will trigger reconnection via error handlers
    }
  }, CONNECTION_CONFIG.HEALTH_CHECK_INTERVAL);
}

export async function getChannel(): Promise<any> {
  if (!connectionState.channel) {
    const conn = await getConnection();
    connectionState.channel = await conn.createChannel();
    
    // Publisher confirms are optional for CloudAMQP compatibility
    try {
      if (connectionState.channel && typeof connectionState.channel.confirmSelect === 'function') {
        await connectionState.channel.confirmSelect();
        console.log('[AMQP] ✅ Publisher confirms enabled');
      }
      // Note: CloudAMQP may not support publisher confirms reliably, but basic publishing still works
    } catch (error) {
      console.log('[AMQP] ℹ️  Publisher confirms not available (CloudAMQP compatibility mode)');
    }
    
    // Setup channel error handling
    connectionState.channel.on('error', (err: unknown) => {
      console.error('[AMQP] ❌ Channel error:', err);
      connectionState.channel = null;
    });
    
    connectionState.channel.on('close', () => {
      console.log('[AMQP] ⚠️  Channel closed');
      connectionState.channel = null;
    });
    
    try {
      // Create exchanges
      await connectionState.channel.assertExchange('booster.work', 'topic', {
        durable: true,
        autoDelete: false
      });

      await connectionState.channel.assertExchange('booster.results', 'topic', {
        durable: true,
        autoDelete: false
      });

      await connectionState.channel.assertExchange('booster.dlx', 'topic', {
        durable: true,
        autoDelete: false
      });
      console.log('[AMQP] ✅ Dead Letter Exchange created');

      await connectionState.channel.assertExchange('booster.stream', 'topic', {
        durable: true,
        autoDelete: false
      });
      
      // Check RabbitMQ version support for advanced features
      const isCloudAMQP = amqpUrl.includes('cloudamqp.com');
      const supportsQuorum = isCloudAMQP ? false : await checkQuorumSupport(connectionState.channel); // CloudAMQP often doesn't support quorum
      const supportsStreams = isCloudAMQP ? false : await checkStreamSupport(connectionState.channel); // CloudAMQP doesn't support streams
      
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
          // Minimal settings for CloudAMQP to avoid conflicts with existing queues
          // Don't set priority or TTL if queues already exist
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

        // For CloudAMQP, try to use existing queue without modifying arguments
        if (isCloudAMQP) {
          try {
            // First try to check if queue exists without modifying it
            await connectionState.channel.checkQueue(queue.name);
            console.log(`[AMQP] ✅ Using existing queue: ${queue.name}`);
          } catch (error) {
            // Queue doesn't exist, create it with minimal arguments
            await connectionState.channel.assertQueue(queue.name, {
              durable: true,
              arguments: queueArgs
            });
            console.log(`[AMQP] ✅ Created new queue: ${queue.name}`);
          }
        } else {
          await connectionState.channel.assertQueue(queue.name, {
            durable: true,
            arguments: queueArgs
          });
        }

        await connectionState.channel.bindQueue(queue.name, 'booster.work', queue.routingKey);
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

        await connectionState.channel.assertQueue('booster.failed', {
          durable: true,
          arguments: dlxArgs
        });
        await connectionState.channel.bindQueue('booster.failed', 'booster.dlx', 'failed.*');
      }

      // Results queue with CloudAMQP optimizations
      const resultsArgs: Record<string, any> = {};
      
      if (isCloudAMQP) {
        try {
          // First try to check if queue exists without modifying it
          await connectionState.channel.checkQueue(QUEUES.RESULTS);
          console.log(`[AMQP] ✅ Using existing queue: ${QUEUES.RESULTS}`);
        } catch (error) {
          // Queue doesn't exist, create it with minimal arguments
          resultsArgs['x-message-ttl'] = 300000;     // 5 minutes to match existing
          resultsArgs['x-max-length'] = 500;         // Smaller queue for CloudAMQP
          await connectionState.channel.assertQueue(QUEUES.RESULTS, {
            durable: true,
            arguments: resultsArgs
          });
          console.log(`[AMQP] ✅ Created new queue: ${QUEUES.RESULTS}`);
        }
      } else {
        resultsArgs['x-message-ttl'] = 3600000;      // 1 hour for other services
        if (supportsQuorum) {
          resultsArgs['x-queue-type'] = 'quorum';
          resultsArgs['x-max-in-memory-length'] = 500;
        }
        await connectionState.channel.assertQueue(QUEUES.RESULTS, {
          durable: true,
          arguments: resultsArgs
        });
      }
      await connectionState.channel.bindQueue(QUEUES.RESULTS, 'booster.results', 'job.*');

      // Metrics queue setup moved to separate function to avoid interfering with core setup
      // This will be called after the main setup is complete
      
      const features = [];
      if (supportsQuorum) features.push('Quorum Queues');
      if (supportsStreams) features.push('Streams');
      features.push('DLX', 'Publisher Confirms');
      
      console.log(`[AMQP] ✅ RabbitMQ configured with: ${features.join(', ')}`);
      
      // Setup metrics queue separately to avoid interfering with core setup
      // Use a separate try-catch to ensure it doesn't affect the main channel
      // Only setup metrics if explicitly enabled
      if (process.env.ENABLE_METRICS_QUEUE === 'true') {
        try {
          await setupMetricsQueue(connectionState.channel, isCloudAMQP, supportsStreams);
        } catch (error) {
          console.warn(`[AMQP] ⚠️  Metrics queue setup failed, continuing without metrics:`, error);
        }
      } else {
        console.log(`[AMQP] ⚠️  Metrics queue setup skipped (ENABLE_METRICS_QUEUE not set to 'true')`);
      }
      
    } catch (error) {
      console.error('[AMQP] Error setting up advanced features, falling back to basic configuration:', error);
      
      // If channel is null due to error, recreate it
      if (!connectionState.channel) {
        try {
          const conn = await getConnection();
          connectionState.channel = await conn.createChannel();
          
          // Setup channel error handling
          connectionState.channel.on('error', (err: unknown) => {
            console.error('[AMQP] ❌ Channel error:', err);
            connectionState.channel = null;
          });
          
          connectionState.channel.on('close', () => {
            console.log('[AMQP] ⚠️  Channel closed');
            connectionState.channel = null;
          });
        } catch (reconnectError) {
          console.error('[AMQP] ❌ Failed to recreate channel for fallback:', reconnectError);
          return null;
        }
      }
      
      await setupBasicQueues(connectionState.channel);
    }
  }
  return connectionState.channel;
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
  
  // Check if channel is null
  if (!channel) {
    console.error('[AMQP] ❌ Cannot setup basic queues: channel is null');
    return;
  }
  
  const queues = [
    QUEUES.BOOSTER_JOBS,
    QUEUES.SUBTASK_NAMES,
    QUEUES.SUBTASK_CARDS,
    QUEUES.SUBTASK_IMAGES,
    QUEUES.RESULTS
  ];

  const isCloudAMQP = (process.env.AMQP_URL || '').includes('cloudamqp.com');

  for (const queueName of queues) {
    // Check if channel is still valid before each operation
    if (!channel) {
      console.error('[AMQP] ❌ Channel is null, cannot configure queues');
      return;
    }
    
    const queueArgs: Record<string, any> = {};
    
    // For CloudAMQP, use minimal arguments to avoid conflicts
    if (isCloudAMQP) {
      try {
        // First try to check if queue exists without modifying it
        await channel.checkQueue(queueName);
        console.log(`[AMQP] ✅ Using existing queue: ${queueName}`);
        continue; // Skip to next queue
      } catch (error) {
        // Queue doesn't exist, create it with minimal arguments
        queueArgs['x-max-length'] = 1000;
      }
    } else {
      queueArgs['x-message-ttl'] = 600000;
      queueArgs['x-max-priority'] = 10;
    }

    try {
      await channel.assertQueue(queueName, {
        durable: true,
        arguments: queueArgs
      });
      console.log(`[AMQP] ✅ Queue configured: ${queueName}`);
    } catch (error) {
      console.error(`[AMQP] ❌ Failed to configure queue ${queueName}:`, error);
      // If channel is closed, break out of the loop
      if (error instanceof Error && error.message && error.message.includes('Channel closed')) {
        console.error('[AMQP] ❌ Channel closed during queue setup, aborting');
        break;
      }
    }
  }

  // Basic bindings
  if (!channel) {
    console.error('[AMQP] ❌ Channel is null, cannot setup bindings');
    return;
  }
  
  try {
    await channel.bindQueue(QUEUES.BOOSTER_JOBS, 'booster.work', 'job.submit');
    await channel.bindQueue(QUEUES.SUBTASK_NAMES, 'booster.work', 'subtask.name');
    await channel.bindQueue(QUEUES.SUBTASK_CARDS, 'booster.work', 'subtask.card');
    await channel.bindQueue(QUEUES.SUBTASK_IMAGES, 'booster.work', 'subtask.image');
    await channel.bindQueue(QUEUES.RESULTS, 'booster.results', 'job.*');
    
    console.log('[AMQP] ✅ Basic queue configuration complete');
  } catch (error) {
    console.error('[AMQP] ❌ Failed to setup queue bindings:', error);
    if (error instanceof Error && error.message && error.message.includes('Channel closed')) {
      console.error('[AMQP] ❌ Channel closed during binding setup');
    }
  }
}

// Setup metrics queue separately to avoid interfering with core setup
async function setupMetricsQueue(channel: any, isCloudAMQP: boolean, supportsStreams: boolean): Promise<void> {
  if (!channel) {
    console.warn(`[AMQP] ⚠️  Channel is null, skipping metrics queue setup`);
    return;
  }

  // Check if channel is still valid before proceeding
  if (channel.connection && channel.connection.closed) {
    console.warn(`[AMQP] ⚠️  Channel connection is closed, skipping metrics queue setup`);
    return;
  }

  try {
    // First check if the booster.stream exchange exists
    try {
      await channel.checkExchange('booster.stream');
    } catch (error) {
      console.log(`[AMQP] ⚠️  booster.stream exchange not found, skipping metrics queue setup`);
      return;
    }

    // Check if the metrics queue already exists
    try {
      await channel.checkQueue('booster.metrics.stream');
      console.log(`[AMQP] ✅ Using existing metrics queue: booster.metrics.stream`);
      
      // Try to bind to the exchange
      try {
        await channel.bindQueue('booster.metrics.stream', 'booster.stream', 'metrics.*');
        console.log(`[AMQP] ✅ Metrics queue binding successful`);
      } catch (bindError) {
        console.warn(`[AMQP] ⚠️  Failed to bind metrics queue:`, bindError);
      }
      return;
    } catch (error) {
      // Queue doesn't exist, create it
      console.log(`[AMQP] Creating new metrics queue...`);
    }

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
        // Create it with minimal arguments for CloudAMQP
        metricsArgs['x-message-ttl'] = 43200000;   // 12 hours for CloudAMQP
        metricsArgs['x-max-length'] = 10000;       // Smaller queue for CloudAMQP
        await channel.assertQueue('booster.metrics.stream', {
          durable: true,
          arguments: metricsArgs
        });
        console.log(`[AMQP] ✅ Created new metrics queue: booster.metrics.stream`);
      } else {
        metricsArgs['x-message-ttl'] = 86400000;   // 24 hours for others
        metricsArgs['x-max-length'] = 100000;
        await channel.assertQueue('booster.metrics.stream', {
          durable: true,
          arguments: metricsArgs
        });
        console.log(`[AMQP] ✅ Created new metrics queue: booster.metrics.stream`);
      }
    }
    
    // Only try to bind if the queue was created successfully
    try {
      await channel.bindQueue('booster.metrics.stream', 'booster.stream', 'metrics.*');
      console.log(`[AMQP] ✅ Metrics queue configured successfully`);
    } catch (bindError) {
      console.warn(`[AMQP] ⚠️  Failed to bind metrics queue, but queue was created:`, bindError);
    }
  } catch (error) {
    console.warn(`[AMQP] ⚠️  Metrics queue setup failed (optional feature):`, error);
    // Continue with setup - metrics queue is optional
  }
}

// Track channel pool initialization to prevent race conditions
let isInitializingPool = false;

// Get a channel from the pool (round-robin)
export async function getPooledChannel(): Promise<any> {
  // Prevent multiple simultaneous pool initializations
  if (channelPool.channels.length === 0 && !isInitializingPool) {
    isInitializingPool = true;
    
    try {
      // Double-check after acquiring lock
      if (channelPool.channels.length === 0) {
        // Initialize pool
        const conn = await getConnection();
        const isCloudAMQP = (process.env.AMQP_URL || '').includes('cloudamqp.com');
        
        for (let i = 0; i < channelPool.maxChannels; i++) {
          const pooledChannel = await conn.createChannel();
          
          // Enable publisher confirms for delivery guarantees
          try {
            if (pooledChannel && typeof pooledChannel.confirmSelect === 'function') {
              await pooledChannel.confirmSelect();
            }
          } catch (error) {
            console.warn(`[AMQP] ⚠️  Failed to enable publisher confirms on pooled channel ${i}:`, error);
          }
          
          // CloudAMQP-optimized prefetch settings
          const prefetchCount = isCloudAMQP ? 1 : 2; // Lower prefetch for CloudAMQP
          await pooledChannel.prefetch(prefetchCount, false);
          
          channelPool.channels.push(pooledChannel);
        }
        console.log(`[AMQP] ✅ Channel pool initialized with ${channelPool.maxChannels} channels${isCloudAMQP ? ' (CloudAMQP optimized)' : ''} (instance: ${connectionState.instanceId})`);
      }
    } finally {
      isInitializingPool = false;
    }
  } else if (isInitializingPool) {
    // Wait for initialization to complete
    while (isInitializingPool && channelPool.channels.length === 0) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  }

  // Ensure we have channels before proceeding
  if (channelPool.channels.length === 0) {
    throw new Error('Channel pool is empty and initialization failed');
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
  try {
    if (streamChannel && typeof streamChannel.confirmSelect === 'function') {
      await streamChannel.confirmSelect();
    }
  } catch (error) {
    console.warn('[AMQP] ⚠️  Failed to enable publisher confirms on stream channel:', error);
  }
  // No prefetch limit for streams (use default)
  
  return streamChannel;
}

// Graceful shutdown with timeout
export async function closeConnection(force: boolean = false): Promise<void> {
  console.log('[AMQP] Initiating graceful shutdown...');
  
  // Prevent new connections during shutdown
  connectionState.isReconnecting = true;
  
  const shutdownPromise = cleanupConnection();
  
  if (force) {
    // Force immediate shutdown
    await shutdownPromise;
  } else {
    // Graceful shutdown with timeout
    const timeoutPromise = new Promise<void>((resolve) => {
      setTimeout(() => {
        console.warn('[AMQP] Graceful shutdown timeout, forcing close');
        resolve();
      }, CONNECTION_CONFIG.GRACEFUL_SHUTDOWN_TIMEOUT);
    });
    
    await Promise.race([shutdownPromise, timeoutPromise]);
  }
  
  // Final cleanup of connection
  if (connectionState.connection && !connectionState.connection.closed) {
    try {
      await connectionState.connection.close();
    } catch (error) {
      console.warn('[AMQP] Error closing connection during shutdown:', error);
    }
  }
  
  connectionState.connection = null;
  console.log('[AMQP] ✅ Graceful shutdown complete');
}

// Health check function for external monitoring
export function getConnectionHealth(): {
  connected: boolean;
  consecutiveFailures: number;
  lastConnectAttempt: number;
  isReconnecting: boolean;
} {
  return {
    connected: !!(connectionState.connection && !connectionState.connection.closed),
    consecutiveFailures: connectionState.consecutiveFailures,
    lastConnectAttempt: connectionState.lastConnectAttempt,
    isReconnecting: connectionState.isReconnecting
  };
}

// Handle process termination gracefully
process.on('SIGTERM', async () => {
  console.log('[AMQP] Received SIGTERM, initiating graceful shutdown...');
  await closeConnection();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('[AMQP] Received SIGINT, initiating graceful shutdown...');
  await closeConnection();
  process.exit(0);
});
