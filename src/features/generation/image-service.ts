import Replicate from 'replicate';
import { backblazeStorage } from '../../utils/storage/backblaze';
import { generateImagePrompt as generatePrompt } from '../prompts/image-prompts';

export async function generateImagePrompt(
  pokemonName: string,
  typeId: number,
  rarity: 'common' | 'uncommon' | 'rare',
): Promise<{ prompt: string; negativePrompt: string }> {
  return generatePrompt(pokemonName, typeId, rarity);
}

export async function generateAndStoreImages(
  prompt: string,
  negativePrompt?: string,
  numberOfImages = 1,
  model?: string,
  enforceStorage = true,
): Promise<{
  images: string[];
  thumbs: string[];
  stored: boolean;
  model: string;
}> {
  if (!prompt?.trim()) {
    throw new Error('Prompt is required');
  }

  if (!process.env.REPLICATE_API_TOKEN) {
    throw new Error('Replicate API token not configured');
  }

  const imageCountRaw = typeof numberOfImages === 'number' ? numberOfImages : 1;
  const imageCount = Math.max(1, Math.min(4, Math.floor(imageCountRaw)));

  const replicate = new Replicate({
    auth: process.env.REPLICATE_API_TOKEN,
  });

  const modelName = (model || 'qwen/qwen-image') as
    | `${string}/${string}`
    | `${string}/${string}:${string}`;

  // Generate images one by one since Qwen Image generates one image per call
  const imagesDataUrl: string[] = [];

  for (let i = 0; i < imageCount; i++) {
    try {
      const input: {
        prompt: string;
        num_inference_steps: number;
        aspect_ratio: string;
        guidance: number;
        output_format: string;
        output_quality: number;
        enhance_prompt: boolean;
        go_fast: boolean;
        image_size: string;
        negative_prompt?: string;
      } = {
        prompt: prompt.trim(),
        num_inference_steps: 50,
        aspect_ratio: '9:16', // Square for Pokemon cards
        guidance: 5,
        output_format: 'webp',
        output_quality: 90,
        enhance_prompt: false,
        go_fast: true,
        image_size: 'optimize_for_quality',
      };

      // Add negative prompt if provided
      if (negativePrompt?.trim()) {
        input.negative_prompt = negativePrompt.trim();
      }

      const output = (await replicate.run(modelName, { input })) as Array<{
        url: () => string;
      }>;

      if (output && output.length > 0) {
        // Fetch the image from the URL and convert to data URL
        const imageUrl = output[0].url();
        const response = await fetch(imageUrl);
        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const base64 = buffer.toString('base64');
        imagesDataUrl.push(`data:image/webp;base64,${base64}`);
      }
    } catch (error) {
      console.error(`Failed to generate image ${i + 1}:`, error);
      // Continue with other images if one fails
    }
  }

  if (imagesDataUrl.length === 0) {
    throw new Error('No images were generated');
  }

  if (backblazeStorage.isConfigured()) {
    const uploadedUrls: string[] = [];
    const uploadedThumbUrls: string[] = [];
    for (let index = 0; index < imagesDataUrl.length; index += 1) {
      const dataUrl = imagesDataUrl[index];
      try {
        const result = await backblazeStorage.uploadImageVariantsFromDataUrl(
          dataUrl,
          {
            keyPrefix: 'generated',
            webpQuality: 82,
            thumbWidth: 480,
          },
        );
        uploadedUrls.push(result.url || '');
        uploadedThumbUrls.push(result.thumbUrl || '');
      } catch (e) {
        // continue best-effort
      }
    }
    return {
      images: uploadedUrls.filter(Boolean),
      thumbs: uploadedThumbUrls.filter(Boolean),
      stored: true,
      model: modelName,
    };
  }

  if (enforceStorage) {
    throw new Error('Object storage is not configured');
  }

  return { images: imagesDataUrl, thumbs: [], stored: false, model: modelName };
}
