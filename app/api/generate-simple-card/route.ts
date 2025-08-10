import { NextRequest, NextResponse } from 'next/server';
import { generateSimpleCardData } from '../../../src/features/generation/card-service';

export async function POST(request: NextRequest) {
  try {
    const { pokemonName } = await request.json();

    if (!pokemonName?.trim()) {
      return NextResponse.json(
        { error: 'Pokemon name is required' },
        { status: 400 }
      );
    }

    const cardData = await generateSimpleCardData(pokemonName.trim());
    return NextResponse.json(cardData);
  } catch (error) {
    console.error('AI generation error:', error);

    let errorMessage = 'Failed to generate card. Please try again.';
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        errorMessage = 'Google AI service not properly configured.';
      } else if (error.message.includes('parse')) {
        errorMessage = 'AI returned invalid data. Please try again.';
      } else if (error.message.includes('No response')) {
        errorMessage = 'AI service temporarily unavailable. Please try again.';
      }
    }

    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}