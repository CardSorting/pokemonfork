import Replicate from 'replicate';
import { backblazeStorage } from '@utils/storage/backblaze';
import { cardQueries } from '../../db/queries';
import { db } from '../../db';
import { animationJobs } from '../../db/schema/animation-jobs';
import { eq } from 'drizzle-orm';
import type { AnimationJob } from './animation-queue';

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

async function generateAnimationPrompt(
  imageUrl: string,
  cardData: CardData,
): Promise<string> {
  // Generate a generic animation prompt based on Pokemon type and data
  const typeEnvironments: Record<string, string> = {
    Fire: 'volcanic landscape with glowing embers and warm lighting',
    Water: 'serene lake with gentle ripples and blue atmospheric lighting',
    Grass: 'lush forest clearing with swaying plants and dappled sunlight',
    Electric: 'stormy sky with crackling electricity and dynamic lighting',
    Psychic: 'mystical dimension with floating particles and purple energy',
    Ice: 'frozen tundra with sparkling crystals and cool blue tones',
    Dragon: 'ancient mountain peak with swirling clouds and dramatic lighting',
    Dark: 'shadowy realm with mysterious fog and dramatic contrasts',
    Steel: 'industrial setting with metallic surfaces and sharp reflections',
    Fairy: 'enchanted meadow with magical sparkles and soft pink lighting',
    Fighting: 'rocky training ground with dust particles and intense lighting',
    Poison: 'murky swamp with bubbling effects and eerie green glow',
    Ground: 'desert landscape with shifting sand and warm earth tones',
    Flying: 'open sky with flowing wind effects and dynamic cloud movement',
    Bug: 'dense jungle with filtered light and nature sounds',
    Rock: 'stone cavern with echoing acoustics and dramatic shadows',
    Ghost: 'haunted dimension with floating wisps and ethereal effects',
    Normal: 'peaceful meadow with natural lighting and gentle atmosphere',
  };

  const typeActions: Record<string, string> = {
    Fire: 'breathing flames or creating fire attacks with intense heat effects',
    Water: 'creating water spouts or swimming gracefully through the scene',
    Grass: 'growing vines or releasing pollen with nature-based movements',
    Electric: 'charging up with sparks or releasing lightning bolts',
    Psychic: 'floating gracefully with psychic energy surrounding them',
    Ice: 'creating ice crystals or skating across frozen surfaces',
    Dragon: 'roaring majestically or soaring through the air with power',
    Dark: 'moving stealthily through shadows with mysterious energy',
    Steel: 'showing metallic shine or demonstrating incredible strength',
    Fairy: 'dancing with magical energy or creating sparkling effects',
    Fighting: 'demonstrating martial arts moves or showing physical prowess',
    Poison: 'releasing toxic clouds or moving with sinister grace',
    Ground: 'stomping powerfully or burrowing through earth',
    Flying: 'soaring through the air or flapping wings majestically',
    Bug: 'buzzing energetically or demonstrating agile movements',
    Rock: 'showing solid defensive poses or creating stone attacks',
    Ghost: 'phasing in and out of visibility with spooky effects',
    Normal: 'showing natural behaviors and friendly personality',
  };

  const environment =
    typeEnvironments[cardData.type] || typeEnvironments.Normal;
  const action = typeActions[cardData.type] || typeActions.Normal;

  return `${cardData.name}, a ${cardData.type}-type ${cardData.supertype}, in a ${environment}. The Pokemon is ${action}. The camera slowly zooms in to capture the Pokemon's personality and power, with gentle environmental effects and atmospheric lighting that enhances the ${cardData.type}-type theme. Dynamic 3-5 second scene with smooth movements and cinematic quality.`;
}

export async function processAnimationJob(
  job: AnimationJob,
  workerId: string,
): Promise<void> {
  const { id: jobId, cardId, imageUrl, cardData } = job;

  console.log(
    `[AnimationProcessing] Worker ${workerId} processing animation job ${jobId} for card ${cardId}`,
  );

  try {
    // Update job status to processing
    await db
      .update(animationJobs)
      .set({
        status: 'processing',
        workerId: workerId,
        updatedAt: new Date(),
      })
      .where(eq(animationJobs.id, jobId));

    // Generate animation prompt based on card data
    console.log(
      `[AnimationProcessing] Generating animation prompt for job ${jobId}...`,
    );
    const animationPrompt = await generateAnimationPrompt(imageUrl, cardData);
    console.log(
      `[AnimationProcessing] Generated prompt for job ${jobId}:`,
      animationPrompt,
    );

    // Update job with generated prompt
    await db
      .update(animationJobs)
      .set({
        animationPrompt: animationPrompt,
        updatedAt: new Date(),
      })
      .where(eq(animationJobs.id, jobId));

    // Generate video using Replicate
    console.log(
      `[AnimationProcessing] Starting video generation for job ${jobId}...`,
    );
    const output = await replicate.run('wan-video/wan-2.2-i2v-fast', {
      input: {
        image: imageUrl,
        prompt: animationPrompt,
      },
    });

    console.log(
      `[AnimationProcessing] Video generation completed for job ${jobId}:`,
      output,
    );

    // Save video to Backblaze
    console.log(
      `[AnimationProcessing] Uploading video to Backblaze for job ${jobId}...`,
    );
    const uploadResult = await backblazeStorage.uploadVideoFromUrl(
      String(output),
      {
        keyPrefix: 'card-animations',
        contentType: 'video/mp4',
      },
    );

    console.log(
      `[AnimationProcessing] Video uploaded to Backblaze for job ${jobId}:`,
      uploadResult,
    );

    // Update the card record with animation data
    console.log(
      `[AnimationProcessing] Updating card ${cardId} with animation data...`,
    );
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
    await db
      .update(animationJobs)
      .set({
        status: 'complete',
        result: result,
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(animationJobs.id, jobId));

    console.log(
      `[AnimationProcessing] ✅ Animation job ${jobId} completed successfully`,
    );
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    console.error(
      `[AnimationProcessing] ❌ Animation job ${jobId} failed:`,
      error,
    );

    // Mark job as failed
    await db
      .update(animationJobs)
      .set({
        status: 'failed',
        error: errorMessage,
        updatedAt: new Date(),
      })
      .where(eq(animationJobs.id, jobId));

    throw error;
  }
}
