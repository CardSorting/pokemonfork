const amqpUrl = process.env.AMQP_URL || 'amqps://dicawmpw:hJrWMzTCzoVLiT0yZwJ_kfQ0NWbIoSAD@possum.lmq.cloudamqp.com/dicawmpw';

if (!amqpUrl) {
  throw new Error('AMQP_URL is not set in the environment variables');
}

export const BOOSTER_QUEUE_NAME = 'booster_queue';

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
    connection = await amqp.connect(amqpUrl);
    console.log('[AMQP] Connected to LavinMQ/RabbitMQ');
    
    connection.on('error', (err: unknown) => {
      console.error('[AMQP] Connection error:', err);
      connection = null;
      channel = null;
    });
    
    connection.on('close', () => {
      console.log('[AMQP] Connection closed');
      connection = null;
      channel = null;
    });
  }
  return connection;
}

export async function getChannel(): Promise<any> {
  if (!channel) {
    const conn = await getConnection();
    channel = await conn.createChannel();
    
    // Assert the queue exists (create if it doesn't)
    await channel.assertQueue(BOOSTER_QUEUE_NAME, {
      durable: true, // Queue survives broker restart
    });
    
    console.log('[AMQP] Channel created and queue asserted');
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
