// Pokemon-specific animation processor
import Replicate from 'replicate';
import { backblazeStorage } from '@utils/storage/backblaze';
import { cardQueries } from '../../../db/queries';
import { db } from '../../../db';
import { animationJobs } from '../../../db/schema/animation-jobs';
import { eq } from 'drizzle-orm';
import {
  AnimationProcessor,
  CardData,
  AnimationContext,
  AnimationResult,
  AnimationProcessingError,
} from '../types';

export class PokemonAnimationProcessor implements AnimationProcessor {
  readonly cardType = 'pokemon' as const;
  private replicate: Replicate;

  constructor() {
    this.replicate = new Replicate({
      auth: process.env.REPLICATE_API_TOKEN!,
    });
  }

  async generatePrompt(imageUrl: string, cardData: CardData): Promise<string> {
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

    const environment = typeEnvironments[cardData.type] || typeEnvironments.Normal;
    const action = typeActions[cardData.type] || typeActions.Normal;

    return `${cardData.name}, a ${cardData.type}-type ${cardData.supertype}, in a ${environment}. The Pokemon is ${action}. The camera slowly zooms in to capture the Pokemon's personality and power, with gentle environmental effects and atmospheric lighting that enhances the ${cardData.type}-type theme. Dynamic 3-5 second scene with smooth movements and cinematic quality.`;
  }

  async processAnimation(context: AnimationContext): Promise<AnimationResult> {
    const { job, workerId } = context;
    const { id: jobId, cardId, imageUrl, cardData } = job;

    try {
      // Generate Pokemon-specific animation prompt
      console.log(`[PokemonAnimation] Generating prompt for job ${jobId}...`);
      const animationPrompt = await this.generatePrompt(imageUrl, cardData);
      
      console.log(`[PokemonAnimation] Generated Pokemon prompt for job ${jobId}:`, animationPrompt);

      // Update job with generated prompt
      await db
        .update(animationJobs)
        .set({
          animationPrompt: animationPrompt,
          updatedAt: new Date(),
        })
        .where(eq(animationJobs.id, jobId));

      // Generate video using Replicate
      console.log(`[PokemonAnimation] Starting video generation for job ${jobId}...`);
      const output = await this.replicate.run('wan-video/wan-2.2-i2v-fast', {
        input: {
          image: imageUrl,
          prompt: animationPrompt,
        },
      });

      console.log(`[PokemonAnimation] Video generation completed for job ${jobId}`);

      // Save video to Backblaze
      console.log(`[PokemonAnimation] Uploading video to Backblaze for job ${jobId}...`);
      const uploadResult = await backblazeStorage.uploadVideoFromUrl(
        String(output),
        {
          keyPrefix: 'card-animations/pokemon',
          contentType: 'video/mp4',
        },
      );

      console.log(`[PokemonAnimation] Video uploaded for job ${jobId}`);

      // Update the card record
      await cardQueries.update(cardId, {
        animationUrl: uploadResult.url,
        animationKey: uploadResult.key,
        animationPrompt: animationPrompt,
        animatedAt: new Date(),
      });

      return {
        videoUrl: uploadResult.url || '',
        replicateUrl: String(output),
        uploadDetails: {
          key: uploadResult.key,
          size: uploadResult.size,
          contentType: uploadResult.contentType,
        },
      };

    } catch (error) {
      throw new AnimationProcessingError(
        `Pokemon animation processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        jobId,
        error instanceof Error ? error : undefined
      );
    }
  }
}