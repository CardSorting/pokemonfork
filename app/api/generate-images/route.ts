import { NextRequest, NextResponse } from 'next/server';
import { generateAndStoreImages } from '../../../src/features/generation/image-service';

type GenerateImagesRequest = {
  prompt: string;
  negativePrompt?: string;
  numberOfImages?: number;
  model?: string;
  enforceStorage?: boolean;
};

export async function POST(request: NextRequest) {
  try {
    const { prompt, negativePrompt, numberOfImages, model, enforceStorage }: GenerateImagesRequest =
      await request.json();

    const trimmedPrompt = (prompt || '').trim();

    if (!trimmedPrompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 },
      );
    }

    try {
      const res = await generateAndStoreImages(trimmedPrompt, negativePrompt, numberOfImages, model, enforceStorage);
      return NextResponse.json({ success: true, count: res.images.length, images: res.images, thumbs: res.thumbs, model: res.model, stored: res.stored });
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to generate images';
      const status = message.includes('Object storage is not configured') ? 503 : 500;
      return NextResponse.json({ error: message }, { status });
    }
  } catch (error) {
    console.error('Image generation error:', error);
    let message = 'Failed to generate images. Please try again.';
    if (error instanceof Error) {
      if (error.message.includes('API') || error.message.includes('token')) {
        message = 'Replicate API service not properly configured.';
      }
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}


