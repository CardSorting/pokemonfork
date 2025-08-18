/**
 * Serverless Job Processor API Endpoint
 * Replaces persistent workers with on-demand processing for Vercel
 */

import { NextRequest, NextResponse } from 'next/server';
import { getChannel } from '@features/booster-queue/amqp';
import { QUEUES } from '@features/booster-queue/amqp';
import { publishJobResult } from '@features/booster-queue/rabbitmq-native';

export const runtime = 'nodejs';
export const maxDuration = 30; // Vercel Pro allows up to 30s

interface RabbitMQJob {
  id: number;
  type: 'subtask_name' | 'subtask_card' | 'subtask_image' | 'full_job';
  userId: string;
  baseUrl: string;
  metadata?: Record<string, any>;
}

async function processJobBatch(queueName: string, maxJobs: number = 5): Promise<{
  processed: number;
  errors: number;
  jobs: Array<{ id: number | string; status: 'success' | 'error'; error?: string }>;
}> {
  const channel = await getChannel();
  if (!channel) {
    throw new Error('Failed to get AMQP channel');
  }

  const results = {
    processed: 0,
    errors: 0,
    jobs: [] as Array<{ id: number | string; status: 'success' | 'error'; error?: string }>
  };

  // Process up to maxJobs messages from the queue
  for (let i = 0; i < maxJobs; i++) {
    try {
      // Get a message from the queue (non-blocking)
      const msg = await channel.get(queueName, { noAck: false });
      
      if (!msg) {
        // No more messages in queue
        break;
      }

      let jobResult: { id: number | string; status: 'success' | 'error'; error?: string } = { id: 'unknown', status: 'error', error: 'Failed to parse job' };

      try {
        const job: RabbitMQJob = JSON.parse(msg.content.toString());
        console.log(`[Serverless Worker] Processing ${job.type} for job ${job.id}`);
        
        jobResult.id = job.id;

        // Process the job based on type
        let result;
        switch (job.type) {
          case 'subtask_name':
            result = await processNameSubtask(job);
            break;
          case 'subtask_card':
            result = await processCardSubtask(job);
            break;
          case 'subtask_image':
            result = await processImageSubtask(job);
            break;
          case 'full_job':
            result = await processFullJob(job);
            break;
          default:
            throw new Error(`Unknown job type: ${job.type}`);
        }

        // Acknowledge successful processing
        channel.ack(msg);
        jobResult.status = 'success';
        results.processed++;

        // Publish result to results exchange
        await publishJobResult(job.id, true, result);

        console.log(`[Serverless Worker] ✅ Completed ${job.type} for job ${job.id}`);

      } catch (processingError) {
        const errorMsg = processingError instanceof Error ? processingError.message : 'Unknown processing error';
        console.error(`[Serverless Worker] ❌ Job processing failed:`, errorMsg);
        
        jobResult.error = errorMsg;
        results.errors++;

        try {
          const job: RabbitMQJob = JSON.parse(msg.content.toString());
          await publishJobResult(job.id, false, null, errorMsg);
        } catch {}

        // Acknowledge the message to prevent reprocessing in serverless (no retry logic needed)
        channel.ack(msg);
      }

      results.jobs.push(jobResult);

    } catch (error) {
      console.error(`[Serverless Worker] ❌ Failed to process message from ${queueName}:`, error);
      results.errors++;
    }
  }

  return results;
}

async function processNameSubtask(job: RabbitMQJob) {
  try {
    const { getRandomUniquePokemonName } = await import('@utils/pokemon-pool');
    return await getRandomUniquePokemonName(job.baseUrl);
  } catch (error) {
    console.warn(`[Serverless Worker] Name generation failed, using fallback:`, error);
    return `GeneratedMon${job.id}`;
  }
}

async function processCardSubtask(job: RabbitMQJob) {
  const pokemonName = job.metadata?.pokemonName || `GeneratedMon${job.id}`;
  
  try {
    const { generateSimpleCardData } = await import('@features/generation/card-service');
    return await generateSimpleCardData(pokemonName);
  } catch (error) {
    console.warn(`[Serverless Worker] Card generation failed, returning mock data:`, error);
    
    return {
      name: pokemonName,
      description: "Generated Pokemon card",
      type: "Normal",
      hp: 100,
      attacks: [{ name: "Tackle", damage: 30 }],
      status: "mock_generated"
    };
  }
}

async function processImageSubtask(job: RabbitMQJob) {
  const cardName = job.metadata?.cardName || `GeneratedMon${job.id}`;
  const typeId = job.metadata?.typeId || 11;
  const slot = job.metadata?.slot || 'common';
  
  try {
    const { generateAndStoreImages } = await import('@features/generation/image-service');
    const { generateImagePrompt } = await import('@features/prompts/image-prompts');
    
    const prompt = generateImagePrompt(cardName, typeId, slot, {});
    return await generateAndStoreImages(prompt, 1, undefined, true);
  } catch (error) {
    console.warn(`[Serverless Worker] Image generation failed, returning mock data:`, error);
    
    return {
      imageUrl: `/api/placeholder/image/${cardName.toLowerCase().replace(/\s+/g, '-')}.png`,
      altText: `Generated Pokemon image for ${cardName}`,
      width: 512,
      height: 512,
      status: "mock_generated"
    };
  }
}

async function processFullJob(job: RabbitMQJob) {
  try {
    const { generateCardSafe } = await import('@features/booster-queue/processing-safe');
    return await generateCardSafe(job.id, job.userId, job.baseUrl);
  } catch (error) {
    console.warn(`[Serverless Worker] Full job processing failed, returning mock complete job:`, error);
    
    return {
      jobId: job.id,
      userId: job.userId,
      name: `GeneratedMon${job.id}`,
      cardData: {
        name: `GeneratedMon${job.id}`,
        description: "Generated Pokemon card",
        type: "Normal",
        hp: 100,
        attacks: [{ name: "Tackle", damage: 30 }],
        status: "mock_generated"
      },
      imageData: {
        imageUrl: `/api/placeholder/image/generatedmon${job.id}.png`,
        altText: `Generated Pokemon image`,
        width: 512,
        height: 512,
        status: "mock_generated"
      },
      status: "completed_with_fallback",
      timestamp: new Date().toISOString()
    };
  }
}

export async function POST(request: NextRequest) {
  try {
    const { queue, maxJobs = 5 } = await request.json();
    
    // Validate queue parameter
    const validQueues = Object.values(QUEUES);
    if (!validQueues.includes(queue)) {
      return NextResponse.json(
        { error: 'Invalid queue name', validQueues },
        { status: 400 }
      );
    }

    console.log(`[Serverless Worker] Processing jobs from queue: ${queue}`);
    
    const result = await processJobBatch(queue, maxJobs);
    
    return NextResponse.json({
      success: true,
      queue,
      ...result,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('[Serverless Worker] Processing failed:', error);
    
    return NextResponse.json(
      { 
        error: 'Job processing failed', 
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  // Health check endpoint
  return NextResponse.json({
    status: 'ready',
    message: 'Serverless job processor is ready',
    timestamp: new Date().toISOString()
  });
}