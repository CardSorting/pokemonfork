import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../src/db';
import { boosterDrops } from '../../../src/db/schema/booster-drops';
import { boosterJobs } from '../../../src/db/schema/booster-jobs';
import { desc, eq, gt, isNull, lte, or, and, sql, asc } from 'drizzle-orm';
import { stackServerApp } from '../../../stack';
import { users } from '../../../src/db/schema/users';

const CREDIT_COST = 25; // credits per booster open

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export async function GET(request: NextRequest) {
  try {
    const currentUser = await stackServerApp.getUser();
    const now = new Date();
    const url = new URL(request.url);
    const packSlug = url.searchParams.get('pack');

    // Strategy: try to find the most relevant drop for this pack.
    // 1) Active drop for this packSlug (if provided).
    // 2) Otherwise, any active drop (global).
    // 3) If none active, return next scheduled (soonest startsAt), to support countdowns.

    const rows = await db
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
      .limit(1);

    // If still none, find the next scheduled drop for the pack to show countdown
    let scheduled: typeof rows | null = null;
    if (!rows[0]) {
      scheduled = await db
        .select()
        .from(boosterDrops)
        .where(
          and(
            eq(boosterDrops.status, 'scheduled'),
            (packSlug ? eq(boosterDrops.packSlug, packSlug) : sql`TRUE`),
            or(isNull(boosterDrops.startsAt), gt(boosterDrops.startsAt, now)),
          ),
        )
        .orderBy(asc(boosterDrops.startsAt))
        .limit(1);
    }

    const activeDrop = rows[0] || null;
    const drop = activeDrop || scheduled?.[0] || null;
    if (!drop) return NextResponse.json({ status: 'inactive' });

    // Social proof metrics: recent opens counts
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [lastHourRows, lastDayRows] = await Promise.all([
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(boosterJobs)
        .where(and(eq(boosterJobs.dropId, drop.id), gt(boosterJobs.createdAt, oneHourAgo))),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(boosterJobs)
        .where(and(eq(boosterJobs.dropId, drop.id), gt(boosterJobs.createdAt, oneDayAgo))),
    ]);
    const opensLastHour = lastHourRows?.[0]?.count ?? 0;
    const opensLast24h = lastDayRows?.[0]?.count ?? 0;

    // Fetch credits for current user if available
    let credits: number | undefined = undefined;
    if (currentUser) {
      const row = await db
        .select({ credits: users.credits })
        .from(users)
        .where(eq(users.userId, currentUser.id))
        .limit(1);
      credits = row[0]?.credits ?? 0;
    }

    return NextResponse.json({
      status: activeDrop ? 'active' : 'scheduled',
      slug: drop.slug,
      name: drop.name,
      opensLastHour,
      opensLast24h,
      credits,
      creditCost: CREDIT_COST,
      startsAt: drop.startsAt?.toISOString?.() ?? drop.startsAt ?? null,
    });
  } catch (e) {
    console.error('[booster-pack] GET error', e);
    return NextResponse.json({ error: 'Failed to fetch drop info' }, { status: 500 });
  }
}


