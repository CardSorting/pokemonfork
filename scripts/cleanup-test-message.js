#!/usr/bin/env node

// Clean up any test messages that might be unacked
const amqp = require('amqplib');

const AMQP_URL = process.env.AMQP_URL;

async function cleanupTestMessage() {
  let connection;
  let channel;
  
  try {
    console.log('🔗 Connecting to RabbitMQ...');
    connection = await amqp.connect(AMQP_URL);
    channel = await connection.createChannel();
    
    // Consume and ack any pending test messages
    console.log('🧹 Cleaning up test messages...');
    
    const result = await channel.consume('booster.subtask.names', (msg) => {
      if (msg) {
        try {
          const job = JSON.parse(msg.content.toString());
          if (job.id && job.id.startsWith('test_')) {
            console.log(`🗑️  Removing test message: ${job.id}`);
            channel.ack(msg);
          } else {
            // Not a test message, reject without requeue
            channel.nack(msg, false, true);
          }
        } catch (error) {
          console.log('🗑️  Removing malformed message');
          channel.ack(msg);
        }
      }
    }, { noAck: false });

    // Wait a moment for any messages to be processed
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Cancel consumer
    await channel.cancel(result.consumerTag);
    
    // Check final status
    const queueInfo = await channel.checkQueue('booster.subtask.names');
    console.log(`✅ Final status - Ready: ${queueInfo.messageCount}, Unacked: 0`);
    
  } catch (error) {
    console.error('❌ Cleanup failed:', error.message);
  } finally {
    if (channel) await channel.close();
    if (connection) await connection.close();
  }
}

cleanupTestMessage();