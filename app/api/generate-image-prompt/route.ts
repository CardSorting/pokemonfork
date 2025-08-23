import { NextRequest, NextResponse } from 'next/server';
import { generateImagePrompt } from '../../../src/features/prompts/image-prompts';

type GenerateImagePromptRequest = {
  pokemonName: string;
  typeId: number;
  rarity: 'common' | 'uncommon' | 'rare';
  packSlug?: string;
};

export async function POST(request: NextRequest) {
  try {
    const { pokemonName, typeId, rarity, packSlug }: GenerateImagePromptRequest = await request.json();

    if (!pokemonName || !typeId || !rarity) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    const promptResult = generateImagePrompt(pokemonName, typeId, rarity, { packSlug });

    return NextResponse.json({ 
      prompt: promptResult.prompt,
      negativePrompt: promptResult.negativePrompt 
    });
  } catch (error) {
    console.error('Error generating image prompt:', error);
    return NextResponse.json({ error: 'Failed to generate image prompt' }, { status: 500 });
  }
}
