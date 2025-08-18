import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../../auth';
import { db } from '../../../../src/db';
import { paypalTransactions } from '../../../../src/db/schema';
import { getCreditPackageById } from '../../../../src/utils/credit-packages';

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
    const { packageId } = body;

    if (!packageId) {
      return NextResponse.json({ error: 'Missing package ID' }, { status: 400 });
    }

    // Get the credit package
    const creditPackage = getCreditPackageById(packageId);
    if (!creditPackage) {
      return NextResponse.json({ error: 'Invalid package ID' }, { status: 400 });
    }

    // Create PayPal order
    const accessToken = await getPayPalAccessToken();

    const orderData = {
      intent: 'CAPTURE',
      purchase_units: [{
        amount: {
          currency_code: 'USD',
          value: creditPackage.priceUsd.toFixed(2),
        },
        description: `${creditPackage.name} - ${creditPackage.credits} Credits${creditPackage.bonus ? ` + ${creditPackage.bonus} Bonus` : ''} for PlayMore TCG`,
      }],
      application_context: {
        return_url: `${request.nextUrl.origin}/credits?payment=success`,
        cancel_url: `${request.nextUrl.origin}/credits?payment=cancelled`,
      },
    };

    const paypalResponse = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify(orderData),
    });

    const order = await paypalResponse.json();

    if (!paypalResponse.ok) {
      console.error('PayPal order creation failed:', order);
      return NextResponse.json({ error: 'Failed to create PayPal order' }, { status: 500 });
    }

    // Store the transaction in our database
    await db.insert(paypalTransactions).values({
      userId: currentUser.id!,
      paypalOrderId: order.id,
      listingId: null, // null for credit purchases
      amountUsd: creditPackage.priceUsd.toFixed(2),
      status: 'pending',
      reason: 'credit_purchase',
    });

    return NextResponse.json({ 
      id: order.id,
      package: creditPackage 
    });
  } catch (error) {
    console.error('Error creating PayPal credit order:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
