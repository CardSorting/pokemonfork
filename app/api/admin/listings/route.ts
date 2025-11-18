import { NextResponse } from 'next/server';
import { db } from '../../../../src/db';
import { marketplaceListings } from '../../../../src/db/schema/marketplace';
import { and, count, eq, ilike } from 'drizzle-orm';
import { requireAdmin } from '../../../../src/utils/adminAuth';

export const GET = async (req: Request) => {
  try {
    await requireAdmin();
  } catch (error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const limit = parseInt(searchParams.get('limit') || '20');
  const offset = parseInt(searchParams.get('offset') || '0');
  const status = searchParams.get('status');

  try {
    const whereConditions = [];
    if (status) {
      whereConditions.push(eq(marketplaceListings.status, status));
    }

    const listings = await db
      .select()
      .from(marketplaceListings)
      .where(and(...whereConditions))
      .limit(limit)
      .offset(offset)
      .orderBy(marketplaceListings.createdAt);

    const total = await db
      .select({ value: count() })
      .from(marketplaceListings)
      .where(and(...whereConditions));

    return NextResponse.json({ listings, total: total[0].value });
  } catch (error) {
    console.error('Failed to fetch listings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch listings' },
      { status: 500 },
    );
  }
};
