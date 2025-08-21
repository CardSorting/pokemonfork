import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../../../src/db';
import { animationJobs } from '../../../../../src/db/schema/animation-jobs';
import { eq } from 'drizzle-orm';
import { auth } from '../../../../../auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Get user session for authorization
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const jobId = parseInt(id, 10);
    
    if (isNaN(jobId)) {
      return NextResponse.json(
        { error: 'Invalid job ID' },
        { status: 400 }
      );
    }

    // Fetch animation job
    const [animationJob] = await db
      .select()
      .from(animationJobs)
      .where(eq(animationJobs.id, jobId))
      .limit(1);

    if (!animationJob) {
      return NextResponse.json(
        { error: 'Animation job not found' },
        { status: 404 }
      );
    }

    // Ensure user owns this job
    if (animationJob.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    const response = {
      id: animationJob.id,
      cardId: animationJob.cardId,
      status: animationJob.status,
      animationPrompt: animationJob.animationPrompt,
      result: animationJob.result,
      error: animationJob.error,
      workerId: animationJob.workerId,
      createdAt: animationJob.createdAt,
      updatedAt: animationJob.updatedAt,
      completedAt: animationJob.completedAt,
    };

    return NextResponse.json({
      success: true,
      job: response,
    });

  } catch (error) {
    console.error('[AnimationJobStatus] Failed to get job status:', error);
    return NextResponse.json(
      { 
        error: 'Failed to get animation job status', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}