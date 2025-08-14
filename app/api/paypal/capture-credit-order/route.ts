import { NextRequest, NextResponse } from 'next/server';
import { stackServerApp } from '../../../../stack';
import { db } from '../../../../src/db';
import { paypalTransactions, users, creditTransactions } from '../../../../src/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { getCreditPackageById, getTotalCredits } from '../../../../src/utils/credit-packages';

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
    const { orderID, packageId } = body;

    if (!orderID || !packageId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Get the credit package
    const creditPackage = getCreditPackageById(packageId);
    if (!creditPackage) {
      return NextResponse.json({ error: 'Invalid package ID' }, { status: 400 });
    }

    // Find the transaction in our database
    const [transaction] = await db
      .select()
      .from(paypalTransactions)
      .where(and(
        eq(paypalTransactions.paypalOrderId, orderID),
        eq(paypalTransactions.userId, currentUser.id),
        eq(paypalTransactions.reason, 'credit_purchase')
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
    const totalCredits = getTotalCredits(creditPackage);

    // Process the credit purchase atomically
    const result = await db.execute(sql`
      WITH update_user AS (
        UPDATE users
        SET credits = credits + ${totalCredits},
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ${currentUser.id}
        RETURNING user_id, credits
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
      insert_credit_transaction AS (
        INSERT INTO credit_transactions (user_id, delta, reason, created_at)
        VALUES (${currentUser.id}, ${totalCredits}, 'paypal_purchase', CURRENT_TIMESTAMP)
        RETURNING id
      )
      SELECT
        (SELECT credits FROM update_user) as new_balance,
        (SELECT 1 FROM update_transaction) as transaction_ok,
        (SELECT 1 FROM insert_credit_transaction) as credit_tx_ok;
    `);

    const ok = result?.rows?.[0];
    if (!ok || !ok.transaction_ok || !ok.credit_tx_ok) {
      // If atomic operation failed, mark transaction as failed
      await db
        .update(paypalTransactions)
        .set({
          status: 'failed',
          paypalStatus: 'PROCESSING_FAILED',
          updatedAt: new Date(),
        })
        .where(eq(paypalTransactions.paypalOrderId, orderID));

      return NextResponse.json({ error: 'Credit purchase processing failed' }, { status: 409 });
    }

    return NextResponse.json({ 
      success: true, 
      captureId,
      creditsAdded: totalCredits,
      newBalance: ok.new_balance,
      transactionId: transaction.id 
    });

  } catch (error) {
    console.error('Error capturing PayPal credit payment:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
