import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../../../src/db';
import { boosterJobs } from '../../../../../src/db/schema/booster-jobs';
import { eq } from 'drizzle-orm';
import { stackServerApp } from '../../../../../stack';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await stackServerApp.getUser();
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const jobId = parseInt(params.id, 10);
    if (isNaN(jobId)) {
      return NextResponse.json({ error: 'Invalid job ID' }, { status: 400 });
    }

    const rows = await db
      .select({ id: boosterJobs.id, userId: boosterJobs.userId, status: boosterJobs.status })
      .from(boosterJobs)
      .where(eq(boosterJobs.id, jobId))
      .limit(1);

    const job = rows[0];
    if (!job || job.userId !== currentUser.id) {
      return NextResponse.json({ error: 'Job not found or not owned by user' }, { status: 404 });
    }

    if (job.status === 'complete') {
      return NextResponse.json({ ok: true, alreadyComplete: true });
    }

    const baseUrl = new URL('/', request.url).origin;
    try {
      const { generateCardSafe } = await import('../../../../../src/features/booster-queue/processing-safe');
      await generateCardSafe(jobId, currentUser.id, baseUrl);
      return NextResponse.json({ ok: true });
    } catch (e) {
      return NextResponse.json({ error: 'Failed to process job' }, { status: 500 });
    }
  } catch (e) {
    return NextResponse.json({ error: 'Failed to tick job' }, { status: 500 });
  }
}


