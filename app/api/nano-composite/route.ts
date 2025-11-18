import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { addNanoCompositeJob } from '../../../src/lib/queues-nano';
import { auth } from '../../../auth';

const TEMPLATE_IMAGE_URL =
  'https://f005.backblazeb2.com/file/printeregg/Screenshot+2025-11-17+at+10.01.39%E2%80%AFPM.png';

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

    const formData = await request.formData();
    const secondImageData = formData.get('secondImage') as string;

    if (!secondImageData) {
      return NextResponse.json(
        { error: 'Second image is required' },
        { status: 400 },
      );
    }

    // Validate second image data format
    if (!secondImageData.startsWith('data:image/')) {
      return NextResponse.json(
        { error: 'Invalid second image data format' },
        { status: 400 },
      );
    }

    // Extract base64 data from data URL to validate it's properly formatted
    const secondImageBase64 = secondImageData.split(',')[1];
    if (!secondImageBase64) {
      return NextResponse.json(
        { error: 'Invalid base64 image data' },
        { status: 400 },
      );
    }

    // Generate unique job ID
    const jobId = uuidv4();

    // Add job to queue instead of processing synchronously
    const job = await addNanoCompositeJob({
      jobId,
      userId: session.user.id,
      secondImageData,
      templateImageUrl: TEMPLATE_IMAGE_URL,
    });

    // Return job ID immediately - client will poll for results
    return NextResponse.json({
      success: true,
      jobId: job.id,
      message: 'Nano composite job queued successfully',
    });
  } catch (error) {
    console.error('Image compositing queue error:', error);
    return NextResponse.json(
      {
        error: 'Failed to queue composite job',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 },
    );
  }
}
