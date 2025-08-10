import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { backblazeStorage } from '../../../src/utils/storage/backblaze';

type GenerateImagesRequest = {
  prompt: string;
  numberOfImages?: number;
  model?: string;
  enforceStorage?: boolean;
};

export async function POST(request: NextRequest) {
  try {
    const { prompt, numberOfImages, model, enforceStorage }: GenerateImagesRequest =
      await request.json();

    const trimmedPrompt = (prompt || '').trim();

    if (!trimmedPrompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 },
      );
    }

    if (!process.env.GOOGLE_AI_API_KEY) {
      return NextResponse.json(
        { error: 'Google AI API key not configured' },
        { status: 500 },
      );
    }

    const imageCountRaw = typeof numberOfImages === 'number' ? numberOfImages : 1;
    // Imagen preview models typically support up to 4 images per request
    const imageCount = Math.max(1, Math.min(4, Math.floor(imageCountRaw)));

    const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_AI_API_KEY });

    const modelName = model || 'imagen-4.0-generate-preview-06-06';

    const response = await ai.models.generateImages({
      model: modelName,
      prompt: trimmedPrompt,
      config: {
        numberOfImages: imageCount,
      },
    } as any);

    const images: string[] = [];
    // response.generatedImages -> each contains image.imageBytes (base64)
    for (const generated of (response as any).generatedImages ?? []) {
      const imageBytes: string | undefined = generated?.image?.imageBytes;
      if (typeof imageBytes === 'string' && imageBytes.length > 0) {
        images.push(`data:image/png;base64,${imageBytes}`);
      }
    }

    if (images.length === 0) {
      return NextResponse.json(
        { error: 'No images were generated' },
        { status: 502 },
      );
    }

    // If Backblaze is configured, upload images as optimized WebP + thumbnail
    if (backblazeStorage.isConfigured()) {
      const uploadedUrls: string[] = [];
      const uploadedThumbUrls: string[] = [];
      for (let index = 0; index < images.length; index += 1) {
        const dataUrl = images[index];
        try {
          const result = await (backblazeStorage as any).uploadImageVariantsFromDataUrl(dataUrl, {
            keyPrefix: 'generated',
            webpQuality: 82,
            thumbWidth: 480,
          });
          uploadedUrls.push(result.url || '');
          uploadedThumbUrls.push(result.thumbUrl || '');
        } catch (e) {
          console.error('Backblaze upload failed for image', index, e);
        }
      }

      return NextResponse.json({
        success: true,
        count: uploadedUrls.length,
        images: uploadedUrls.filter(Boolean),
        thumbs: uploadedThumbUrls.filter(Boolean),
        model: modelName,
        stored: true,
      });
    }

    // If storage is enforced but not configured, return an error
    if (enforceStorage) {
      return NextResponse.json(
        {
          success: false,
          error: 'Object storage is not configured',
          code: 'STORAGE_NOT_CONFIGURED',
        },
        { status: 503 },
      );
    }

    // Fallback: return data URLs (not ideal; larger egress)
    return NextResponse.json({
      success: true,
      count: images.length,
      images,
      model: modelName,
      stored: false,
    });
  } catch (error) {
    console.error('Image generation error:', error);
    let message = 'Failed to generate images. Please try again.';
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        message = 'Google AI service not properly configured.';
      }
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}


