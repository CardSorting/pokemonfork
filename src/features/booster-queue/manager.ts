import { getChannel, BOOSTER_QUEUE_NAME } from './amqp';

export type Job = {
  id: number;
  userId: string;
  baseUrl: string;
};

export async function addJobToQueue(job: Job) {
  console.log(`[Manager] Adding new job ${job.id} to queue.`);
  
  const channel = await getChannel();
  const message = Buffer.from(JSON.stringify(job));
  
  // Send message to the queue
  // persistent: true makes the message survive broker restart
  channel.sendToQueue(BOOSTER_QUEUE_NAME, message, { persistent: true });
  
  console.log(`[Manager] Job ${job.id} added to RabbitMQ queue.`);
}

console.log('[Manager] RabbitMQ Job Manager initialized.');
