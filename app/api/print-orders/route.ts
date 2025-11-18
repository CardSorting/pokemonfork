import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../auth';
import { db } from '../../../src/db';
import { cards, printOrders } from '../../../src/db/schema';
import { desc, eq } from 'drizzle-orm';
import { CreditService } from '../../../src/services/credit-service';

export async function GET(_request: NextRequest) {
  try {
    const session = await auth();
    const currentUser = session?.user;

    if (!currentUser?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 },
      );
    }

    // Fetch orders for the current user
    const orders = await db
      .select({
        id: printOrders.id,
        cardId: printOrders.cardId,
        customerName: printOrders.customerName,
        customerEmail: printOrders.customerEmail,
        shippingAddress: printOrders.shippingAddress,
        printPrice: printOrders.printPrice,
        shippingPrice: printOrders.shippingPrice,
        totalPrice: printOrders.totalPrice,
        isInternational: printOrders.isInternational,
        status: printOrders.status,
        trackingNumber: printOrders.trackingNumber,
        createdAt: printOrders.createdAt,
        updatedAt: printOrders.updatedAt,
        cardName: cards.name,
        specialCardName: printOrders.cardName,
      })
      .from(printOrders)
      .leftJoin(cards, eq(printOrders.cardId, cards.id))
      .where(eq(printOrders.userId, currentUser.id))
      .orderBy(desc(printOrders.createdAt));

    return NextResponse.json({ orders });
  } catch (error) {
    console.error('Error fetching user print orders:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const currentUser = session?.user;

    if (!currentUser?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 },
      );
    }

    const body = await request.json();
    const {
      cardId,
      specialCardId,
      customerInfo,
      shippingAddress,
      paymentMethod,
      totalCredits,
      totalAmount,
    } = body;

    // Validate required fields
    if (
      (!cardId && !specialCardId) ||
      !customerInfo?.name ||
      !customerInfo?.email ||
      !shippingAddress?.address ||
      !shippingAddress?.city ||
      !shippingAddress?.state ||
      !shippingAddress?.zip ||
      !shippingAddress?.country
    ) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 },
      );
    }

    if (paymentMethod !== 'credits') {
      return NextResponse.json(
        { error: 'Only credit payments are supported' },
        { status: 400 },
      );
    }

    // Check if user has enough credits
    const hasEnoughCredits = await CreditService.hasEnoughCredits(
      currentUser.id,
      totalCredits,
    );
    if (!hasEnoughCredits) {
      return NextResponse.json(
        { error: 'Insufficient credits' },
        { status: 400 },
      );
    }

    // Get card information for naming
    let cardName = '';
    if (cardId) {
      const cardInfo = await db
        .select({ name: cards.name })
        .from(cards)
        .where(eq(cards.id, cardId))
        .limit(1);
      cardName = cardInfo[0]?.name || 'Card';
    } else if (specialCardId) {
      // Special card name is stored in the print order itself
      cardName = 'Special Card';
    }

    // Determine if international
    const DOMESTIC_COUNTRIES = ['US', 'USA', 'United States'];
    const isInternational = !DOMESTIC_COUNTRIES.includes(
      shippingAddress.country?.toUpperCase(),
    );
    const shippingPrice = isInternational ? 10.0 : 0.0;
    const printPrice = 4.99;

    // Use database transaction to create order and deduct credits atomically
    const result = await db.transaction(async tx => {
      // Create the print order
      const [newOrder] = await tx
        .insert(printOrders)
        .values({
          userId: currentUser.id as string,
          cardId: cardId || null,
          specialCardId: specialCardId || null,
          cardType: specialCardId ? 'special' : 'regular',
          cardName,
          customerName: customerInfo.name,
          customerEmail: customerInfo.email,
          customerPhone: customerInfo.phone || null,
          shippingAddress: JSON.stringify(shippingAddress),
          printPrice: printPrice.toString(),
          shippingPrice: shippingPrice.toString(),
          totalPrice: totalAmount.toString(),
          isInternational,
          status: 'pending',
        })
        .returning({ id: printOrders.id });

      // Deduct credits
      const creditResult = await CreditService.deductCredits({
        userId: currentUser.id as string,
        amount: totalCredits,
        reason: `print_order_${newOrder.id}`,
      });

      if (!creditResult.success) {
        throw new Error('Credit deduction failed');
      }

      return { orderId: newOrder.id, creditResult };
    });

    return NextResponse.json({
      success: true,
      orderId: result.orderId,
      message: 'Print order created successfully',
    });
  } catch (error) {
    console.error('Error creating print order:', error);
    return NextResponse.json(
      { error: 'Failed to create print order' },
      { status: 500 },
    );
  }
}
