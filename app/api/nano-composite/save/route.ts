import { NextRequest, NextResponse } from 'next/server';
import {
  backblazeStorage,
  generateImageFileName,
  validateBackblazeConfig,
} from '../../../../src/utils/backblaze';

import { auth } from '../../../../auth';

export async function POST(request: NextRequest) {
  try {
    // Validate user authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 },
      );
    }

    // Validate Backblaze configuration
    validateBackblazeConfig();

    const formData = await request.formData();
    const imageData = formData.get('imageData') as string;
    const cardName = (formData.get('cardName') as string) || 'Nano Composite';

    if (!imageData) {
      return NextResponse.json(
        { error: 'Image data is required' },
        { status: 400 },
      );
    }

    // Validate image data format
    if (!imageData.startsWith('data:image/')) {
      return NextResponse.json(
        { error: 'Invalid image data format' },
        { status: 400 },
      );
    }

    // Extract base64 data from data URL
    const base64Data = imageData.split(',')[1];
    if (!base64Data) {
      return NextResponse.json(
        { error: 'Invalid base64 image data' },
        { status: 400 },
      );
    }

    // Generate unique filename
    const fileName = generateImageFileName(
      session.user.id,
      `${cardName}-nano`,
      'background',
    );

    try {
      // Upload to Backblaze
      const imageUrl = await backblazeStorage.uploadBase64Image(
        base64Data,
        fileName,
      );

      // Now save to gallery by calling the cards API
      const cardData = {
        name: cardName,
        description: `Nano Composite - AI-generated image composite created on ${
          new Date().toISOString().split('T')[0]
        }`,
        type: 'Colorless',
        supertype: 'Basic',
        backgroundImageUrl: imageUrl,
        isPublic: false,
        userId: session.user.id,
      };

      // Call the cards API to create the card
      const cardsResponse = await fetch(
        `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/cards`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            // We'll pass auth through the session context
          },
          body: JSON.stringify(cardData),
        },
      );

      if (!cardsResponse.ok) {
        const errorData = await cardsResponse.json();
        throw new Error(
          `Failed to save to gallery: ${
            errorData.message || cardsResponse.statusText
          }`,
        );
      }

      const cardResult = await cardsResponse.json();

      return NextResponse.json({
        success: true,
        card: cardResult.data,
        imageUrl,
      });
    } catch (uploadError) {
      console.error('Upload/gallery save error:', uploadError);
      throw new Error('Failed to save composite to gallery');
    }
  } catch (error) {
    console.error('Save to gallery error:', error);
    return NextResponse.json(
      {
        error: 'Failed to save to gallery',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 },
    );
  }
}
