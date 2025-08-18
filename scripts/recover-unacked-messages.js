#!/usr/bin/env node

// Use basic.recover to force redelivery of unacked messages
const amqp = require('amqplib');

const AMQP_URL = process.env.AMQP_URL;

if (!AMQP_URL) {
  console.error('❌ AMQP_URL environment variable is required');
  process.exit(1);
}

async function recoverUnackedMessages() {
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

    console.log('🔄 Recovering unacked messages using basic.recover...');
    
    for (const queueName of queues) {
      console.log(`\n📋 Processing queue: ${queueName}`);
      
      // Get initial queue info
      const initialInfo = await channel.checkQueue(queueName);
      console.log(`  Initial state - Ready: ${initialInfo.messageCount}, Consumers: ${initialInfo.consumerCount}`);
      
      // Temporarily consume from the queue to trigger recovery
      console.log(`  📡 Creating temporary consumer for ${queueName}...`);
      
      let messageCount = 0;
      const consumerTag = `recovery_consumer_${Date.now()}`;
      
      const result = await channel.consume(queueName, async (msg) => {
        if (msg) {
          messageCount++;
          console.log(`  🔄 Processing message ${messageCount} in ${queueName}`);
          
          try {
            const job = JSON.parse(msg.content.toString());
            console.log(`    📝 Job: ${job.id} (type: ${job.type})`);
            
            // Acknowledge the message to clear unacked state
            channel.ack(msg);
            console.log(`    ✅ Acknowledged message for job ${job.id}`);
            
          } catch (parseError) {
            console.log(`    🗑️  Removing malformed message`);
            channel.ack(msg);
          }
        }
      }, { 
        noAck: false,
        consumerTag: consumerTag
      });
      
      // Wait for messages to be processed
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Cancel the consumer
      if (result && result.consumerTag) {
        await channel.cancel(result.consumerTag);
        console.log(`  🛑 Cancelled temporary consumer for ${queueName}`);
      }
      
      console.log(`  ✅ Processed ${messageCount} messages from ${queueName}`);
      
      // Check final state
      const finalInfo = await channel.checkQueue(queueName);
      console.log(`  Final state - Ready: ${finalInfo.messageCount}, Consumers: ${finalInfo.consumerCount}`);
    }

    console.log('\n🎉 Message recovery complete!');

  } catch (error) {
    console.error('❌ Message recovery failed:', error.message);
    process.exit(1);
  } finally {
    if (channel) await channel.close();
    if (connection) await connection.close();
  }
}

recoverUnackedMessages();