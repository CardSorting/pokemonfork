import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../../src/db';
import { paypalTransactions, marketplaceListings, cards, sellerBalances, sellerTransactions, users, creditTransactions } from '../../../../src/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { notificationService } from '../../../../src/services/notification-service';
import { getCreditPackageById, getTotalCredits } from '../../../../src/utils/credit-packages';
import crypto from 'crypto';

const PAYPAL_WEBHOOK_ID = process.env.PAYPAL_WEBHOOK_ID;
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

async function verifyWebhookSignature(request: NextRequest, body: string) {
  if (!PAYPAL_WEBHOOK_ID) {
    console.error('PAYPAL_WEBHOOK_ID not configured');
    return false;
  }

  try {
    const accessToken = await getPayPalAccessToken();
    
    const headers = {
      'PAYPAL-TRANSMISSION-ID': request.headers.get('PAYPAL-TRANSMISSION-ID') || '',
      'PAYPAL-CERT-ID': request.headers.get('PAYPAL-CERT-ID') || '',
      'PAYPAL-TRANSMISSION-SIG': request.headers.get('PAYPAL-TRANSMISSION-SIG') || '',
      'PAYPAL-TRANSMISSION-TIME': request.headers.get('PAYPAL-TRANSMISSION-TIME') || '',
    };

    const verificationPayload = {
      transmission_id: headers['PAYPAL-TRANSMISSION-ID'],
      cert_id: headers['PAYPAL-CERT-ID'],
      auth_algo: 'SHA256withRSA',
      transmission_sig: headers['PAYPAL-TRANSMISSION-SIG'],
      transmission_time: headers['PAYPAL-TRANSMISSION-TIME'],
      webhook_id: PAYPAL_WEBHOOK_ID,
      webhook_event: JSON.parse(body),
    };

    const verifyResponse = await fetch(`${PAYPAL_BASE_URL}/v1/notifications/verify-webhook-signature`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify(verificationPayload),
    });

    const verifyData = await verifyResponse.json();
    return verifyData.verification_status === 'SUCCESS';
  } catch (error) {
    console.error('Error verifying webhook signature:', error);
    return false;
  }
}

async function handlePaymentCaptureCompleted(event: any) {
  const orderId = event.resource?.supplementary_data?.related_ids?.order_id;
  if (!orderId) {
    console.error('No order ID found in webhook event');
    return;
  }

  // Find the transaction in our database
  const [transaction] = await db
    .select()
    .from(paypalTransactions)
    .where(eq(paypalTransactions.paypalOrderId, orderId))
    .limit(1);

  if (!transaction) {
    console.error('Transaction not found for order ID:', orderId);
    return;
  }

  // Skip if already processed
  if (transaction.status === 'completed') {
    console.log('Transaction already completed for order ID:', orderId);
    return;
  }

  const captureId = event.resource?.id;

  try {
    if (transaction.reason === 'marketplace_purchase') {
      await handleMarketplacePurchase(transaction, orderId, captureId);
    } else if (transaction.reason === 'credit_purchase') {
      await handleCreditPurchase(transaction, orderId, captureId);
    }
  } catch (error) {
    console.error('Error processing webhook payment completion:', error);
    
    // Mark transaction as failed
    await db
      .update(paypalTransactions)
      .set({
        status: 'failed',
        paypalStatus: 'WEBHOOK_PROCESSING_FAILED',
        updatedAt: new Date(),
      })
      .where(eq(paypalTransactions.paypalOrderId, orderId));
  }
}

async function handleMarketplacePurchase(transaction: any, orderId: string, captureId: string) {
  const listingId = transaction.listingId;
  const userId = transaction.userId;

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
          buyer_user_id = ${userId}, 
          sold_at = CURRENT_TIMESTAMP, 
          updated_at = CURRENT_TIMESTAMP
      FROM listing_row AS lr
      WHERE ml.id = lr.id
      RETURNING ml.card_id, lr.seller_user_id, lr.price_usd
    ),
    transfer_card AS (
      UPDATE cards AS c
      SET user_id = ${userId}, updated_at = CURRENT_TIMESTAMP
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
      WHERE paypal_order_id = ${orderId}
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
    throw new Error('Marketplace purchase processing failed');
  }

  // Create notification for the seller
  try {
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

    const [buyer] = await db
      .select({ username: users.username, email: users.email })
      .from(users)
      .where(eq(users.userId, userId))
      .limit(1);

    if (cardInfo && buyer) {
      await notificationService.notifyCardSold(
        cardInfo.sellerUserId,
        userId,
        listingId,
        cardInfo.cardName,
        buyer.username || buyer.email || 'Someone',
        parseFloat(cardInfo.priceUsd)
      );
    }
  } catch (error) {
    console.error('Failed to create sale notification:', error);
  }
}

async function handleCreditPurchase(transaction: any, orderId: string, captureId: string) {
  const userId = transaction.userId;
  const packageId = transaction.packageId;

  // Get the credit package
  const creditPackage = getCreditPackageById(packageId);
  if (!creditPackage) {
    throw new Error('Invalid package ID');
  }

  const totalCredits = getTotalCredits(creditPackage);

  // Process the credit purchase atomically
  const result = await db.execute(sql`
    WITH update_user AS (
      UPDATE users
      SET credits = credits + ${totalCredits},
          updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ${userId}
      RETURNING user_id, credits
    ),
    update_transaction AS (
      UPDATE paypal_transactions
      SET status = 'completed',
          paypal_capture_id = ${captureId},
          paypal_status = 'COMPLETED',
          updated_at = CURRENT_TIMESTAMP
      WHERE paypal_order_id = ${orderId}
      RETURNING id
    ),
    insert_credit_transaction AS (
      INSERT INTO credit_transactions (user_id, delta, reason, created_at)
      VALUES (${userId}, ${totalCredits}, 'paypal_purchase', CURRENT_TIMESTAMP)
      RETURNING id
    )
    SELECT
      (SELECT credits FROM update_user) as new_balance,
      (SELECT 1 FROM update_transaction) as transaction_ok,
      (SELECT 1 FROM insert_credit_transaction) as credit_tx_ok;
  `);

  const ok = result?.rows?.[0];
  if (!ok || !ok.transaction_ok || !ok.credit_tx_ok) {
    throw new Error('Credit purchase processing failed');
  }
}

export async function POST(request: NextRequest) {
  try {
    // Only process webhooks for playmoretcg.com domain
    const host = request.headers.get('host');
    if (host !== 'playmoretcg.com' && host !== 'www.playmoretcg.com') {
      console.log('Webhook received for non-target domain:', host);
      return NextResponse.json({ message: 'Not processing for this domain' }, { status: 200 });
    }

    const body = await request.text();
    
    // Verify webhook signature
    const isValid = await verifyWebhookSignature(request, body);
    if (!isValid) {
      console.error('Invalid webhook signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const event = JSON.parse(body);
    console.log('PayPal webhook event:', event.event_type);

    switch (event.event_type) {
      case 'PAYMENT.CAPTURE.COMPLETED':
        await handlePaymentCaptureCompleted(event);
        break;
      case 'PAYMENT.CAPTURE.DENIED':
      case 'PAYMENT.CAPTURE.PENDING':
      case 'PAYMENT.CAPTURE.REFUNDED':
        // These events can be logged for monitoring but don't require action
        console.log(`PayPal event ${event.event_type} received for order:`, event.resource?.supplementary_data?.related_ids?.order_id);
        break;
      default:
        console.log('Unhandled PayPal webhook event type:', event.event_type);
    }

    return NextResponse.json({ message: 'Webhook processed successfully' }, { status: 200 });

  } catch (error) {
    console.error('Error processing PayPal webhook:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}