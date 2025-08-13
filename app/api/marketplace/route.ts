import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../src/db';
import { marketplaceListings, cards, users } from '../../../src/db';
import { and, desc, eq, sql } from 'drizzle-orm';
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
    const search = (url.searchParams.get('search') || '').trim();
    const sort = (url.searchParams.get('sort') || 'new').toLowerCase(); // new | price_asc | price_desc
    const cardIdParam = url.searchParams.get('cardId');
    const cardId = cardIdParam ? parseInt(cardIdParam, 10) : undefined;

    let where: any = eq(marketplaceListings.status, 'active');
    if (seller) where = and(where, eq(marketplaceListings.sellerUserId, seller));
    if (Number.isFinite(cardId as any)) where = and(where, eq(marketplaceListings.cardId, cardId as any));

    const rows = await db
      .select({
        id: marketplaceListings.id,
        cardId: marketplaceListings.cardId,
        priceCredits: marketplaceListings.priceCredits,
        createdAt: marketplaceListings.createdAt,
        sellerUserId: marketplaceListings.sellerUserId,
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
      .where(where)
      .orderBy(
        sort === 'price_asc' ? sql`price_credits ASC` :
        sort === 'price_desc' ? sql`price_credits DESC` :
        desc(marketplaceListings.createdAt)
      )
      .limit(limit)
      .offset(offset);

    const filtered = search
      ? rows.filter(r => (r.cardName || '').toLowerCase().includes(search.toLowerCase()))
      : rows;

    return NextResponse.json({ data: filtered }, { headers: { 'Cache-Control': 'public, max-age=30, s-maxage=60, stale-while-revalidate=120' } });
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
    const priceCredits = parseInt(body?.priceCredits, 10);
    if (!Number.isFinite(cardId) || !Number.isFinite(priceCredits) || priceCredits <= 0) {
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

    const [row] = await db
      .insert(marketplaceListings)
      .values({ cardId, sellerUserId: currentUser.id, priceCredits })
      .returning();

    return NextResponse.json({ data: row }, { status: 201 });
  } catch (e) {
    console.error('[marketplace] POST error', e);
    return NextResponse.json({ error: 'Failed to create listing' }, { status: 500 });
  }
}

