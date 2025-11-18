import { NextRequest, NextResponse } from 'next/server';
import { getNanoCompositeJobStatus } from '../../../../src/lib/queues-nano';
import { auth } from '../../../../auth';

export async function GET(
  request: NextRequest,
  { params }: { params: { jobId: string } },
) {
  try {
    // Validate user authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 },
      );
    }

    const { jobId } = params;
    if (!jobId) {
      return NextResponse.json(
        { error: 'Job ID is required' },
        { status: 400 },
      );
    }

    const job = await getNanoCompositeJobStatus(jobId);

    if (!job) {
      return NextResponse.json(
        {
          success: false,
          error: 'Job not found',
          status: 'not_found',
        },
        { status: 404 },
      );
    }

    // Check if the job belongs to the authenticated user
    if (job.data.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Unauthorized to access this job' },
        { status: 403 },
      );
    }

    const state = await job.getState();

    if (state === 'completed') {
      const result = job.returnvalue;
      return NextResponse.json({
        success: true,
        status: 'completed',
        result,
        progress: 100,
        createdAt: job.opts.timestamp,
        processedAt: job.processedOn,
        finishedAt: job.finishedOn,
      });
    } else if (state === 'failed') {
      return NextResponse.json({
        success: false,
        status: 'failed',
        error: job.failedReason || 'Job failed',
        progress: 0,
        createdAt: job.opts.timestamp,
        failedAt: job.finishedOn,
      });
    } else if (state === 'active') {
      const progress = job.progress;
      return NextResponse.json({
        success: true,
        status: 'processing',
        progress: typeof progress === 'number' ? progress : 0,
        createdAt: job.opts.timestamp,
        startedAt: job.processedOn,
      });
    } else if (state === 'waiting' || state === 'delayed') {
      const progress = job.progress;
      return NextResponse.json({
        success: true,
        status: 'queued',
        progress: typeof progress === 'number' ? progress : 0,
        createdAt: job.opts.timestamp,
        message: 'Job is queued and will be processed soon',
      });
    } else {
      return NextResponse.json({
        success: false,
        status: state,
        progress: 0,
        createdAt: job.opts.timestamp,
      });
    }
  } catch (error) {
    console.error('Job status error:', error);
    return NextResponse.json(
      {
        error: 'Failed to get job status',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 },
    );
  }
}
