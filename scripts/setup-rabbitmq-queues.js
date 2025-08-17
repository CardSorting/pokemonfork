#!/usr/bin/env node

// Simple script to set up RabbitMQ queues for CloudAMQP
const amqp = require('amqplib');

const AMQP_URL = process.env.AMQP_URL;

if (!AMQP_URL) {
  console.error('❌ AMQP_URL environment variable is required');
  process.exit(1);
}

async function setupQueues() {
  let connection;
  let channel;
  
  try {
    console.log('🔗 Connecting to RabbitMQ...');
    connection = await amqp.connect(AMQP_URL);
    channel = await connection.createChannel();
    console.log('✅ Connected successfully');

    // Create basic exchanges
    console.log('📦 Creating exchanges...');
    await channel.assertExchange('booster.work', 'topic', { durable: true });
    await channel.assertExchange('booster.results', 'topic', { durable: true });
    console.log('✅ Exchanges created');

    // Create basic queues with simple configuration for CloudAMQP
    const queues = [
      'booster.jobs',
      'booster.subtask.names', 
      'booster.subtask.cards',
      'booster.subtask.images',
      'booster.results'
    ];

    console.log('📋 Creating queues...');
    for (const queueName of queues) {
      await channel.assertQueue(queueName, {
        durable: true,
        arguments: {
          'x-message-ttl': 300000, // 5 minutes
          'x-max-length': 1000
        }
      });
      console.log(`✅ Queue created: ${queueName}`);
    }

    // Create bindings
    console.log('🔗 Creating bindings...');
    await channel.bindQueue('booster.jobs', 'booster.work', 'job.submit');
    await channel.bindQueue('booster.subtask.names', 'booster.work', 'subtask.name');
    await channel.bindQueue('booster.subtask.cards', 'booster.work', 'subtask.card');
    await channel.bindQueue('booster.subtask.images', 'booster.work', 'subtask.image');
    await channel.bindQueue('booster.results', 'booster.results', 'job.*');
    console.log('✅ Bindings created');

    console.log('🎉 RabbitMQ setup complete!');

  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    process.exit(1);
  } finally {
    if (channel) await channel.close();
    if (connection) await connection.close();
  }
}

setupQueues();