// Baseball-specific animation processor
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

export class BaseballAnimationProcessor implements AnimationProcessor {
  readonly cardType = 'baseball' as const;
  private replicate: Replicate;

  constructor() {
    this.replicate = new Replicate({
      auth: process.env.REPLICATE_API_TOKEN!,
    });
  }

  async generatePrompt(imageUrl: string, cardData: CardData): Promise<string> {
    // Baseball-specific environments and actions
    const positionEnvironments: Record<string, string> = {
      Pitcher: 'professional baseball mound with stadium lighting and crowd atmosphere',
      Catcher: 'home plate area with defensive stance and protective gear gleaming',
      Batter: 'batter\'s box with focused intensity and bat ready position',
      Infielder: 'well-maintained infield dirt with perfect fielding stance',
      Outfielder: 'expansive outfield grass with running stride and glove ready',
      Player: 'classic baseball diamond with authentic stadium ambiance',
      Baseball: 'iconic baseball stadium with dramatic field lighting',
    };

    const positionActions: Record<string, string> = {
      Pitcher: 'winding up for a powerful pitch with perfect form and intense focus',
      Catcher: 'signaling to the pitcher with authoritative presence and quick reflexes',
      Batter: 'taking a powerful swing with perfect batting stance and follow-through',
      Infielder: 'making a spectacular diving catch or turning a smooth double play',
      Outfielder: 'sprinting to make an amazing catch with athletic grace and speed',
      Player: 'demonstrating fundamental baseball skills with professional technique',
      Baseball: 'showcasing athletic prowess and competitive spirit on the field',
    };

    // Use card type for position-based animations, fallback to 'Baseball' for generic
    const positionKey = cardData.type || 'Baseball';
    const environment = positionEnvironments[positionKey] || positionEnvironments.Baseball;
    const action = positionActions[positionKey] || positionActions.Baseball;

    return `${cardData.name}, a professional ${positionKey.toLowerCase()} player, in a ${environment}. The baseball player is ${action}. The camera captures the athletic intensity and skill with dynamic stadium lighting, crowd energy in the background, and smooth cinematic movement that showcases the player's talent and the excitement of America's pastime. High-quality 3-5 second sports animation with realistic baseball atmosphere.`;
  }

  async processAnimation(context: AnimationContext): Promise<AnimationResult> {
    const { job, workerId } = context;
    const { id: jobId, cardId, imageUrl, cardData } = job;

    try {
      // Generate baseball-specific animation prompt
      console.log(`[BaseballAnimation] Generating prompt for job ${jobId}...`);
      const animationPrompt = await this.generatePrompt(imageUrl, cardData);
      
      console.log(`[BaseballAnimation] Generated baseball prompt for job ${jobId}:`, animationPrompt);

      // Update job with generated prompt
      await db
        .update(animationJobs)
        .set({
          animationPrompt: animationPrompt,
          updatedAt: new Date(),
        })
        .where(eq(animationJobs.id, jobId));

      // Generate video using Replicate
      console.log(`[BaseballAnimation] Starting video generation for job ${jobId}...`);
      const output = await this.replicate.run('wan-video/wan-2.2-i2v-fast', {
        input: {
          image: imageUrl,
          prompt: animationPrompt,
        },
      });

      console.log(`[BaseballAnimation] Video generation completed for job ${jobId}`);

      // Save video to Backblaze
      console.log(`[BaseballAnimation] Uploading video to Backblaze for job ${jobId}...`);
      const uploadResult = await backblazeStorage.uploadVideoFromUrl(
        String(output),
        {
          keyPrefix: 'card-animations/baseball',
          contentType: 'video/mp4',
        },
      );

      console.log(`[BaseballAnimation] Video uploaded for job ${jobId}`);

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
        `Baseball animation processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        jobId,
        error instanceof Error ? error : undefined
      );
    }
  }
}