import Replicate from 'replicate';
import { backblazeStorage } from '../../utils/storage/backblaze';

export async function generateAndEditImage(
  baseImageUrl: string,
  editPrompt: string,
  outputQuality = 80,
): Promise<{ images: string[]; thumbs: string[]; stored: boolean }> {
  try {
    if (!process.env.REPLICATE_API_TOKEN) {
      throw new Error('Replicate API token not configured');
    }

    const replicate = new Replicate({
      auth: process.env.REPLICATE_API_TOKEN,
    });

    const input = {
      image: baseImageUrl,
      prompt: editPrompt,
      output_quality: outputQuality,
    };

    console.log(
      `[generateAndEditImage] Editing image with prompt: ${editPrompt}`,
    );

    const output = await Promise.race([
      replicate.run('qwen/qwen-image-edit', { input }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Image editing timeout')), 120000),
      ),
    ]);

    if (!output || !Array.isArray(output) || output.length === 0) {
      throw new Error('No output from image editing');
    }

    const images: string[] = [];
    const thumbs: string[] = [];

    // Process each edited image
    for (let i = 0; i < output.length; i++) {
      const item = output[i];

      // Get URL from FileOutput object
      let imageUrl: string;
      if (typeof item.url === 'function') {
        imageUrl = item.url();
      } else if (typeof item.url === 'string') {
        imageUrl = item.url;
      } else if (typeof item === 'string') {
        imageUrl = item;
      } else {
        throw new Error(`Invalid output format: ${typeof item}`);
      }

      // Validate URL format
      try {
        new URL(imageUrl);
      } catch (error) {
        throw new Error(`Invalid image URL from editing API: ${imageUrl}`);
      }

      // Fetch and convert to data URL
      const response = await Promise.race([
        fetch(imageUrl),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Image fetch timeout')), 30000),
        ),
      ]);

      if (!response.ok) {
        throw new Error(`Failed to fetch edited image: ${response.statusText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      if (!arrayBuffer || arrayBuffer.byteLength === 0) {
        throw new Error('Empty image data received');
      }

      const buffer = Buffer.from(arrayBuffer);
      const base64 = buffer.toString('base64');
      const dataUrl = `data:image/webp;base64,${base64}`;

      // Upload to storage if configured
      if (backblazeStorage.isConfigured()) {
        const result = await Promise.race([
          backblazeStorage.uploadImageVariantsFromDataUrl(dataUrl, {
            keyPrefix: 'baseball-cards',
            webpQuality: outputQuality,
            thumbWidth: 480,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Upload timeout')), 60000),
          ),
        ]);

        if (result?.url) images.push(result.url);
        if (result?.thumbUrl) thumbs.push(result.thumbUrl);
      } else {
        images.push(dataUrl);
      }
    }

    return {
      images,
      thumbs,
      stored: backblazeStorage.isConfigured() && images.length > 0,
    };
  } catch (error) {
    console.error('[generateAndEditImage] Error:', error);
    throw new Error(
      `Image editing failed: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`,
    );
  }
}
