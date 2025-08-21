import { GoogleGenerativeAI } from '@google/generative-ai';
import Replicate from 'replicate';
import { backblazeStorage } from '@utils/storage/backblaze';
import { cardQueries } from '../../db/queries';
import { db } from '../../db';
import { animationJobs } from '../../db/schema/animation-jobs';
import { eq } from 'drizzle-orm';
import type { AnimationJob } from './animation-queue';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!);
const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN!,
});

interface CardData {
  name: string;
  type: string;
  supertype: string;
  subtype?: string;
  dexEntry?: string;
}

async function generateAnimationPrompt(imageUrl: string, cardData: CardData): Promise<string> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  
  try {
    // Fetch the image and convert to base64
    const response = await fetch(imageUrl);
    const imageArrayBuffer = await response.arrayBuffer();
    const base64ImageData = Buffer.from(imageArrayBuffer).toString('base64');

    // Create a detailed prompt for animation based on the card data
    const contextPrompt = `This is a Pokemon card image for "${cardData.name}", a ${cardData.type}-type ${cardData.supertype}${cardData.subtype ? ` (${cardData.subtype})` : ''}. 

${cardData.dexEntry ? `Pokedex entry: "${cardData.dexEntry}"` : ''}

Please analyze this Pokemon card image and create a detailed animation prompt that would bring this Pokemon to life in a dynamic scene. Consider:
1. The Pokemon's type (${cardData.type}) and what natural environment or setting would suit them
2. The Pokemon's appearance and what kind of movements or actions they might do
3. Environmental elements that would enhance the scene (weather, lighting, background movement)
4. Camera movements that would make the scene more cinematic

Create a prompt that describes a 3-5 second animation scene where the Pokemon is the main focus, showing personality and movement appropriate to their type and appearance. Keep it suitable for a video generation AI model.`;

    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: 'image/jpeg',
          data: base64ImageData,
        },
      },
      { text: contextPrompt }
    ]);

    return result.response.text();
  } catch (error) {
    console.error('Error generating animation prompt:', error);
    // Fallback prompt based on card data only
    return `A ${cardData.type}-type Pokemon named ${cardData.name} in their natural habitat, showing dynamic movement and personality. The camera slowly pushes in to capture this magical moment with gentle environmental effects and atmospheric lighting appropriate for a ${cardData.type}-type Pokemon.`;
  }
}

export async function processAnimationJob(job: AnimationJob, workerId: string): Promise<void> {
  const { id: jobId, userId, cardId, imageUrl, cardData } = job;
  
  console.log(`[AnimationProcessing] Worker ${workerId} processing animation job ${jobId} for card ${cardId}`);
  
  try {
    // Update job status to processing
    await db.update(animationJobs)
      .set({ 
        status: 'processing', 
        workerId: workerId,
        updatedAt: new Date() 
      })
      .where(eq(animationJobs.id, jobId));

    // Generate animation prompt using Gemini Vision
    console.log(`[AnimationProcessing] Generating animation prompt for job ${jobId}...`);
    const animationPrompt = await generateAnimationPrompt(imageUrl, cardData);
    console.log(`[AnimationProcessing] Generated prompt for job ${jobId}:`, animationPrompt);

    // Update job with generated prompt
    await db.update(animationJobs)
      .set({ 
        animationPrompt: animationPrompt,
        updatedAt: new Date() 
      })
      .where(eq(animationJobs.id, jobId));

    // Generate video using Replicate
    console.log(`[AnimationProcessing] Starting video generation for job ${jobId}...`);
    const output = await replicate.run("wan-video/wan-2.2-i2v-fast", {
      input: {
        image: imageUrl,
        prompt: animationPrompt,
      },
    });

    console.log(`[AnimationProcessing] Video generation completed for job ${jobId}:`, output);

    // Save video to Backblaze
    console.log(`[AnimationProcessing] Uploading video to Backblaze for job ${jobId}...`);
    const uploadResult = await backblazeStorage.uploadVideoFromUrl(
      String(output),
      { 
        keyPrefix: 'card-animations',
        contentType: 'video/mp4'
      }
    );

    console.log(`[AnimationProcessing] Video uploaded to Backblaze for job ${jobId}:`, uploadResult);

    // Update the card record with animation data
    console.log(`[AnimationProcessing] Updating card ${cardId} with animation data...`);
    await cardQueries.update(cardId, {
      animationUrl: uploadResult.url,
      animationKey: uploadResult.key,
      animationPrompt: animationPrompt,
      animatedAt: new Date(),
    });

    // Store result in animation job
    const result = {
      videoUrl: uploadResult.url,
      replicateUrl: String(output),
      uploadDetails: {
        key: uploadResult.key,
        size: uploadResult.size,
        contentType: uploadResult.contentType,
      },
    };

    // Mark job as completed
    await db.update(animationJobs)
      .set({ 
        status: 'complete',
        result: result,
        completedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(animationJobs.id, jobId));

    console.log(`[AnimationProcessing] ✅ Animation job ${jobId} completed successfully`);

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error(`[AnimationProcessing] ❌ Animation job ${jobId} failed:`, error);

    // Mark job as failed
    await db.update(animationJobs)
      .set({ 
        status: 'failed',
        error: errorMessage,
        updatedAt: new Date()
      })
      .where(eq(animationJobs.id, jobId));

    throw error;
  }
}