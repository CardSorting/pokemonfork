import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../auth';
import { db } from '../../../src/db';
import { printOrders, cards, paypalTransactions } from '../../../src/db/schema';
import { eq, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const currentUser = session?.user;
    
    if (!currentUser?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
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
        paypalOrderId: paypalTransactions.paypalOrderId,
      })
      .from(printOrders)
      .leftJoin(cards, eq(printOrders.cardId, cards.id))
      .leftJoin(paypalTransactions, eq(printOrders.paypalTransactionId, paypalTransactions.id))
      .where(eq(printOrders.userId, currentUser.id))
      .orderBy(desc(printOrders.createdAt));

    return NextResponse.json({ orders });
  } catch (error) {
    console.error('Error fetching user print orders:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
