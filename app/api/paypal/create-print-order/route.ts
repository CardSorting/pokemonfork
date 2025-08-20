import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../../auth';
import { db } from '../../../../src/db';
import { cards, paypalTransactions } from '../../../../src/db/schema';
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
    const { cardId, customerInfo, shippingAddress } = body;

    if (!cardId || !customerInfo || !shippingAddress) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Verify the card exists
    const [card] = await db
      .select()
      .from(cards)
      .where(eq(cards.id, cardId))
      .limit(1);

    if (!card) {
      return NextResponse.json({ error: 'Card not found' }, { status: 404 });
    }

    // Calculate shipping cost based on country
    const isInternational = !DOMESTIC_COUNTRIES.includes(shippingAddress.country?.toUpperCase());
    const shippingPrice = isInternational ? INTERNATIONAL_SHIPPING : DOMESTIC_SHIPPING;
    const totalPrice = PRINT_PRICE + shippingPrice;

    // Create PayPal order
    const accessToken = await getPayPalAccessToken();

    const orderData = {
      intent: 'CAPTURE',
      purchase_units: [{
        amount: {
          currency_code: 'USD',
          value: totalPrice.toFixed(2),
          breakdown: {
            item_total: {
              currency_code: 'USD',
              value: PRINT_PRICE.toFixed(2),
            },
            shipping: {
              currency_code: 'USD',
              value: shippingPrice.toFixed(2),
            },
          },
        },
        items: [{
          name: `Physical Print: ${card.name}`,
          description: `High-quality physical print of your custom ${card.name} Pokemon card`,
          unit_amount: {
            currency_code: 'USD',
            value: PRINT_PRICE.toFixed(2),
          },
          quantity: '1',
          category: 'PHYSICAL_GOODS',
        }],
        shipping: {
          name: {
            full_name: customerInfo.name,
          },
          address: {
            address_line_1: shippingAddress.address,
            address_line_2: shippingAddress.address2 || '',
            admin_area_2: shippingAddress.city,
            admin_area_1: shippingAddress.state,
            postal_code: shippingAddress.zip,
            country_code: shippingAddress.countryCode || 'US',
          },
        },
      }],
      application_context: {
        return_url: `${request.nextUrl.origin}/gallery/${cardId}?print-order=success`,
        cancel_url: `${request.nextUrl.origin}/gallery/${cardId}?print-order=cancelled`,
        shipping_preference: 'SET_PROVIDED_ADDRESS',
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
      amountUsd: totalPrice.toFixed(2),
      status: 'pending',
      reason: 'print_order',
    });

    return NextResponse.json({ 
      id: order.id,
      printPrice: PRINT_PRICE,
      shippingPrice: shippingPrice,
      totalPrice: totalPrice,
      isInternational: isInternational,
    });
  } catch (error) {
    console.error('Error creating PayPal print order:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
