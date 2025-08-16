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
    
    // Assert work queues with RabbitMQ's built-in optimizations
    const workQueues = [
      { name: QUEUES.BOOSTER_JOBS, routingKey: 'job.submit' },
      { name: QUEUES.SUBTASK_NAMES, routingKey: 'subtask.name' },
      { name: QUEUES.SUBTASK_CARDS, routingKey: 'subtask.card' },
      { name: QUEUES.SUBTASK_IMAGES, routingKey: 'subtask.image' }
    ];
    
    for (const queue of workQueues) {
      // Let RabbitMQ handle optimization - minimal configuration
      await channel.assertQueue(queue.name, {
        durable: true, // Survive broker restart
        arguments: {
          'x-max-priority': 10, // Enable priority queues
          'x-message-ttl': 600000, // 10 minute TTL
          // RabbitMQ handles fair dispatch automatically with prefetch
        }
      });

      // Bind to work exchange
      await channel.bindQueue(queue.name, 'booster.work', queue.routingKey);
    }

    // Results queue
    await channel.assertQueue(QUEUES.RESULTS, {
      durable: true,
      arguments: {
        'x-message-ttl': 3600000, // 1 hour TTL for results
      }
    });
    await channel.bindQueue(QUEUES.RESULTS, 'booster.results', 'job.*');
    
    console.log('[AMQP] ✅ RabbitMQ native channel created - exchanges and queues configured for automatic optimization');
  }
  return channel;
}

export async function closeConnection(): Promise<void> {
  if (channel) {
    await channel.close();
    channel = null;
  }
  if (connection) {
    await connection.close();
    connection = null;
  }
}
