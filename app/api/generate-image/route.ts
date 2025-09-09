import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { auth } from '@auth';
import { ImageGenerationQueries } from '@db/queries/image-generation';
import { v4 as uuidv4 } from 'uuid';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(request: NextRequest) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'Gemini API key not configured' },
        { status: 500 }
      );
    }

    // Get user session
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { prompt, sessionId } = await request.json();

    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      return NextResponse.json(
        { error: 'Prompt is required and must be a non-empty string' },
        { status: 400 }
      );
    }

    const userId = session.user.id;
    let generationSession;

    // Get or create generation session
    if (sessionId) {
      generationSession = await ImageGenerationQueries.getSessionBySessionId(sessionId);
      if (generationSession) {
        await ImageGenerationQueries.updateSessionActivity(sessionId);
      }
    }

    if (!generationSession) {
      // Create new session
      const newSessionId = uuidv4();
      generationSession = await ImageGenerationQueries.createSession({
        userId,
        sessionId: newSessionId,
        title: `Generation ${new Date().toLocaleDateString()}`,
      });
      
      // Increment user session count
      await ImageGenerationQueries.incrementUserSession(userId);
    }

    // Initialize the model with image generation capabilities
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-2.5-flash-image-preview' 
    });

    // Generate the image
    const result = await model.generateContent([prompt.trim()]);
    
    if (!result.response) {
      throw new Error('No response from Gemini API');
    }

    // Extract the image data from the response
    const response = result.response;
    const candidates = response.candidates;
    
    if (!candidates || candidates.length === 0) {
      throw new Error('No image generated');
    }

    const candidate = candidates[0];
    if (!candidate.content?.parts) {
      throw new Error('Invalid response format');
    }

    // Find the image part in the response
    let imageData: string | null = null;
    for (const part of candidate.content.parts) {
      if (part.inlineData && part.inlineData.mimeType?.startsWith('image/')) {
        imageData = part.inlineData.data;
        break;
      }
    }

    if (!imageData) {
      throw new Error('No image data found in response');
    }

    // Convert base64 to blob URL for frontend display
    const imageBuffer = Buffer.from(imageData, 'base64');
    const imageBlob = new Blob([imageBuffer], { type: 'image/png' });
    
    // For development, we'll return the base64 data URL
    // In production, you might want to save to S3 or another storage service
    const dataUrl = `data:image/png;base64,${imageData}`;

    // Save user message to database
    await ImageGenerationQueries.createMessage({
      sessionId: generationSession.id,
      userId,
      type: 'user',
      content: prompt.trim(),
    });

    // Save generated image to database
    const savedImage = await ImageGenerationQueries.createImage({
      sessionId: generationSession.id,
      userId,
      prompt: prompt.trim(),
      imageUrl: dataUrl,
      imageData: imageData,
      mimeType: 'image/png',
      fileSize: imageBuffer.length,
      model: 'gemini-2.5-flash-image-preview',
      metadata: {
        generatedAt: new Date().toISOString(),
        size: imageBuffer.length,
      },
    });

    // Save assistant response message with image reference
    await ImageGenerationQueries.createMessage({
      sessionId: generationSession.id,
      userId,
      type: 'assistant',
      content: `Generated image from prompt: "${prompt.trim()}"`,
      relatedImageId: savedImage.id,
    });

    // Update user statistics
    await ImageGenerationQueries.incrementUserGeneration(userId);

    return NextResponse.json({
      success: true,
      imageUrl: dataUrl,
      prompt: prompt.trim(),
      timestamp: new Date().toISOString(),
      imageId: savedImage.id,
      sessionId: generationSession.sessionId,
      metadata: {
        model: 'gemini-2.5-flash-image-preview',
        size: imageBuffer.length,
        mimeType: 'image/png',
      }
    });

  } catch (error) {
    console.error('Image generation error:', error);
    
    // Handle specific Gemini API errors
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        return NextResponse.json(
          { error: 'Invalid API key configuration' },
          { status: 401 }
        );
      }
      
      if (error.message.includes('quota') || error.message.includes('limit')) {
        return NextResponse.json(
          { error: 'API quota exceeded. Please try again later.' },
          { status: 429 }
        );
      }
      
      if (error.message.includes('safety') || error.message.includes('blocked')) {
        return NextResponse.json(
          { error: 'Content filtered for safety reasons. Please try a different prompt.' },
          { status: 400 }
        );
      }
    }

    return NextResponse.json(
      { 
        error: 'Failed to generate image. Please try again.',
        details: process.env.NODE_ENV === 'development' ? error instanceof Error ? error.message : String(error) : undefined
      },
      { status: 500 }
    );
  }
}