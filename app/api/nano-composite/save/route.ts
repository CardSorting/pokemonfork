import { NextRequest, NextResponse } from 'next/server';
import {
  backblazeStorage,
  generateImageFileName,
  validateBackblazeConfig,
} from '../../../../src/utils/backblaze';
import { db } from '../../../../src/db';
import { collectionCards, collections } from '../../../../src/db/schema';
import { and, eq } from 'drizzle-orm';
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
        source: 'nano_composite',
        collectionType: 'nano_composite',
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
      const savedCard = cardResult.data;

      // Create or get default nano collection and add the card to it
      try {
        // Check if user has a default nano composite collection
        const existingCollections = await db
          .select()
          .from(collections)
          .where(
            and(
              eq(collections.userId, session.user.id),
              eq(collections.type, 'nano_composite'),
            ),
          )
          .limit(1);

        let nanoCollection;
        if (existingCollections.length > 0) {
          nanoCollection = existingCollections[0];
        } else {
          // Create default nano collection
          const newCollection = await db
            .insert(collections)
            .values({
              name: 'My Nano Composites',
              description:
                'AI-generated image composites created with Nano Studio',
              type: 'nano_composite',
              userId: session.user.id,
              isPrivate: true,
              tags: ['nano', 'ai-generated', 'composites'],
            })
            .returning();
          nanoCollection = newCollection[0];
        }

        // Add the card to the nano collection
        await db.insert(collectionCards).values({
          collectionId: nanoCollection.id,
          cardId: savedCard.id,
          userId: session.user.id,
          position: 0, // Will be updated based on existing cards count
        });

        // Update collection card count
        await db
          .update(collections)
          .set({
            totalCards: (nanoCollection.totalCards || 0) + 1,
            updatedAt: new Date(),
          })
          .where(eq(collections.id, nanoCollection.id));
      } catch (collectionError) {
        console.warn('Failed to add card to nano collection:', collectionError);
        // Don't fail the entire operation if collection management fails
        // The card was successfully created and saved
      }

      return NextResponse.json({
        success: true,
        card: savedCard,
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
