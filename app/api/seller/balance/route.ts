import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../../auth';
import { db } from '../../../../src/db';
import { sellerBalances, sellerTransactions } from '../../../../src/db/schema';
import { desc, eq } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const currentUser = session?.user;
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get seller balance
    const [balance] = await db
      .select()
      .from(sellerBalances)
      .where(eq(sellerBalances.userId, currentUser.id!))
      .limit(1);

    // Get recent transactions
    const transactions = await db
      .select()
      .from(sellerTransactions)
      .where(eq(sellerTransactions.userId, currentUser.id!))
      .orderBy(desc(sellerTransactions.createdAt))
      .limit(10);

    return NextResponse.json({
      balance: balance || {
        availableBalance: '0.00',
        pendingBalance: '0.00',
        totalEarnings: '0.00',
      },
      transactions,
    });
  } catch (error) {
    console.error('Error fetching seller balance:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
