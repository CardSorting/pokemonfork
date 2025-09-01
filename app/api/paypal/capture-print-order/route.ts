import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../../auth';
import { db } from '../../../../src/db';
import { paypalTransactions, printOrders } from '../../../../src/db/schema';
import { eq } from 'drizzle-orm';

const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID;
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET;
const PAYPAL_BASE_URL = process.env.NODE_ENV === 'production' 
  ? 'https://api-m.paypal.com' 
  : 'https://api-m.sandbox.paypal.com';

// Print pricing constants
const PRINT_PRICE = 4.99;
const DOMESTIC_SHIPPING = 0.00;
const INTERNATIONAL_SHIPPING = 10.00;

// Countries that qualify for free shipping (domestic US)
const DOMESTIC_COUNTRIES = ['US', 'USA', 'United States'];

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
    const { orderID, customerInfo, shippingAddress, cardId, specialCardId, cardType, cardName } = body;

    if (!orderID || !customerInfo || !shippingAddress || (!cardId && !specialCardId)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (cardId && specialCardId) {
      return NextResponse.json({ error: 'Cannot specify both cardId and specialCardId' }, { status: 400 });
    }

    // Find the PayPal transaction
    const [transaction] = await db
      .select()
      .from(paypalTransactions)
      .where(eq(paypalTransactions.paypalOrderId, orderID))
      .limit(1);

    if (!transaction) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    if (transaction.userId !== currentUser.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Capture the PayPal order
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
      return NextResponse.json({ error: 'Failed to capture payment' }, { status: 500 });
    }

    const captureId = captureData.purchase_units[0]?.payments?.captures?.[0]?.id;

    // Calculate pricing
    const isInternational = !DOMESTIC_COUNTRIES.includes(shippingAddress.country?.toUpperCase());
    const shippingPrice = isInternational ? INTERNATIONAL_SHIPPING : DOMESTIC_SHIPPING;
    const totalPrice = PRINT_PRICE + shippingPrice;

    // Start database transaction
    await db.transaction(async (tx) => {
      // Update PayPal transaction
      await tx
        .update(paypalTransactions)
        .set({
          status: 'completed',
          paypalStatus: captureData.status,
          paypalCaptureId: captureId,
          updatedAt: new Date(),
        })
        .where(eq(paypalTransactions.id, transaction.id));

      // Create print order with support for both card types
      await tx.insert(printOrders).values({
        userId: currentUser.id!,
        cardId: cardId ? parseInt(cardId) : null,
        specialCardId: specialCardId ? parseInt(specialCardId) : null,
        cardType: cardType || (cardId ? 'regular' : 'special'),
        cardName: cardName || 'Unknown Card',
        paypalTransactionId: transaction.id,
        customerName: customerInfo.name,
        customerEmail: customerInfo.email,
        customerPhone: customerInfo.phone || null,
        shippingAddress: {
          address: shippingAddress.address,
          address2: shippingAddress.address2 || '',
          city: shippingAddress.city,
          state: shippingAddress.state,
          zip: shippingAddress.zip,
          country: shippingAddress.country,
          countryCode: shippingAddress.countryCode || 'US',
        },
        printPrice: PRINT_PRICE.toFixed(2),
        shippingPrice: shippingPrice.toFixed(2),
        totalPrice: totalPrice.toFixed(2),
        isInternational: isInternational,
        status: 'pending',
      });
    });

    return NextResponse.json({
      success: true,
      captureId: captureId,
      orderStatus: captureData.status,
      printPrice: PRINT_PRICE,
      shippingPrice: shippingPrice,
      totalPrice: totalPrice,
    });
  } catch (error) {
    console.error('Error capturing PayPal print order:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
