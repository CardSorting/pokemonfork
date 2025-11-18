import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../../src/db';
import {
  printOrders,
  cards,
  paypalTransactions,
  claimedSpecialCards,
} from '../../../../src/db/schema';
import { eq, desc, and, sql } from 'drizzle-orm';
import { requireAdmin } from '../../../../src/utils/adminAuth';

export async function GET(request: NextRequest) {
  try {
    // Check admin authentication
    await requireAdmin();

    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const offset = parseInt(url.searchParams.get('offset') || '0');

    // Build the base query with support for both regular and special cards
    const baseQuery = db
      .select({
        id: printOrders.id,
        cardId: printOrders.cardId,
        specialCardId: printOrders.specialCardId,
        cardType: printOrders.cardType,
        cardName: printOrders.cardName,
        userId: printOrders.userId,
        customerName: printOrders.customerName,
        customerEmail: printOrders.customerEmail,
        customerPhone: printOrders.customerPhone,
        shippingAddress: printOrders.shippingAddress,
        printPrice: printOrders.printPrice,
        shippingPrice: printOrders.shippingPrice,
        totalPrice: printOrders.totalPrice,
        isInternational: printOrders.isInternational,
        status: printOrders.status,
        trackingNumber: printOrders.trackingNumber,
        adminNotes: printOrders.adminNotes,
        createdAt: printOrders.createdAt,
        updatedAt: printOrders.updatedAt,
        regularCardName: cards.name,
        specialCardName: claimedSpecialCards.cardName,
        paypalOrderId: paypalTransactions.paypalOrderId,
        paypalCaptureId: paypalTransactions.paypalCaptureId,
      })
      .from(printOrders)
      .leftJoin(cards, eq(printOrders.cardId, cards.id))
      .leftJoin(
        claimedSpecialCards,
        eq(printOrders.specialCardId, claimedSpecialCards.id),
      )
      .leftJoin(
        paypalTransactions,
        eq(printOrders.paypalTransactionId, paypalTransactions.id),
      );

    // Apply filters
    const whereConditions = [];
    if (status) {
      whereConditions.push(eq(printOrders.status, status));
    }

    const query =
      whereConditions.length > 0
        ? baseQuery.where(and(...whereConditions))
        : baseQuery;

    const orders = await query
      .orderBy(desc(printOrders.createdAt))
      .limit(limit)
      .offset(offset);

    // Get total count for pagination
    const countQuery =
      whereConditions.length > 0
        ? db
            .select({ count: sql<number>`count(*)` })
            .from(printOrders)
            .where(and(...whereConditions))
        : db.select({ count: sql<number>`count(*)` }).from(printOrders);

    const [{ count }] = await countQuery;

    return NextResponse.json({
      orders,
      total: count,
      limit,
      offset,
    });
  } catch (error) {
    console.error('Error fetching print orders:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
