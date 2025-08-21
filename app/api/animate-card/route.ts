import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Replicate from 'replicate';
import { backblazeStorage } from '@utils/storage/backblaze';
import { cardQueries } from '../../../src/db/queries';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN!,
});

interface CardData {
  name: string;
  type: string;
  supertype: string;
  subtype?: string;
  dexEntry?: string;
}

async function generateAnimationPrompt(imageUrl: string, cardData: CardData): Promise<string> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  
  try {
    // Fetch the image and convert to base64
    const response = await fetch(imageUrl);
    const imageArrayBuffer = await response.arrayBuffer();
    const base64ImageData = Buffer.from(imageArrayBuffer).toString('base64');

    // Create a detailed prompt for animation based on the card data
    const contextPrompt = `This is a Pokemon card image for "${cardData.name}", a ${cardData.type}-type ${cardData.supertype}${cardData.subtype ? ` (${cardData.subtype})` : ''}. 

${cardData.dexEntry ? `Pokedex entry: "${cardData.dexEntry}"` : ''}

Please analyze this Pokemon card image and create a detailed animation prompt that would bring this Pokemon to life in a dynamic scene. Consider:
1. The Pokemon's type (${cardData.type}) and what natural environment or setting would suit them
2. The Pokemon's appearance and what kind of movements or actions they might do
3. Environmental elements that would enhance the scene (weather, lighting, background movement)
4. Camera movements that would make the scene more cinematic

Create a prompt that describes a 3-5 second animation scene where the Pokemon is the main focus, showing personality and movement appropriate to their type and appearance. Keep it suitable for a video generation AI model.`;

    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: 'image/jpeg',
          data: base64ImageData,
        },
      },
      { text: contextPrompt }
    ]);

    return result.response.text();
  } catch (error) {
    console.error('Error generating animation prompt:', error);
    // Fallback prompt based on card data only
    return `A ${cardData.type}-type Pokemon named ${cardData.name} in their natural habitat, showing dynamic movement and personality. The camera slowly pushes in to capture this magical moment with gentle environmental effects and atmospheric lighting appropriate for a ${cardData.type}-type Pokemon.`;
  }
}

export async function POST(request: NextRequest) {
  try {
    const { cardId, imageUrl, cardData } = await request.json();

    if (!imageUrl || !cardData) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Generate animation prompt using Gemini Vision
    console.log('Generating animation prompt...');
    const animationPrompt = await generateAnimationPrompt(imageUrl, cardData);
    console.log('Generated prompt:', animationPrompt);

    // Generate video using Replicate
    console.log('Starting video generation...');
    const output = await replicate.run("wan-video/wan-2.2-i2v-fast", {
      input: {
        image: imageUrl,
        prompt: animationPrompt,
      },
    });

    console.log('Video generation completed:', output);

    // Save video to Backblaze
    console.log('Uploading video to Backblaze...');
    let uploadResult;
    try {
      uploadResult = await backblazeStorage.uploadVideoFromUrl(
        String(output),
        { 
          keyPrefix: 'card-animations',
          contentType: 'video/mp4'
        }
      );
      console.log('Video uploaded to Backblaze:', uploadResult);

      // Save video data to database
      console.log('Updating card with animation data...');
      try {
        await cardQueries.update(parseInt(cardId), {
          animationUrl: uploadResult.url,
          animationKey: uploadResult.key,
          animationPrompt: animationPrompt,
          animatedAt: new Date(),
        });
        console.log('Card updated with animation data');
      } catch (dbError) {
        console.error('Failed to update card in database:', dbError);
        // Continue anyway - we still have the video uploaded
      }
    } catch (uploadError) {
      console.error('Failed to upload to Backblaze:', uploadError);
      // Return the Replicate URL as fallback
      return NextResponse.json({
        success: true,
        videoUrl: output,
        prompt: animationPrompt,
        warning: 'Video saved to temporary location only - Backblaze upload failed',
      });
    }

    return NextResponse.json({
      success: true,
      videoUrl: uploadResult.url,
      replicateUrl: output,
      prompt: animationPrompt,
      uploadDetails: {
        key: uploadResult.key,
        size: uploadResult.size,
        contentType: uploadResult.contentType,
      },
    });

  } catch (error) {
    console.error('Animation generation failed:', error);
    return NextResponse.json(
      { error: 'Failed to generate animation', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}