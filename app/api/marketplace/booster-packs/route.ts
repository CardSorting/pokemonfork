import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@auth';
import { db } from '@db';
import { 
  customBoosterPackListings, 
  customBoosterPacks, 
  customBoosterPackCards,
  cards,
  users 
} from '@db/schema';
import { eq, and, desc, ilike, sql } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const sort = searchParams.get('sort') || 'new';
    const limit = Math.min(parseInt(searchParams.get('limit') || '30'), 50);
    const offset = parseInt(searchParams.get('offset') || '0');

    let orderBy;
    switch (sort) {
      case 'price_asc':
        orderBy = customBoosterPackListings.priceUsd;
        break;
      case 'price_desc':
        orderBy = desc(customBoosterPackListings.priceUsd);
        break;
      default:
        orderBy = desc(customBoosterPackListings.createdAt);
        break;
    }

    let query = db
      .select({
        id: customBoosterPackListings.id,
        packId: customBoosterPackListings.packId,
        name: customBoosterPacks.name,
        description: customBoosterPacks.description,
        packSize: customBoosterPacks.packSize,
        packsAvailable: customBoosterPackListings.packsAvailable,
        priceCredits: customBoosterPackListings.priceCredits,
        priceUsd: customBoosterPackListings.priceUsd,
        sellerUserId: customBoosterPackListings.sellerUserId,
        sellerUsername: users.username,
        createdAt: customBoosterPackListings.createdAt,
      })
      .from(customBoosterPackListings)
      .innerJoin(customBoosterPacks, eq(customBoosterPackListings.packId, customBoosterPacks.id))
      .leftJoin(users, eq(customBoosterPackListings.sellerUserId, users.userId))
      .where(
        and(
          eq(customBoosterPackListings.status, 'active'),
          eq(customBoosterPacks.isActive, true)
        )
      )
      .orderBy(orderBy)
      .limit(limit)
      .offset(offset);

    // Add search filter if provided
    if (search && search.trim()) {
      query = query.where(
        and(
          eq(customBoosterPackListings.status, 'active'),
          eq(customBoosterPacks.isActive, true),
          ilike(customBoosterPacks.name, `%${search.trim()}%`)
        )
      );
    }

    const listings = await query;

    // Get total count for pagination
    let countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(customBoosterPackListings)
      .innerJoin(customBoosterPacks, eq(customBoosterPackListings.packId, customBoosterPacks.id))
      .where(
        and(
          eq(customBoosterPackListings.status, 'active'),
          eq(customBoosterPacks.isActive, true)
        )
      );

    if (search && search.trim()) {
      countQuery = countQuery.where(
        and(
          eq(customBoosterPackListings.status, 'active'),
          eq(customBoosterPacks.isActive, true),
          ilike(customBoosterPacks.name, `%${search.trim()}%`)
        )
      );
    }

    const [{ count: total }] = await countQuery;

    return NextResponse.json({
      data: listings,
      total,
      limit,
      offset
    });

  } catch (error) {
    console.error('Error fetching marketplace booster packs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch marketplace booster packs' },
      { status: 500 }
    );
  }
}