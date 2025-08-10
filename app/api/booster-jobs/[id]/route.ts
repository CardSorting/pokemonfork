import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../../src/db';
import { boosterJobs } from '../../../../src/db/schema/booster-jobs';
import { eq } from 'drizzle-orm';
import { stackServerApp } from '../../../../stack';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const currentUser = await stackServerApp.getUser({ tokenStore: request });
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const jobId = parseInt(params.id, 10);
    if (isNaN(jobId)) {
      return NextResponse.json({ error: 'Invalid job ID' }, { status: 400 });
    }

    const job = await db.select().from(boosterJobs).where(eq(boosterJobs.id, jobId)).limit(1);

    if (job.length === 0 || job[0].userId !== currentUser.id) {
      return NextResponse.json({ error: 'Job not found or not owned by user' }, { status: 404 });
    }

    const { status, result, error } = job[0];

    return NextResponse.json({
      status,
      card: result,
      error,
    });
  } catch (e) {
    console.error('Error fetching job status:', e);
    return NextResponse.json({ error: 'Failed to fetch job status' }, { status: 500 });
  }
}
