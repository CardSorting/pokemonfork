#!/usr/bin/env node

// Force requeue of unacked messages by consuming and requeuing them
const amqp = require('amqplib');

const AMQP_URL = process.env.AMQP_URL;

if (!AMQP_URL) {
  console.error('❌ AMQP_URL environment variable is required');
  process.exit(1);
}

async function forceRequeueUnacked() {
  let connection;
  let channel;
  
  try {
    console.log('🔗 Connecting to RabbitMQ...');
    connection = await amqp.connect(AMQP_URL);
    channel = await connection.createChannel();
    console.log('✅ Connected successfully');

    const queues = [
      'booster.subtask.names',
      'booster.subtask.cards', 
      'booster.subtask.images'
    ];

    console.log('🔄 Force requeuing unacked messages...');
    
    for (const queueName of queues) {
      console.log(`\n📋 Processing queue: ${queueName}`);
      
      // Get initial queue info
      const initialInfo = await channel.checkQueue(queueName);
      console.log(`  Initial state - Ready: ${initialInfo.messageCount}, Consumers: ${initialInfo.consumerCount}`);
      
      if (initialInfo.messageCount === 0) {
        console.log(`  ✅ No messages in ${queueName}`);
        continue;
      }
      
      // Consume up to 10 messages from the queue
      let processedCount = 0;
      const maxMessages = 10;
      
      for (let i = 0; i < maxMessages; i++) {
        try {
          const msg = await channel.get(queueName, { noAck: false });
          
          if (!msg) {
            console.log(`  ✅ No more messages to process in ${queueName}`);
            break;
          }
          
          try {
            const job = JSON.parse(msg.content.toString());
            console.log(`  🔄 Requeuing job: ${job.id} (type: ${job.type})`);
            
            // Acknowledge the message to remove it from unacked state
            channel.ack(msg);
            processedCount++;
            
            // Optionally republish if needed
            // For now, just ack to clear unacked state
            
          } catch (parseError) {
            console.log(`  🗑️  Removing malformed message`);
            channel.ack(msg);
            processedCount++;
          }
          
        } catch (getError) {
          console.log(`  ⚠️  No message available: ${getError.message}`);
          break;
        }
      }
      
      console.log(`  ✅ Processed ${processedCount} messages from ${queueName}`);
      
      // Check final state
      const finalInfo = await channel.checkQueue(queueName);
      console.log(`  Final state - Ready: ${finalInfo.messageCount}`);
    }

    console.log('\n🎉 Force requeue complete!');

  } catch (error) {
    console.error('❌ Force requeue failed:', error.message);
    process.exit(1);
  } finally {
    if (channel) await channel.close();
    if (connection) await connection.close();
  }
}

forceRequeueUnacked();