import PgBoss from 'pg-boss';
import { db } from '../../db';
import {
  specialAnimationJobs,
  specialAnimationPreferences,
  specialAnimationTemplates,
} from '../../db/schema/special-animation-queue';
import { claimedSpecialCards } from '../../db/schema/special-collection';
import { and, eq } from 'drizzle-orm';
import { CreditService } from '../../services/credit-service';
import { backblazeStorage } from '../../utils/storage/backblaze';

export interface AnimationJobData {
  userId: string;
  cardId: number;
  animationType: string;
  duration?: number;
  creditCost?: number;
  animationConfig?: any;
}

export interface AnimationResult {
  success: boolean;
  animationData?: any;
  error?: string;
  creditsDeducted?: number;
}

export class SpecialAnimationWorker {
  private boss: PgBoss;
  private static instance: SpecialAnimationWorker;
  private isStarted = false;

  constructor(boss: PgBoss) {
    this.boss = boss;
  }

  static getInstance(boss: PgBoss): SpecialAnimationWorker {
    if (!SpecialAnimationWorker.instance) {
      SpecialAnimationWorker.instance = new SpecialAnimationWorker(boss);
    }
    return SpecialAnimationWorker.instance;
  }

  async start(): Promise<void> {
    if (this.isStarted) return;

    console.log('[SpecialAnimationWorker] Starting animation worker...');

    // Register job handler
    await this.boss.work(
      'special-card-animation',
      this.processAnimationJob.bind(this),
    );

    this.isStarted = true;
    console.log(
      '[SpecialAnimationWorker] Animation worker started successfully',
    );
  }

  async stop(): Promise<void> {
    if (!this.isStarted) return;

    console.log('[SpecialAnimationWorker] Stopping animation worker...');
    await this.boss.stop();
    this.isStarted = false;
    console.log('[SpecialAnimationWorker] Animation worker stopped');
  }

  /**
   * Queue an animation job
   */
  async queueAnimation(
    data: AnimationJobData,
  ): Promise<{ success: boolean; jobId?: string; error?: string }> {
    try {
      // Validate user exists and card belongs to user, also check for existing animation
      const cardCheck = await db
        .select({
          cardId: claimedSpecialCards.id,
          ownerId: claimedSpecialCards.ownerId,
          cardName: claimedSpecialCards.cardName,
          rarity: claimedSpecialCards.rarity,
          animationUrl: claimedSpecialCards.animationUrl,
          animatedAt: claimedSpecialCards.animatedAt,
        })
        .from(claimedSpecialCards)
        .where(
          and(
            eq(claimedSpecialCards.id, data.cardId),
            eq(claimedSpecialCards.ownerId, data.userId),
          ),
        )
        .limit(1);

      if (cardCheck.length === 0) {
        return { success: false, error: 'Card not found or access denied' };
      }

      const card = cardCheck[0];

      // Check if card already has an animation
      if (card.animationUrl) {
        return {
          success: false,
          error: 'Card already has animation and cannot be re-animated',
        };
      }

      // Check user's animation limits
      const limitCheck = await this.checkAnimationLimits(data.userId);
      if (!limitCheck.allowed) {
        return { success: false, error: limitCheck.reason };
      }

      // Get animation template if specified
      let animationConfig = data.animationConfig;
      let creditCost = data.creditCost || 100;

      if (!animationConfig) {
        const template = await this.getAnimationTemplate(
          data.animationType,
          card.rarity,
        );
        if (template) {
          animationConfig = JSON.parse(template.animationConfig);
          creditCost = template.creditCost;
        }
      }

      // Generate unique job ID
      const jobId = `anim_${Date.now()}_${Math.random()
        .toString(36)
        .substring(7)}`;

      // Create job record in database
      await db.insert(specialAnimationJobs).values({
        jobId,
        userId: data.userId,
        cardId: data.cardId,
        animationType: data.animationType,
        duration: data.duration || 3000,
        creditCost,
        animationData: animationConfig ? JSON.stringify(animationConfig) : null,
        status: 'pending',
      });

      // Queue the job in pg-boss
      await this.boss.send(
        'special-card-animation',
        {
          jobId,
          userId: data.userId,
          cardId: data.cardId,
          animationType: data.animationType,
          duration: data.duration || 3000,
          creditCost,
          animationConfig,
        },
        {
          singletonKey: `card_${data.cardId}_${data.userId}`, // Prevent duplicate animations
          expireInSeconds: 60 * 30, // 30 minutes
        },
      );

      return { success: true, jobId };
    } catch (error) {
      console.error(
        '[SpecialAnimationWorker] Failed to queue animation:',
        error,
      );
      return { success: false, error: 'Failed to queue animation' };
    }
  }

  /**
   * Process animation job
   */
  private async processAnimationJob(jobs: PgBoss.Job<any>[]): Promise<void> {
    for (const job of jobs) {
      await this.processSingleJob(job);
    }
  }

  private async processSingleJob(
    job: PgBoss.Job<any>,
  ): Promise<AnimationResult> {
    const {
      jobId,
      userId,
      cardId,
      animationType,
      creditCost,
      animationConfig,
    } = job.data;

    try {
      console.log(`[SpecialAnimationWorker] Processing animation job ${jobId}`);

      // Update job status to processing
      await db
        .update(specialAnimationJobs)
        .set({
          status: 'processing',
          startedAt: new Date(),
          attempts: (job.data.attempts || 0) + 1,
        })
        .where(eq(specialAnimationJobs.jobId, jobId));

      // Deduct credits first
      const creditResult = await CreditService.deductCredits({
        userId,
        amount: creditCost || 100,
        reason: `Special Card Animation: ${animationType}`,
        metadata: {
          cardId,
          animationType,
          jobId,
        },
      });

      if (!creditResult.success) {
        throw new Error(`Credit deduction failed: ${creditResult.error}`);
      }

      // Update job with credit transaction
      await db
        .update(specialAnimationJobs)
        .set({
          creditTransactionId: String(creditResult.transactionId),
          creditsDeducted: true,
        })
        .where(eq(specialAnimationJobs.jobId, jobId));

      // Generate animation data based on type
      const animationData = await this.generateAnimationData(
        animationType,
        animationConfig,
        cardId,
      );

      // Update the special collection card with animation data
      if (animationData.type === 'video_animation') {
        await db
          .update(claimedSpecialCards)
          .set({
            animationUrl: animationData.video_url,
            animationKey: animationData.backblaze_key,
            animationPrompt: animationData.prompt,
            animatedAt: new Date(),
          })
          .where(eq(claimedSpecialCards.id, cardId));

        console.log(
          `[SpecialAnimationWorker] Updated card ${cardId} with animation data`,
        );
      }

      // Mark job as completed
      await db
        .update(specialAnimationJobs)
        .set({
          status: 'completed',
          completedAt: new Date(),
          animationData: JSON.stringify(animationData),
          completed: true,
        })
        .where(eq(specialAnimationJobs.jobId, jobId));

      // Update user's daily usage
      await this.updateDailyUsage(userId);

      console.log(
        `[SpecialAnimationWorker] Animation job ${jobId} completed successfully`,
      );

      return {
        success: true,
        animationData,
        creditsDeducted: creditCost,
      };
    } catch (error) {
      console.error(
        `[SpecialAnimationWorker] Animation job ${jobId} failed:`,
        error,
      );

      // Update job status to failed
      await db
        .update(specialAnimationJobs)
        .set({
          status: 'failed',
          lastError: error instanceof Error ? error.message : 'Unknown error',
        })
        .where(eq(specialAnimationJobs.jobId, jobId));

      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Animation processing failed',
      };
    }
  }

  /**
   * Check if user can create more animations today
   */
  private async checkAnimationLimits(
    userId: string,
  ): Promise<{ allowed: boolean; reason?: string }> {
    try {
      const preferences = await db
        .select()
        .from(specialAnimationPreferences)
        .where(eq(specialAnimationPreferences.userId, userId))
        .limit(1);

      if (preferences.length === 0) {
        // Create default preferences
        await db.insert(specialAnimationPreferences).values({
          userId,
          dailyAnimationLimit: 10,
          animationsUsedToday: 0,
        });
        return { allowed: true };
      }

      const pref = preferences[0];
      const today = new Date().toDateString();
      const lastReset = new Date(pref.lastUsageReset).toDateString();

      // Reset daily counter if it's a new day
      if (today !== lastReset) {
        await db
          .update(specialAnimationPreferences)
          .set({
            animationsUsedToday: 0,
            lastUsageReset: new Date(),
          })
          .where(eq(specialAnimationPreferences.userId, userId));
        return { allowed: true };
      }

      // Check daily limit
      if (pref.animationsUsedToday >= pref.dailyAnimationLimit) {
        return {
          allowed: false,
          reason: `Daily animation limit reached (${pref.dailyAnimationLimit}). Try again tomorrow.`,
        };
      }

      return { allowed: true };
    } catch (error) {
      console.error(
        '[SpecialAnimationWorker] Failed to check animation limits:',
        error,
      );
      return { allowed: true }; // Allow on error to prevent blocking
    }
  }

  /**
   * Get animation template by type and rarity
   */
  private async getAnimationTemplate(animationType: string, _rarity?: string) {
    try {
      const templates = await db
        .select()
        .from(specialAnimationTemplates)
        .where(
          and(
            eq(specialAnimationTemplates.animationType, animationType),
            eq(specialAnimationTemplates.isActive, true),
            // Add rarity filter if provided
          ),
        )
        .limit(1);

      return templates.length > 0 ? templates[0] : null;
    } catch (error) {
      console.error(
        '[SpecialAnimationWorker] Failed to get animation template:',
        error,
      );
      return null;
    }
  }

  /**
   * Generate animation data using FAL AI Veo 3 Fast image-to-video API
   */
  private async generateAnimationData(
    animationType: string,
    config?: any,
    cardId?: number,
  ) {
    const baseConfig = config || {};

    try {
      // Import FAL client
      const { fal } = await import('@fal-ai/client');

      // Get card image URL - we need to fetch the card details
      const cardImageUrl = await this.getCardImageUrl(cardId);
      if (!cardImageUrl) {
        throw new Error('Card image URL not found');
      }

      // Convert card image to 16:9 aspect ratio for Veo 3 Fast compatibility
      console.log(
        `[Veo3 Animation] Converting card image to 16:9 aspect ratio...`,
      );
      const convertedImageUrl = await this.convertTo16x9(cardImageUrl);
      console.log(
        `[Veo3 Animation] Image converted successfully: ${convertedImageUrl}`,
      );

      // Generate animation prompt based on type
      const prompt = this.generateAnimationPrompt(animationType, baseConfig);

      // Call FAL AI Veo 3 Fast image-to-video API
      const result = await fal.subscribe('fal-ai/veo3/fast/image-to-video', {
        input: {
          image_url: convertedImageUrl,
          prompt: prompt,
          duration: baseConfig.duration || '8s',
          generate_audio: baseConfig.generate_audio !== false,
          resolution: baseConfig.resolution || '720p',
        },
        logs: true,
        onQueueUpdate: update => {
          if (update.status === 'IN_PROGRESS') {
            console.log(
              `[Veo3 Animation] ${animationType}: ${update.logs
                ?.map(log => log.message)
                .join(', ')}`,
            );
          }
        },
      });

      // Upload video to Backblaze for permanent storage
      const falVideoUrl = result.data.video.url;
      let finalVideoUrl = falVideoUrl;
      let backblazeKey: string | null = null;
      let fileSize: number | undefined = undefined;

      try {
        console.log(
          `[FAL Animation] Uploading video to Backblaze: ${falVideoUrl}`,
        );

        const uploadResult = await backblazeStorage.uploadVideoFromUrl(
          falVideoUrl,
          {
            keyPrefix: `special-animations/${animationType}`,
            contentType: 'video/mp4',
          },
        );

        if (uploadResult.url) {
          finalVideoUrl = uploadResult.url;
          backblazeKey = uploadResult.key;
          fileSize = uploadResult.size;
          console.log(
            `[FAL Animation] Video uploaded to Backblaze: ${uploadResult.url}`,
          );
        } else {
          console.warn(
            `[FAL Animation] Backblaze upload succeeded but no public URL returned, using FAL AI URL`,
          );
        }
      } catch (uploadError) {
        console.error(
          `[FAL Animation] Failed to upload to Backblaze, using FAL AI URL:`,
          uploadError,
        );
        // Continue with FAL AI URL as fallback
      }

      return {
        type: 'video_animation',
        animationType,
        video_url: finalVideoUrl, // Use Backblaze URL if available, otherwise FAL AI URL
        backblaze_key: backblazeKey,
        fal_original_url: falVideoUrl, // Keep original for debugging
        prompt: prompt, // Use the prompt we generated
        // Note: Veo 3 Fast doesn't return seed or prompt in response
        originalImageUrl: cardImageUrl,
        convertedImageUrl: convertedImageUrl,
        metadata: {
          duration: baseConfig.duration || '8s',
          generate_audio: baseConfig.generate_audio !== false,
          resolution: baseConfig.resolution || '720p',
          file_size: fileSize,
          storage_provider: backblazeKey ? 'backblaze' : 'fal-ai',
          aspect_ratio_conversion: {
            original: '747/1038',
            target: '16/9',
            method: 'padding',
            background_color: '#000000',
          },
        },
      };
    } catch (error) {
      console.error(
        `[Veo3 Animation] Failed to generate ${animationType} animation:`,
        error,
      );

      // Fallback to basic animation data if FAL API fails
      return {
        type: 'fallback',
        animationType,
        error: error instanceof Error ? error.message : 'Unknown error',
        fallback_data: this.generateFallbackAnimation(
          animationType,
          baseConfig,
        ),
      };
    }
  }

  /**
   * Generate animation prompt based on animation type for Veo 3 Fast model
   * Prompts should describe action, style, camera motion, and ambiance
   * Focus on bringing the existing image to life without changing its content
   */
  private generateAnimationPrompt(animationType: string, config?: any): string {
    const baseConfig = config || {};

    switch (animationType) {
      case 'sparkle':
        return (
          baseConfig.customPrompt ||
          'Action: Magical sparkles and light particles emerge and float around the image, following natural contours and highlights. Style: Ethereal and mystical with gentle, flowing movements. Camera motion: Subtle zoom-in to focus on sparkle details. Ambiance: Enchanted and magical atmosphere with soft, warm lighting.'
        );

      case 'glow':
        return (
          baseConfig.customPrompt ||
          'Action: A warm, ethereal glow pulses and emanates from within the image, following existing highlights and light sources. Style: Luminous and breathing with gentle pulsing rhythm. Camera motion: Static with slight focus breathing effect. Ambiance: Mystical and mesmerizing with warm, golden atmosphere.'
        );

      case 'rotate':
        return (
          baseConfig.customPrompt ||
          'Action: The image rotates smoothly in 3D space, showcasing depth and dimension while preserving all original elements. Style: Elegant spinning motion with natural weight and momentum. Camera motion: Orbital movement around the rotating image. Ambiance: Dynamic and engaging with dramatic lighting that follows the rotation.'
        );

      case 'bounce':
        return (
          baseConfig.customPrompt ||
          'Action: The image exhibits gentle bouncing motion, floating weightlessly in space while maintaining its original composition. Style: Natural physics with subtle up and down movements. Camera motion: Slight tracking to follow the bounce rhythm. Ambiance: Playful and energetic with soft, ambient lighting.'
        );

      case 'flow':
        return (
          baseConfig.customPrompt ||
          'Action: Elements within the image flow and move naturally, following existing lines, curves, and energy patterns already present. Style: Organic movement with graceful swaying motions that respect the original artwork. Camera motion: Gentle pan to follow the flow direction. Ambiance: Dynamic and alive with natural, flowing atmosphere.'
        );

      case 'energy':
        return (
          baseConfig.customPrompt ||
          'Action: Dynamic energy effects flow through and around the image, following existing power lines, focal points, and energy patterns. Style: Electric and powerful with swirling energy waves that enhance the original composition. Camera motion: Dynamic zoom and pan to follow energy flow. Ambiance: Intense and mystical with electric, charged atmosphere.'
        );

      default:
        return (
          baseConfig.customPrompt ||
          'Action: The image subtly comes to life with gentle movement following its natural composition and existing elements. Style: Organic and graceful with subtle animations that preserve the original artwork. Camera motion: Minimal movement to maintain focus on the image. Ambiance: Calm and harmonious with balanced, natural lighting.'
        );
    }
  }

  /**
   * Get card image URL from database
   */
  private async getCardImageUrl(cardId?: number): Promise<string | null> {
    if (!cardId) return null;

    try {
      const cardData = await db
        .select({
          imageUrl: claimedSpecialCards.imageUrl,
          cardName: claimedSpecialCards.cardName,
        })
        .from(claimedSpecialCards)
        .where(eq(claimedSpecialCards.id, cardId))
        .limit(1);

      if (cardData.length === 0) {
        return null;
      }

      return cardData[0].imageUrl;
    } catch (error) {
      console.error(
        '[SpecialAnimationWorker] Failed to get card image URL:',
        error,
      );
      return null;
    }
  }

  /**
   * Convert card image to 16:9 aspect ratio by adding padding
   * This preserves the entire card content without cropping
   */
  private async convertTo16x9(imageUrl: string): Promise<string> {
    try {
      // Import FAL client for image processing
      const { fal } = await import('@fal-ai/client');

      // Use FAL's image processing to add padding and convert to 16:9
      const result = await fal.subscribe('fal-ai/imageutils/resize', {
        input: {
          image_url: imageUrl,
          width: 1920, // 16:9 at 1080p width
          height: 1080, // 16:9 at 1080p height
          mode: 'pad', // Add padding instead of cropping
          background_color: '#000000', // Black background for padding
          maintain_aspect_ratio: true,
        },
        logs: true,
        onQueueUpdate: update => {
          if (update.status === 'IN_PROGRESS') {
            console.log(
              `[Image Processing] Converting to 16:9: ${update.logs
                ?.map(log => log.message)
                .join(', ')}`,
            );
          }
        },
      });

      return result.data.image.url;
    } catch (error) {
      console.error(
        '[SpecialAnimationWorker] Failed to convert image to 16:9:',
        error,
      );
      // Return original URL as fallback
      return imageUrl;
    }
  }

  /**
   * Generate fallback animation data if FAL API fails
   */
  private generateFallbackAnimation(animationType: string, config?: any) {
    const baseConfig = config || {};

    switch (animationType) {
      case 'sparkle':
        return {
          type: 'sparkle',
          particles: baseConfig.particles || 20,
          colors: baseConfig.colors || [
            '#FFD700',
            '#FFA500',
            '#FF69B4',
            '#00CED1',
          ],
          duration: baseConfig.duration || 3000,
          intensity: baseConfig.intensity || 'medium',
        };

      case 'glow':
        return {
          type: 'glow',
          color: baseConfig.color || '#FFD700',
          intensity: baseConfig.intensity || 0.8,
          pulseSpeed: baseConfig.pulseSpeed || 1000,
          duration: baseConfig.duration || 3000,
        };

      case 'rotate':
        return {
          type: 'rotate',
          direction: baseConfig.direction || 'clockwise',
          speed: baseConfig.speed || 1,
          degrees: baseConfig.degrees || 360,
          duration: baseConfig.duration || 3000,
        };

      case 'bounce':
        return {
          type: 'bounce',
          height: baseConfig.height || 20,
          speed: baseConfig.speed || 500,
          bounces: baseConfig.bounces || 3,
          duration: baseConfig.duration || 3000,
        };

      default:
        return {
          type: 'fade',
          duration: 3000,
        };
    }
  }

  /**
   * Update user's daily animation usage
   */
  private async updateDailyUsage(userId: string) {
    try {
      const current = await db
        .select({ count: specialAnimationPreferences.animationsUsedToday })
        .from(specialAnimationPreferences)
        .where(eq(specialAnimationPreferences.userId, userId))
        .limit(1);

      if (current.length > 0) {
        await db
          .update(specialAnimationPreferences)
          .set({
            animationsUsedToday: current[0].count + 1,
          })
          .where(eq(specialAnimationPreferences.userId, userId));
      }
    } catch (error) {
      console.error(
        '[SpecialAnimationWorker] Failed to update daily usage:',
        error,
      );
    }
  }

  /**
   * Check if a card can be animated (doesn't already have animation)
   */
  async canCardBeAnimated(
    cardId: number,
    userId: string,
  ): Promise<{ canAnimate: boolean; reason?: string; animationUrl?: string }> {
    try {
      const cardCheck = await db
        .select({
          cardId: claimedSpecialCards.id,
          ownerId: claimedSpecialCards.ownerId,
          animationUrl: claimedSpecialCards.animationUrl,
          animatedAt: claimedSpecialCards.animatedAt,
        })
        .from(claimedSpecialCards)
        .where(
          and(
            eq(claimedSpecialCards.id, cardId),
            eq(claimedSpecialCards.ownerId, userId),
          ),
        )
        .limit(1);

      if (cardCheck.length === 0) {
        return {
          canAnimate: false,
          reason: 'Card not found or access denied',
        };
      }

      const card = cardCheck[0];

      if (card.animationUrl) {
        return {
          canAnimate: false,
          reason: 'Card already has animation',
          animationUrl: card.animationUrl,
        };
      }

      return { canAnimate: true };
    } catch (error) {
      console.error(
        '[SpecialAnimationWorker] Failed to check card animation status:',
        error,
      );
      return {
        canAnimate: false,
        reason: 'Failed to check animation status',
      };
    }
  }

  /**
   * Get job status
   */
  async getJobStatus(jobId: string): Promise<any> {
    try {
      const result = await db
        .select()
        .from(specialAnimationJobs)
        .where(eq(specialAnimationJobs.jobId, jobId))
        .limit(1);

      return result.length > 0 ? result[0] : null;
    } catch (error) {
      console.error(
        '[SpecialAnimationWorker] Failed to get job status:',
        error,
      );
      return null;
    }
  }
}
