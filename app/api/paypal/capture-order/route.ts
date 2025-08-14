import { NextRequest, NextResponse } from 'next/server';
import { stackServerApp } from '../../../../stack';
import { db } from '../../../../src/db';
import { marketplaceListings, paypalTransactions, cards, sellerBalances, sellerTransactions, users } from '../../../../src/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { notificationService } from '../../../../src/services/notification-service';

const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID;
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET;
const PAYPAL_BASE_URL = process.env.NODE_ENV === 'production' 
  ? 'https://api-m.paypal.com' 
  : 'https://api-m.sandbox.paypal.com';

async function getPayPalAccessToken() {
  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64');
  
  const response = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': `Basic ${auth}`,
    },
    body: 'grant_type=client_credentials',
  });

  const data = await response.json();
  return data.access_token;
}

export async function POST(request: NextRequest) {
  try {
    const currentUser = await stackServerApp.getUser();
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { orderID, listingId } = body;

    if (!orderID || !listingId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Find the transaction in our database
    const [transaction] = await db
      .select()
      .from(paypalTransactions)
      .where(and(
        eq(paypalTransactions.paypalOrderId, orderID),
        eq(paypalTransactions.userId, currentUser.id)
      ))
      .limit(1);

    if (!transaction) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    // Capture the PayPal payment
    const accessToken = await getPayPalAccessToken();

    const captureResponse = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders/${orderID}/capture`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    const captureData = await captureResponse.json();

    if (!captureResponse.ok) {
      console.error('PayPal capture failed:', captureData);
      
      // Update transaction status to failed
      await db
        .update(paypalTransactions)
        .set({
          status: 'failed',
          paypalStatus: captureData.name || 'CAPTURE_FAILED',
          updatedAt: new Date(),
        })
        .where(eq(paypalTransactions.paypalOrderId, orderID));

      return NextResponse.json({ error: 'Payment capture failed' }, { status: 400 });
    }

    const captureId = captureData.purchase_units?.[0]?.payments?.captures?.[0]?.id;

    // Process the marketplace purchase atomically
    const result = await db.execute(sql`
      WITH listing_row AS (
        SELECT id, card_id, seller_user_id, price_usd
        FROM marketplace_listings
        WHERE id = ${listingId} AND status = 'active'
      ),
      mark_sold AS (
        UPDATE marketplace_listings AS ml
        SET status = 'sold', 
            buyer_user_id = ${currentUser.id}, 
            sold_at = CURRENT_TIMESTAMP, 
            updated_at = CURRENT_TIMESTAMP
        FROM listing_row AS lr
        WHERE ml.id = lr.id
        RETURNING ml.card_id, lr.seller_user_id, lr.price_usd
      ),
      transfer_card AS (
        UPDATE cards AS c
        SET user_id = ${currentUser.id}, updated_at = CURRENT_TIMESTAMP
        FROM mark_sold AS ms
        WHERE c.id = ms.card_id
        RETURNING c.id
      ),
      update_transaction AS (
        UPDATE paypal_transactions
        SET status = 'completed',
            paypal_capture_id = ${captureId},
            paypal_status = 'COMPLETED',
            updated_at = CURRENT_TIMESTAMP
        WHERE paypal_order_id = ${orderID}
        RETURNING id
      ),
      seller_earnings AS (
        SELECT seller_user_id, price_usd, (price_usd * 0.9)::decimal(10,2) as earnings
        FROM mark_sold
      ),
      update_seller_balance AS (
        INSERT INTO seller_balances (user_id, available_balance, total_earnings, updated_at)
        SELECT seller_user_id, earnings, earnings, CURRENT_TIMESTAMP
        FROM seller_earnings
        ON CONFLICT (user_id) DO UPDATE SET
          available_balance = seller_balances.available_balance + EXCLUDED.available_balance,
          total_earnings = seller_balances.total_earnings + EXCLUDED.total_earnings,
          updated_at = CURRENT_TIMESTAMP
        RETURNING user_id
      ),
      insert_seller_transaction AS (
        INSERT INTO seller_transactions (user_id, type, amount, description, listing_id, created_at)
        SELECT se.seller_user_id, 'sale', se.earnings, 'Marketplace sale (90% of sale price)', ${listingId}, CURRENT_TIMESTAMP
        FROM seller_earnings se
        WHERE EXISTS (SELECT 1 FROM update_seller_balance)
        RETURNING id
      )
      SELECT
        (SELECT 1 FROM listing_row) as listing_exists,
        (SELECT 1 FROM mark_sold) as sold_ok,
        (SELECT 1 FROM transfer_card) as transfer_ok,
        (SELECT 1 FROM update_transaction) as transaction_ok,
        (SELECT 1 FROM update_seller_balance) as balance_ok,
        (SELECT 1 FROM insert_seller_transaction) as seller_tx_ok;
    `);

    const ok = result?.rows?.[0];
    if (!ok || !ok.listing_exists || !ok.sold_ok || !ok.transfer_ok || !ok.transaction_ok || !ok.balance_ok || !ok.seller_tx_ok) {
      // If atomic operation failed, mark transaction as failed
      await db
        .update(paypalTransactions)
        .set({
          status: 'failed',
          paypalStatus: 'PROCESSING_FAILED',
          updatedAt: new Date(),
        })
        .where(eq(paypalTransactions.paypalOrderId, orderID));

      return NextResponse.json({ error: 'Purchase processing failed' }, { status: 409 });
    }

    // Create notification for the seller
    try {
      // Get the card and buyer info for the notification
      const [cardInfo] = await db
        .select({
          cardName: cards.name,
          sellerUserId: marketplaceListings.sellerUserId,
          priceUsd: marketplaceListings.priceUsd,
        })
        .from(marketplaceListings)
        .innerJoin(cards, eq(marketplaceListings.cardId, cards.id))
        .where(eq(marketplaceListings.id, listingId))
        .limit(1);

      if (cardInfo) {
        await notificationService.notifyCardSold(
          cardInfo.sellerUserId,
          currentUser.id,
          listingId,
          cardInfo.cardName,
          currentUser.displayName || currentUser.primaryEmail || 'Someone',
          parseFloat(cardInfo.priceUsd)
        );
      }
    } catch (error) {
      console.error('Failed to create sale notification:', error);
      // Don't fail the transaction for notification errors
    }

    return NextResponse.json({ 
      success: true, 
      captureId,
      transactionId: transaction.id 
    });

  } catch (error) {
    console.error('Error capturing PayPal payment:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
