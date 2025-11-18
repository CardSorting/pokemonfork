/* eslint-disable no-console */
import { GoogleGenAI } from '@google/genai';
import { Job, Worker } from 'bullmq';

import {
  NANO_COMPOSITE_QUEUE,
  NanoCompositeJobData,
  NanoCompositeJobResult,
} from '../lib/queues-nano';
import redis from '../lib/redis';

// Cache for template images to reduce downloads
const templateImageCache = new Map<string, string>();
const CACHE_TTL = 1000 * 60 * 30; // 30 minutes

// Initialize Google GenAI
const ai = new GoogleGenAI({
  apiKey: process.env.GOOGLE_GENAI_API_KEY,
});

// Rate limiting: Track user requests per minute
const userRateLimit = new Map<string, { count: number; resetTime: number }>();

export const nanoCompositeWorker = new Worker<
  NanoCompositeJobData,
  NanoCompositeJobResult
>(
  NANO_COMPOSITE_QUEUE,
  async (job: Job<NanoCompositeJobData, NanoCompositeJobResult>) => {
    const { userId, secondImageData, templateImageUrl } = job.data;

    try {
      // Update progress
      await job.updateProgress(10);

      // Check rate limiting with improved memory management
      const rateLimitKey = userId;
      const now = Date.now();
      const userLimit = userRateLimit.get(rateLimitKey);

      if (userLimit && now < userLimit.resetTime) {
        if (userLimit.count >= 15) {
          // Slightly increased limit: 15 requests per minute per user
          throw new Error(
            'Rate limit exceeded. Please wait before making another request.',
          );
        }
        userLimit.count++;
      } else {
        userRateLimit.set(rateLimitKey, { count: 1, resetTime: now + 60000 });
      }

      await job.updateProgress(20);

      // Get template image from cache or download with error handling
      let templateBase64: string;
      const cachedTemplate = templateImageCache.get(templateImageUrl);

      if (cachedTemplate) {
        templateBase64 = cachedTemplate;
      } else {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout for downloads

        try {
          const templateResponse = await fetch(templateImageUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (compatible; NanoCompositeBot/1.0)',
            },
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          if (!templateResponse.ok) {
            throw new Error(
              `Failed to download template image: ${templateResponse.status}`,
            );
          }

          const templateBuffer = await templateResponse.arrayBuffer();
          templateBase64 = Buffer.from(templateBuffer).toString('base64');

          // Cache the template image with size limit
          if (templateImageCache.size < 100) {
            // Limit cache to 100 entries
            templateImageCache.set(templateImageUrl, templateBase64);

            // Set timeout to clear cache
            setTimeout(() => {
              templateImageCache.delete(templateImageUrl);
            }, CACHE_TTL);
          }
        } catch (fetchError) {
          clearTimeout(timeoutId);
          throw new Error(
            `Template download failed: ${
              fetchError instanceof Error ? fetchError.message : 'Unknown error'
            }`,
          );
        }
      }

      await job.updateProgress(40);

      // Validate and prepare second image data
      if (!secondImageData.startsWith('data:image/')) {
        throw new Error('Invalid second image data format');
      }

      const secondImageBase64 = secondImageData.split(',')[1];
      if (!secondImageBase64) {
        throw new Error('Invalid base64 image data');
      }

      await job.updateProgress(50);

      // Create the prompt for compositing
      const prompt = [
        {
          text: 'Add the second image on the first image, keeping the color and background of the second image. Blend them naturally.',
        },
        {
          inlineData: {
            mimeType: 'image/png',
            data: templateBase64,
          },
        },
        {
          inlineData: {
            mimeType: 'image/png',
            data: secondImageBase64,
          },
        },
      ];

      // Generate the composited image with improved timeout and error handling
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(
          () => reject(new Error('Request timeout - AI service took too long')),
          45000,
        ); // Increased to 45 seconds
      });

      const generatePromise = ai.models.generateContent({
        model: 'gemini-2.0-flash-exp',
        contents: prompt,
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const response = (await Promise.race([
        generatePromise,
        timeoutPromise,
      ])) as any;

      await job.updateProgress(80);

      // Extract the generated image with better validation
      const candidate = response.candidates?.[0];
      if (!candidate || !candidate.content?.parts) {
        throw new Error(
          'No image generated from Gemini - invalid response structure',
        );
      }

      let compositedImageData: string | null = null;
      for (const part of candidate.content.parts) {
        if (part.inlineData && part.inlineData.data) {
          compositedImageData = part.inlineData.data;
          break;
        }
      }

      if (!compositedImageData) {
        throw new Error(
          'No image data found in Gemini response - empty content',
        );
      }

      await job.updateProgress(100);

      // Return success result
      const result: NanoCompositeJobResult = {
        success: true,
        imageData: `data:image/png;base64,${compositedImageData}`,
      };

      return result;
    } catch (error) {
      console.error('Nano composite error:', error);

      const result: NanoCompositeJobResult = {
        success: false,
        error:
          error instanceof Error ? error.message : 'Unknown error occurred',
      };

      return result;
    }
  },
  {
    connection: redis,
    concurrency: 5, // Increased concurrency: Process up to 5 jobs concurrently for better throughput
    limiter: {
      max: 100, // Increased to 100 jobs per minute total
      duration: 1000 * 60, // per minute
    },
  },
);

// Worker event handlers
nanoCompositeWorker.on('completed', job => {
  console.log(
    `Nano composite job ${job.id} completed for user ${job.data.userId}`,
  );
});

nanoCompositeWorker.on('failed', (job, err) => {
  console.error(
    `Nano composite job ${job?.id} failed for user ${job?.data?.userId}:`,
    err,
  );
});

nanoCompositeWorker.on('error', err => {
  console.error('Nano composite worker error:', err);
});

// Clean up rate limiting data periodically
setInterval(() => {
  const now = Date.now();
  for (const [userId, limit] of userRateLimit.entries()) {
    if (now > limit.resetTime) {
      userRateLimit.delete(userId);
    }
  }
}, 60000); // Clean every minute

export default nanoCompositeWorker;
