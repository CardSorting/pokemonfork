import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@auth';
import { ImageGenerationQueries } from '@db/queries/image-generation';
import { v4 as uuidv4 } from 'uuid';
import { addImageGenerationJob, QUEUE_NAMES } from '../../../src/lib/queues';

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

    // Generate unique job ID
    const jobId = uuidv4();

    // Add job to queue
    const job = await addImageGenerationJob({
      prompt: prompt.trim(),
      userId,
      sessionId: generationSession.sessionId,
      jobId,
    });

    // Save user message to database
    await ImageGenerationQueries.createMessage({
      sessionId: generationSession.id,
      userId,
      type: 'user',
      content: prompt.trim(),
    });

    // Save assistant message indicating processing
    await ImageGenerationQueries.createMessage({
      sessionId: generationSession.id,
      userId,
      type: 'assistant',
      content: `Processing your image generation request: "${prompt.trim()}". This may take a few moments...`,
    });

    return NextResponse.json({
      success: true,
      jobId: job.id,
      status: 'queued',
      message: 'Image generation queued successfully',
      prompt: prompt.trim(),
      timestamp: new Date().toISOString(),
      sessionId: generationSession.sessionId,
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