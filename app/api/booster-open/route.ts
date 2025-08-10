import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../src/db';
import { boosterJobs } from '../../../src/db/schema/booster-jobs';
import { stackServerApp } from '../../../stack';
import { addJobToQueue } from '../../../src/features/booster-queue/manager';


export async function POST(request: NextRequest) {
  try {
    const currentUser = await stackServerApp.getUser({ tokenStore: request });
    if (!currentUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const [job] = await db.insert(boosterJobs).values({ userId: currentUser.id }).returning();

    const baseUrl = new URL('/', request.url).origin;
    // Default priority is 10. Lower is higher priority.
    addJobToQueue({ id: job.id, userId: currentUser.id, baseUrl, priority: 10, retries: 3, addedAt: Date.now() });

    return NextResponse.json({ jobId: job.id });
  } catch (e) {
    return NextResponse.json({ error: 'Failed to create booster job' }, { status: 500 });
  }
}
