import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../../auth';
import { db } from '../../../../src/db';
import { marketplaceListings, paypalTransactions } from '../../../../src/db/schema';
import { eq, and } from 'drizzle-orm';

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
    const { amount, listingId, currency = 'USD' } = body;

    if (!amount || !listingId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Verify the listing exists and is available
    const [listing] = await db
      .select()
      .from(marketplaceListings)
      .where(and(
        eq(marketplaceListings.id, listingId),
        eq(marketplaceListings.status, 'active')
      ))
      .limit(1);

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found or no longer available' }, { status: 404 });
    }

    // Verify the amount matches the listing price (convert credits to USD)
    const expectedAmount = listing.priceCredits / 100;
    const requestedAmount = parseFloat(amount);
    
    if (Math.abs(expectedAmount - requestedAmount) > 0.01) {
      return NextResponse.json({ error: 'Price mismatch' }, { status: 400 });
    }

    // Create PayPal order
    const accessToken = await getPayPalAccessToken();

    const orderData = {
      intent: 'CAPTURE',
      purchase_units: [{
        amount: {
          currency_code: currency,
          value: amount,
        },
        description: `Purchase of Trading Card from PlayMore TCG Marketplace`,
      }],
      application_context: {
        return_url: `${request.nextUrl.origin}/marketplace/${listingId}?payment=success`,
        cancel_url: `${request.nextUrl.origin}/marketplace/${listingId}?payment=cancelled`,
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
      listingId: listingId,
      amountUsd: amount,
      status: 'pending',
      reason: 'marketplace_purchase',
    });

    return NextResponse.json({ id: order.id });
  } catch (error) {
    console.error('Error creating PayPal order:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
