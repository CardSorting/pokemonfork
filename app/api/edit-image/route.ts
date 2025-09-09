import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@auth';
import { addImageEditJob, QUEUE_NAMES } from '../../../src/lib/queues';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  try {
    // Get user session
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { imageUrl, editPrompt } = await request.json();

    if (!imageUrl || !editPrompt) {
      return NextResponse.json(
        { error: 'Image URL and edit prompt are required' },
        { status: 400 }
      );
    }

    if (!process.env.GOOGLE_GENAI_API_KEY) {
      return NextResponse.json(
        { error: 'Google GenAI API key not configured' },
        { status: 500 }
      );
    }

    const userId = session.user.id;
    
    // Generate unique job ID
    const jobId = uuidv4();

    // Add job to queue
    const job = await addImageEditJob({
      imageUrl,
      editPrompt: editPrompt.trim(),
      userId,
      jobId,
    });

    return NextResponse.json({
      success: true,
      jobId: job.id,
      status: 'queued',
      message: 'Image editing queued successfully',
      originalImageUrl: imageUrl,
      editPrompt: editPrompt.trim(),
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Image editing error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to queue image edit',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
