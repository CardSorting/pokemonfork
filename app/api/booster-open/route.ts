import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../src/db';
import { boosterJobs } from '../../../src/db/schema/booster-jobs';
import { stackServerApp } from '../../../stack';
import { addJobToQueue } from '../../../src/features/booster-queue/manager';
import { userQueries } from '../../../src/db/queries';


export async function POST(request: NextRequest) {
  console.log('[booster-open] Received request.');
  try {
    const currentUser = await stackServerApp.getUser({ tokenStore: request });
    if (!currentUser) {
      console.log('[booster-open] Unauthorized.');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.log(`[booster-open] User identified: ${currentUser.id}`);

    // Ensure a local user record exists to satisfy FK on booster_jobs.user_id
    try {
      await userQueries.upsert({
        userId: currentUser.id,
        // Best-effort mapping; optional fields
        // @ts-expect-error - fields depend on identity provider
        email: currentUser.email ?? undefined,
        // @ts-expect-error - fields depend on identity provider
        username: currentUser.username ?? currentUser.name ?? undefined,
      });
    } catch (e) {
      console.error('[booster-open] Failed to upsert user:', e);
      return NextResponse.json({ error: 'Failed to prepare user' }, { status: 500 });
    }

    const [job] = await db.insert(boosterJobs).values({ userId: currentUser.id }).returning();
    console.log(`[booster-open] Created job with id: ${job.id}`);

    const baseUrl = new URL('/', request.url).origin;
    // Default priority is 10. Lower is higher priority.
    console.log(`[booster-open] Adding job ${job.id} to queue.`);
    addJobToQueue({ id: job.id, userId: currentUser.id, baseUrl });
    console.log(`[booster-open] Job ${job.id} added to queue.`);

    return NextResponse.json({ jobId: job.id });
  } catch (e) {
    console.error('[booster-open] Error:', e);
    return NextResponse.json({ error: 'Failed to create booster job' }, { status: 500 });
  }
}
