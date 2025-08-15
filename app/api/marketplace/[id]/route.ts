import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../../src/db';
import { marketplaceListings, users, cards, creditTransactions } from '../../../../src/db';
import { and, eq, sql } from 'drizzle-orm';
import { stackServerApp } from '../../../../stack';
import { dbUtils } from '../../../../src/db/utils';
import { notificationService } from '../../../../src/services/notification-service';

export const runtime = 'edge';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbUtils.ensurePerformanceIndexes();
    const { id } = await params;
    const listingId = parseInt(id, 10);
    if (!Number.isFinite(listingId)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });

    const rows = await db
      .select({
        id: marketplaceListings.id,
        cardId: marketplaceListings.cardId,
        priceCredits: marketplaceListings.priceCredits,
        priceUsd: marketplaceListings.priceUsd,
        status: marketplaceListings.status,
        sellerUserId: marketplaceListings.sellerUserId,
        buyerUserId: marketplaceListings.buyerUserId,
        createdAt: marketplaceListings.createdAt,
        cardName: cards.name,
        cardType: cards.type,
        cardSubtype: cards.subtype,
        cardSupertype: cards.supertype,
        cardRarity: cards.rarity,
        // Additional card fields for display
        name: cards.name,
        type: cards.type,
        subtype: cards.subtype,
        supertype: cards.supertype,
        rarity: cards.rarity,
        hitpoints: cards.hitpoints,
        isPublic: cards.isPublic,
        imageData: cards.imageData,
        cardEditorState: cards.cardEditorState,
        illustrator: cards.illustrator,
        description: cards.description,
        dexStats: cards.dexStats,
        dexEntry: cards.dexEntry,
        ability: cards.ability,
        moves: cards.moves,
        primaryImage: sql<string>`(COALESCE((${cards.imageData} -> 'generated' ->> 0), NULL))`,
        primaryThumb: sql<string>`(COALESCE((${cards.imageData} -> 'thumbs' ->> 0), NULL))`,
      })
      .from(marketplaceListings)
      .innerJoin(cards, eq(cards.id, marketplaceListings.cardId))
      .where(eq(marketplaceListings.id, listingId))
      .limit(1);
    const listing = rows[0];
    if (!listing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ data: listing }, { headers: { 'Cache-Control': 'public, max-age=15, s-maxage=30, stale-while-revalidate=120' } });
  } catch (e) {
    console.error('[marketplace:id] GET error', e);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// Cancel listing (seller only) OR purchase (buyer) OR update price (seller)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    dbUtils.validateEnv();
    await dbUtils.ensurePerformanceIndexes();
    const currentUser = await stackServerApp.getUser();
    if (!currentUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const listingId = parseInt(id, 10);
    if (!Number.isFinite(listingId)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });

    const body = await request.json().catch(() => ({} as any));
    const action = (body?.action || '').toString();
    if (action !== 'cancel' && action !== 'buy' && action !== 'update_price') return NextResponse.json({ error: 'Invalid action' }, { status: 400 });

    const [listing] = await db.select().from(marketplaceListings).where(eq(marketplaceListings.id, listingId)).limit(1);
    if (!listing) return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    if (action !== 'update_price' && listing.status !== 'active') return NextResponse.json({ error: 'Listing is not active' }, { status: 409 });
    if (action === 'update_price') {
      if (listing.sellerUserId !== currentUser.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      const priceUsd = parseFloat(body?.priceUsd || body?.priceCredits); // Support both USD and legacy credits
      const priceCredits = Math.round(priceUsd * 100); // Convert USD to credits for backward compatibility
      if (!Number.isFinite(priceUsd) || priceUsd <= 0) return NextResponse.json({ error: 'Invalid price' }, { status: 400 });
      const res = await db
        .update(marketplaceListings)
        .set({ priceCredits, priceUsd: priceUsd.toFixed(2), updatedAt: new Date() })
        .where(and(eq(marketplaceListings.id, listingId), eq(marketplaceListings.sellerUserId, currentUser.id)));
      return NextResponse.json({ success: res.rowCount > 0 });
    }


    if (action === 'cancel') {
      if (listing.sellerUserId !== currentUser.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      const res = await db
        .update(marketplaceListings)
        .set({ status: 'canceled', updatedAt: new Date() })
        .where(and(eq(marketplaceListings.id, listingId), eq(marketplaceListings.sellerUserId, currentUser.id)));
      return NextResponse.json({ success: res.rowCount > 0 });
    }

    // action === 'buy'
    if (listing.sellerUserId === currentUser.id) return NextResponse.json({ error: 'Cannot buy your own listing' }, { status: 400 });

    // Atomic purchase: lock listing, deduct buyer credits, mark listing sold, add seller credits (less 10% fee), transfer card ownership
    const result = await db.execute(sql`
      WITH listing_row AS (
        SELECT id, card_id, seller_user_id, price_credits
        FROM marketplace_listings
        WHERE id = ${listingId} AND status = 'active'
        FOR UPDATE
      ),
      buyer_check AS (
        UPDATE users AS u
        SET credits = u.credits - lr.price_credits, updated_at = CURRENT_TIMESTAMP
        FROM listing_row AS lr
        WHERE u.user_id = ${currentUser.id} AND u.credits >= lr.price_credits
        RETURNING u.user_id
      ),
      mark_sold AS (
        UPDATE marketplace_listings AS ml
        SET status = 'sold', buyer_user_id = ${currentUser.id}, sold_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
        FROM listing_row AS lr
        WHERE ml.id = lr.id AND EXISTS (SELECT 1 FROM buyer_check)
        RETURNING ml.card_id, lr.seller_user_id, lr.price_credits
      ),
      add_seller AS (
        UPDATE users AS su
        SET credits = su.credits + (ms.price_credits - FLOOR(ms.price_credits * 0.10)), updated_at = CURRENT_TIMESTAMP
        FROM mark_sold AS ms
        WHERE su.user_id = ms.seller_user_id
        RETURNING su.user_id
      ),
      tx_buyer AS (
        INSERT INTO credit_transactions (user_id, delta, reason, created_at)
        SELECT ${currentUser.id}, -(ms.price_credits), 'market_buy', CURRENT_TIMESTAMP
        FROM mark_sold AS ms
        WHERE EXISTS (SELECT 1 FROM buyer_check)
        RETURNING 1
      ),
      tx_seller AS (
        INSERT INTO credit_transactions (user_id, delta, reason, created_at)
        SELECT ms.seller_user_id, (ms.price_credits - FLOOR(ms.price_credits * 0.10)), 'market_sale', CURRENT_TIMESTAMP
        FROM mark_sold AS ms
        WHERE EXISTS (SELECT 1 FROM add_seller)
        RETURNING 1
      ),
      transfer_card AS (
        UPDATE cards AS c
        SET user_id = ${currentUser.id}, updated_at = CURRENT_TIMESTAMP
        FROM mark_sold AS ms
        WHERE c.id = ms.card_id
        RETURNING c.id
      )
      SELECT
        (SELECT 1 FROM listing_row) as listing_exists,
        (SELECT 1 FROM buyer_check) as buyer_ok,
        (SELECT 1 FROM mark_sold) as sold_ok,
        (SELECT 1 FROM add_seller) as seller_ok,
        (SELECT 1 FROM transfer_card) as transfer_ok;
    `);

    const ok = result?.rows?.[0];
    if (!ok || !ok.listing_exists || !ok.buyer_ok || !ok.sold_ok || !ok.transfer_ok) {
      return NextResponse.json({ error: 'Purchase failed' }, { status: 409 });
    }

    // Create notification for the seller
    try {
      const [cardInfo] = await db
        .select({
          cardName: cards.name,
        })
        .from(cards)
        .where(eq(cards.id, listing.cardId))
        .limit(1);

      if (cardInfo) {
        await notificationService.notifyCardSold(
          listing.sellerUserId,
          currentUser.id,
          listingId,
          cardInfo.cardName,
          currentUser.displayName || currentUser.primaryEmail || undefined,
          listing.priceCredits
        );
      }
    } catch (error) {
      console.error('Failed to create sale notification:', error);
      // Don't fail the transaction for notification errors
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('[marketplace:id] POST error', e);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

