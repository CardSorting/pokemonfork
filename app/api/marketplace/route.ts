import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../src/db';
import { marketplaceListings, cards, users } from '../../../src/db';
import { and, desc, eq, sql, gte, lte } from 'drizzle-orm';
import { stackServerApp } from '../../../stack';
import { dbUtils } from '../../../src/db/utils';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const runtime = 'edge';

export async function GET(request: NextRequest) {
  try {
    await dbUtils.ensurePerformanceIndexes();
    const url = new URL(request.url);
    const limit = Math.max(1, Math.min(50, parseInt(url.searchParams.get('limit') || '20', 10)));
    const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10));
    const seller = url.searchParams.get('seller');
    const statusParam = (url.searchParams.get('status') || '').toLowerCase(); // active | sold | canceled
    const search = (url.searchParams.get('search') || '').trim();
    const sort = (url.searchParams.get('sort') || 'new').toLowerCase(); // new | price_asc | price_desc
    const cardIdParam = url.searchParams.get('cardId');
    const cardId = cardIdParam ? parseInt(cardIdParam, 10) : undefined;
    const minPriceParam = url.searchParams.get('minPrice');
    const maxPriceParam = url.searchParams.get('maxPrice');
    const minPrice = minPriceParam ? Math.max(0, parseInt(minPriceParam, 10) || 0) : undefined;
    const maxPrice = maxPriceParam ? Math.max(0, parseInt(maxPriceParam, 10) || 0) : undefined;
    const typeFilter = url.searchParams.get('type');

    let where: any = eq(
      marketplaceListings.status,
      statusParam === 'sold' || statusParam === 'canceled' ? (statusParam as any) : 'active'
    );
    if (seller) where = and(where, eq(marketplaceListings.sellerUserId, seller));
    if (Number.isFinite(cardId as any)) where = and(where, eq(marketplaceListings.cardId, cardId as any));
    if (Number.isFinite(minPrice as any)) where = and(where, gte(marketplaceListings.priceUsd, minPrice as any));
    if (Number.isFinite(maxPrice as any)) where = and(where, lte(marketplaceListings.priceUsd, maxPrice as any));
    if (typeFilter) where = and(where, eq(cards.type, typeFilter));
    if (search) where = and(where, sql`${cards.name} ILIKE ${'%' + search + '%'}`);

    const rows = await db
      .select({
        id: marketplaceListings.id,
        cardId: marketplaceListings.cardId,
        priceCredits: marketplaceListings.priceCredits,
        priceUsd: marketplaceListings.priceUsd,
        status: marketplaceListings.status,
        soldAt: marketplaceListings.soldAt,
        createdAt: marketplaceListings.createdAt,
        sellerUserId: marketplaceListings.sellerUserId,
        sellerUsername: users.username,
        cardName: cards.name,
        cardType: cards.type,
        cardSubtype: cards.subtype,
        cardSupertype: cards.supertype,
        cardRarity: cards.rarity,
        primaryImage: sql<string>`(COALESCE((${cards.imageData} -> 'generated' ->> 0), NULL))`,
        primaryThumb: sql<string>`(COALESCE((${cards.imageData} -> 'thumbs' ->> 0), NULL))`,
      })
      .from(marketplaceListings)
      .innerJoin(cards, eq(cards.id, marketplaceListings.cardId))
      .innerJoin(users, eq(users.userId, marketplaceListings.sellerUserId))
      .where(where)
      .orderBy(
        sort === 'price_asc' ? sql`price_usd ASC` :
        sort === 'price_desc' ? sql`price_usd DESC` :
        desc(marketplaceListings.createdAt)
      )
      .limit(limit)
      .offset(offset);

    const totalRows = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(marketplaceListings)
      .innerJoin(cards, eq(cards.id, marketplaceListings.cardId))
      .where(where);
    const total = totalRows?.[0]?.count ?? 0;

    return NextResponse.json(
      { data: rows, total, limit, page: Math.floor(offset / limit) + 1 },
      { headers: { 'Cache-Control': 'public, max-age=30, s-maxage=60, stale-while-revalidate=120' } }
    );
  } catch (e) {
    console.error('[marketplace] GET error', e);
    return NextResponse.json({ error: 'Failed to load marketplace' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    dbUtils.validateEnv();
    await dbUtils.ensurePerformanceIndexes();
    const currentUser = await stackServerApp.getUser();
    if (!currentUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json().catch(() => ({} as any));
    const cardId = parseInt(body?.cardId, 10);
    const priceUsd = parseFloat(body?.priceUsd);
    const priceCredits = Math.round(priceUsd * 100); // Convert USD to credits for backward compatibility
    if (!Number.isFinite(cardId) || !Number.isFinite(priceUsd) || priceUsd <= 0) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const [card] = await db.select().from(cards).where(and(eq(cards.id, cardId), eq(cards.userId, currentUser.id))).limit(1);
    if (!card) return NextResponse.json({ error: 'Card not found or not owned' }, { status: 404 });

    // Prevent duplicate active listing for same card
    const existing = await db
      .select({ id: marketplaceListings.id })
      .from(marketplaceListings)
      .where(and(eq(marketplaceListings.cardId, cardId), eq(marketplaceListings.status, 'active')))
      .limit(1);
    if (existing[0]) return NextResponse.json({ error: 'Card already listed' }, { status: 409 });

    // Prevent listing cards with identical content (1 of 1 per seller)
    // Check for existing active listings of cards with the same key properties from the same seller
    const identicalCardListings = await db
      .select({ id: marketplaceListings.id, cardId: marketplaceListings.cardId })
      .from(marketplaceListings)
      .innerJoin(cards, eq(cards.id, marketplaceListings.cardId))
      .where(and(
        eq(marketplaceListings.sellerUserId, currentUser.id),
        eq(marketplaceListings.status, 'active'),
        eq(cards.name, card.name),
        eq(cards.type, card.type),
        eq(cards.supertype, card.supertype),
        // Handle null values properly for optional fields
        card.rarity 
          ? eq(cards.rarity, card.rarity)
          : sql`${cards.rarity} IS NULL`,
        card.subtype
          ? eq(cards.subtype, card.subtype)
          : sql`${cards.subtype} IS NULL`,
        card.hitpoints !== null && card.hitpoints !== undefined
          ? eq(cards.hitpoints, card.hitpoints)
          : sql`${cards.hitpoints} IS NULL`
      ))
      .limit(1);
    
    if (identicalCardListings[0]) {
      return NextResponse.json({ 
        error: 'You already have an identical card listed on the marketplace. Each seller can only list one of each unique card type.' 
      }, { status: 409 });
    }

    const [row] = await db
      .insert(marketplaceListings)
      .values({ cardId, sellerUserId: currentUser.id, priceCredits, priceUsd: priceUsd.toFixed(2) })
      .returning();

    return NextResponse.json({ data: row }, { status: 201 });
  } catch (e) {
    console.error('[marketplace] POST error', e);
    return NextResponse.json({ error: 'Failed to create listing' }, { status: 500 });
  }
}

