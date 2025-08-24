import Replicate from 'replicate';
import { backblazeStorage } from '../../utils/storage/backblaze';
import { generateImagePrompt as generatePrompt } from '../prompts/image-prompts';

export async function generateImagePrompt(
  pokemonName: string,
  typeId: number,
  rarity: 'common' | 'uncommon' | 'rare',
): Promise<{ prompt: string; negativePrompt: string }> {
  try {
    // Input validation
    const safePokemonName =
      typeof pokemonName === 'string' && pokemonName.trim()
        ? pokemonName.trim()
        : 'MysteryMon';
    const safeTypeId =
      typeof typeId === 'number' &&
      !isNaN(typeId) &&
      typeId >= 0 &&
      typeId <= 11
        ? Math.floor(typeId)
        : 11;
    const safeRarity = (['common', 'uncommon', 'rare'] as const).includes(
      rarity,
    )
      ? rarity
      : 'common';

    console.log(
      `[generateImagePrompt] Input validation: ${safePokemonName}, typeId: ${safeTypeId}, rarity: ${safeRarity}`,
    );

    const result = generatePrompt(safePokemonName, safeTypeId, safeRarity);

    // Validate output
    if (!result || typeof result.prompt !== 'string' || !result.prompt.trim()) {
      throw new Error('Generated prompt is invalid');
    }

    return {
      prompt: result.prompt.trim(),
      negativePrompt:
        typeof result.negativePrompt === 'string'
          ? result.negativePrompt.trim()
          : '',
    };
  } catch (error) {
    console.error('[generateImagePrompt] Error generating prompt:', error);
    // Emergency fallback
    return {
      prompt: `${
        pokemonName || 'MysteryMon'
      } Pokemon, standing proudly, mystical atmosphere, natural lighting, balanced colors`,
      negativePrompt: 'blurry, low quality, distorted',
    };
  }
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
  try {
    // Comprehensive input validation
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      throw new Error('Prompt is required and must be a non-empty string');
    }

    if (
      !process.env.REPLICATE_API_TOKEN ||
      !process.env.REPLICATE_API_TOKEN.trim()
    ) {
      throw new Error('Replicate API token not configured or empty');
    }

    const safePrompt = prompt.trim();
    const safeNegativePrompt =
      typeof negativePrompt === 'string' ? negativePrompt.trim() : undefined;
    const safeNumberOfImages =
      typeof numberOfImages === 'number' && !isNaN(numberOfImages)
        ? Math.max(1, Math.min(4, Math.floor(numberOfImages)))
        : 1;
    const safeModel =
      typeof model === 'string' && model.trim()
        ? model.trim()
        : 'qwen/qwen-image';

    console.log(
      `[generateAndStoreImages] Starting generation: ${safeNumberOfImages} images with model ${safeModel}`,
    );

    // Validate prompt length (avoid extremely long prompts)
    if (safePrompt.length > 2000) {
      console.warn(
        `[generateAndStoreImages] Prompt is very long (${safePrompt.length} chars), truncating`,
      );
      const truncatedPrompt = safePrompt.substring(0, 1900) + '...';
      return generateAndStoreImages(
        truncatedPrompt,
        safeNegativePrompt,
        safeNumberOfImages,
        safeModel,
        enforceStorage,
      );
    }

    let replicate: Replicate;
    try {
      replicate = new Replicate({
        auth: process.env.REPLICATE_API_TOKEN,
      });
    } catch (error) {
      throw new Error(
        `Failed to initialize Replicate client: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }

    // Validate and normalize model name
    let modelName: `${string}/${string}` | `${string}/${string}:${string}`;
    try {
      if (!safeModel.includes('/')) {
        throw new Error('Invalid model format');
      }
      modelName = safeModel as
        | `${string}/${string}`
        | `${string}/${string}:${string}`;
    } catch (error) {
      console.warn(
        `[generateAndStoreImages] Invalid model "${safeModel}", using fallback`,
      );
      modelName = 'qwen/qwen-image';
    }

    // Generate images one by one since Qwen Image generates one image per call
    const imagesDataUrl: string[] = [];
    const errors: string[] = [];

    for (let i = 0; i < safeNumberOfImages; i++) {
      try {
        console.log(
          `[generateAndStoreImages] Generating image ${
            i + 1
          }/${safeNumberOfImages}`,
        );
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
          prompt: safePrompt,
          num_inference_steps: 50,
          aspect_ratio: '9:16',
          guidance: 5,
          output_format: 'webp',
          output_quality: 90,
          enhance_prompt: false,
          go_fast: true,
          image_size: 'optimize_for_quality',
        };

        // Add negative prompt if provided
        if (safeNegativePrompt) {
          input.negative_prompt = safeNegativePrompt;
        }

        let output: any;
        try {
          output = await Promise.race([
            replicate.run(modelName, { input }),
            new Promise((_, reject) =>
              setTimeout(
                () => reject(new Error('Replicate API timeout')),
                120000,
              ),
            ), // 2 minute timeout
          ]);
        } catch (error) {
          throw new Error(
            `Replicate API call failed: ${
              error instanceof Error ? error.message : 'Unknown error'
            }`,
          );
        }

        // Validate output structure - Qwen-Image returns array of URL strings or FileOutput objects
        if (!output || !Array.isArray(output) || output.length === 0) {
          throw new Error('Invalid or empty output from Replicate API');
        }

        let imageUrl: string;
        const firstOutput = output[0];

        // Handle different output formats: string URL or FileOutput object
        if (typeof firstOutput === 'string') {
          imageUrl = firstOutput;
        } else if (
          firstOutput &&
          typeof firstOutput === 'object' &&
          'url' in firstOutput
        ) {
          // Handle FileOutput object format
          if (typeof firstOutput.url === 'function') {
            const urlResult = firstOutput.url();
            // Handle different return types from url() function
            if (typeof urlResult === 'string') {
              imageUrl = urlResult;
            } else if (
              urlResult &&
              urlResult.toString &&
              typeof urlResult.toString === 'function'
            ) {
              imageUrl = urlResult.toString();
            } else {
              throw new Error(
                `url() function returned invalid type: ${typeof urlResult}`,
              );
            }
          } else if (typeof firstOutput.url === 'string') {
            imageUrl = firstOutput.url;
          } else {
            throw new Error(
              `Invalid url property type: ${typeof firstOutput.url}`,
            );
          }
        } else {
          throw new Error(
            `Invalid image URL format from API - got type ${typeof firstOutput}: ${JSON.stringify(
              firstOutput,
            )}`,
          );
        }

        // Validate URL format
        try {
          new URL(imageUrl);
        } catch (error) {
          throw new Error(`Invalid image URL from API: ${imageUrl}`);
        }

        let response: Response;
        try {
          response = await Promise.race([
            fetch(imageUrl),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Image fetch timeout')), 30000),
            ),
          ]);

          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }
        } catch (error) {
          throw new Error(
            `Failed to fetch generated image: ${
              error instanceof Error ? error.message : 'Unknown error'
            }`,
          );
        }

        let arrayBuffer: ArrayBuffer;
        try {
          arrayBuffer = await response.arrayBuffer();
          if (!arrayBuffer || arrayBuffer.byteLength === 0) {
            throw new Error('Empty image data received');
          }
        } catch (error) {
          throw new Error(
            `Failed to read image data: ${
              error instanceof Error ? error.message : 'Unknown error'
            }`,
          );
        }

        try {
          const buffer = Buffer.from(arrayBuffer);
          const base64 = buffer.toString('base64');
          if (!base64 || base64.length === 0) {
            throw new Error('Failed to convert image to base64');
          }
          imagesDataUrl.push(`data:image/webp;base64,${base64}`);
          console.log(
            `[generateAndStoreImages] Successfully generated image ${i + 1}`,
          );
        } catch (error) {
          throw new Error(
            `Failed to process image data: ${
              error instanceof Error ? error.message : 'Unknown error'
            }`,
          );
        }
      } catch (error) {
        const errorMsg = `Failed to generate image ${
          i + 1
        }/${safeNumberOfImages}: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`;
        console.error(`[generateAndStoreImages] ${errorMsg}`);
        errors.push(errorMsg);
        // Continue with other images if one fails
      }
    }

    if (imagesDataUrl.length === 0) {
      const errorSummary =
        errors.length > 0 ? ` Errors: ${errors.join('; ')}` : '';
      throw new Error(`No images were generated successfully.${errorSummary}`);
    }

    if (errors.length > 0) {
      console.warn(
        `[generateAndStoreImages] Generated ${
          imagesDataUrl.length
        }/${safeNumberOfImages} images. Errors: ${errors.join('; ')}`,
      );
    } else {
      console.log(
        `[generateAndStoreImages] Successfully generated all ${imagesDataUrl.length} images`,
      );
    }

    if (backblazeStorage.isConfigured()) {
      console.log(
        `[generateAndStoreImages] Uploading ${imagesDataUrl.length} images to Backblaze`,
      );
      const uploadedUrls: string[] = [];
      const uploadedThumbUrls: string[] = [];
      const uploadErrors: string[] = [];

      for (let index = 0; index < imagesDataUrl.length; index += 1) {
        const dataUrl = imagesDataUrl[index];
        try {
          // Validate data URL format
          if (!dataUrl || !dataUrl.startsWith('data:image/')) {
            throw new Error('Invalid data URL format');
          }

          console.log(
            `[generateAndStoreImages] Uploading image ${index + 1}/${
              imagesDataUrl.length
            }`,
          );
          const result = await Promise.race([
            backblazeStorage.uploadImageVariantsFromDataUrl(dataUrl, {
              keyPrefix: 'generated',
              webpQuality: 82,
              thumbWidth: 480,
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Upload timeout')), 60000),
            ),
          ]);

          if (result && typeof result === 'object') {
            if (result.url && typeof result.url === 'string') {
              uploadedUrls.push(result.url);
            }
            if (result.thumbUrl && typeof result.thumbUrl === 'string') {
              uploadedThumbUrls.push(result.thumbUrl);
            }
          }

          console.log(
            `[generateAndStoreImages] Successfully uploaded image ${index + 1}`,
          );
        } catch (error) {
          const uploadError = `Failed to upload image ${index + 1}: ${
            error instanceof Error ? error.message : 'Unknown error'
          }`;
          console.error(`[generateAndStoreImages] ${uploadError}`);
          uploadErrors.push(uploadError);
          // Continue best-effort
        }
      }

      if (uploadErrors.length > 0) {
        console.warn(
          `[generateAndStoreImages] Upload errors: ${uploadErrors.join('; ')}`,
        );
      }

      return {
        images: uploadedUrls.filter(Boolean),
        thumbs: uploadedThumbUrls.filter(Boolean),
        stored: uploadedUrls.length > 0,
        model: modelName,
      };
    }

    if (enforceStorage) {
      throw new Error(
        'Object storage is not configured but enforceStorage is true',
      );
    }

    console.log(
      `[generateAndStoreImages] Returning ${imagesDataUrl.length} images without storage`,
    );
    return {
      images: imagesDataUrl,
      thumbs: [],
      stored: false,
      model: modelName,
    };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error occurred';
    console.error('[generateAndStoreImages] Critical error:', errorMessage);

    // If this is a configuration or validation error, don't retry
    if (
      errorMessage.includes('not configured') ||
      errorMessage.includes('required')
    ) {
      throw error;
    }

    // For other errors, provide more context
    throw new Error(`Image generation failed: ${errorMessage}`);
  }
}
