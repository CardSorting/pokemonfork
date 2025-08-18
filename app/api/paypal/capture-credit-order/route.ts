import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../../auth';
import { db } from '../../../../src/db';
import { paypalTransactions, users, creditTransactions } from '../../../../src/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { getCreditPackageById, getTotalCredits } from '../../../../src/utils/credit-packages';
import { CreditService } from '../../../../src/services/credit-service';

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
    const session = await auth();
    const currentUser = session?.user;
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
        eq(paypalTransactions.userId, currentUser.id!),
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

    // Add credits using the atomic service
    const creditResult = await CreditService.addCredits({
      userId: currentUser.id!,
      amount: totalCredits,
      reason: 'paypal_purchase',
      metadata: { 
        paypalOrderId: orderID,
        paypalCaptureId: captureId,
        packageId: packageId
      }
    });

    if (!creditResult.success) {
      console.error('[PayPal] Credit addition failed:', creditResult.error);
      
      // Mark transaction as failed
      await db
        .update(paypalTransactions)
        .set({
          status: 'failed',
          paypalStatus: 'CREDIT_PROCESSING_FAILED',
          updatedAt: new Date(),
        })
        .where(eq(paypalTransactions.paypalOrderId, orderID));

      return NextResponse.json({ error: 'Credit purchase processing failed' }, { status: 409 });
    }

    // Update PayPal transaction record
    try {
      await db
        .update(paypalTransactions)
        .set({
          status: 'completed',
          paypalCaptureId: captureId,
          paypalStatus: 'COMPLETED',
          updatedAt: new Date(),
        })
        .where(eq(paypalTransactions.paypalOrderId, orderID));
    } catch (updateError) {
      console.error('[PayPal] Failed to update transaction status:', updateError);
      // Credits were already added, so don't fail the request
    }

    return NextResponse.json({ 
      success: true, 
      captureId,
      creditsAdded: totalCredits,
      newBalance: creditResult.newBalance,
      transactionId: creditResult.transactionId 
    });

  } catch (error) {
    console.error('Error capturing PayPal credit payment:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
