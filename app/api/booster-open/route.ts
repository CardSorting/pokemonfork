import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../src/db';
import { boosterJobs } from '../../../src/db/schema/booster-jobs';
import { boosterDrops } from '../../../src/db/schema/booster-drops';
import { stackServerApp } from '../../../stack';
import { addJobToQueue } from '../../../src/features/booster-queue/manager';
import { userQueries } from '../../../src/db/queries';
import { users } from '../../../src/db/schema/users';
import { creditTransactions } from '../../../src/db/schema/credit-transactions';
import { and, desc, eq, gt, isNull, lte, or, sql } from 'drizzle-orm';

const CREDIT_COST = 25; // credits per booster open


export async function POST(request: NextRequest) {
  console.log('[booster-open] Received request.');
  try {
    const currentUser = await stackServerApp.getUser();
    if (!currentUser) {
      console.log('[booster-open] Unauthorized.');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.log(`[booster-open] User identified: ${currentUser.id}`);

    // Ensure a local user record exists to satisfy FK on booster_jobs.user_id
    try {
      const email = (currentUser as any)?.email ?? undefined;
      const username = (currentUser as any)?.username ?? (currentUser as any)?.name ?? undefined;
      await userQueries.upsert({
        userId: currentUser.id,
        email,
        username,
      });
    } catch (e) {
      console.error('[booster-open] Failed to upsert user:', e);
      return NextResponse.json({ error: 'Failed to prepare user' }, { status: 500 });
    }

    let createdJobId: number | null = null;
    try {
      // Find current active drop
      const now = new Date();
      const body = await request.json().catch(() => ({} as any));
      const packSlug: string | undefined = body?.packSlug;
      const activeDrop = (
        await db
          .select()
          .from(boosterDrops)
          .where(
            and(
              eq(boosterDrops.status, 'active'),
              (packSlug ? eq(boosterDrops.packSlug, packSlug) : sql`TRUE`),
              or(isNull(boosterDrops.startsAt), lte(boosterDrops.startsAt, now)),
              or(isNull(boosterDrops.endsAt), gt(boosterDrops.endsAt, now)),
            ),
          )
          .orderBy(desc(boosterDrops.startsAt))
          .limit(1)
      )[0];

      if (!activeDrop) {
        return NextResponse.json({ error: 'No active drop' }, { status: 403 });
      }

      // Atomically: ensure user has credits, decrement drop stock, decrement credits, and create job
      const result = await db.execute(sql`
        WITH updated_drop AS (
          UPDATE booster_drops
          SET remaining_supply = remaining_supply - 1,
              status = CASE WHEN remaining_supply - 1 <= 0 THEN 'sold_out' ELSE status END,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ${activeDrop.id} AND remaining_supply > 0
          RETURNING id
        ),
        updated_user AS (
          UPDATE users
          SET credits = credits - ${CREDIT_COST},
              updated_at = CURRENT_TIMESTAMP
          WHERE user_id = ${currentUser.id} AND credits >= ${CREDIT_COST}
          RETURNING user_id
        ),
        inserted_tx AS (
          INSERT INTO credit_transactions (user_id, delta, reason, created_at)
          SELECT ${currentUser.id}, -${CREDIT_COST}, 'booster_open', CURRENT_TIMESTAMP
          WHERE EXISTS (SELECT 1 FROM updated_user) AND EXISTS (SELECT 1 FROM updated_drop)
          RETURNING 1
        ),
        inserted_job AS (
          INSERT INTO booster_jobs (user_id, drop_id, status, created_at, updated_at)
          SELECT ${currentUser.id}, id, 'pending', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP FROM updated_drop
          WHERE EXISTS (SELECT 1 FROM updated_user)
          RETURNING id
        )
        SELECT * FROM inserted_job;
      `);

      const row = result?.rows?.[0];
      if (!row) {
        // Determine specific reason: stock or credits
        const stockRes = await db
          .select({ remaining: boosterDrops.remainingSupply })
          .from(boosterDrops)
          .where(eq(boosterDrops.id, activeDrop.id))
          .limit(1);
        const userRes = await db
          .select({ credits: users.credits })
          .from(users)
          .where(eq(users.userId, currentUser.id))
          .limit(1);
        const remaining = stockRes[0]?.remaining ?? 0;
        const credits = userRes[0]?.credits ?? 0;
        const msg = remaining <= 0 ? 'Sold out' : credits <= 0 ? 'Not enough credits' : 'Unavailable';
        return NextResponse.json({ error: msg }, { status: 403 });
      }
      createdJobId = Number(row.id);
    } catch (err) {
      // Fallback: if drops table not available, allow unlimited opening
      console.warn('[booster-open] Drop enforcement unavailable, falling back to unlimited open.', err);
      const [jobRow] = await db.insert(boosterJobs).values({ userId: currentUser.id }).returning();
      createdJobId = jobRow.id;
    }

    const job = { id: createdJobId! } as { id: number };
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
