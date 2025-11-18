import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../../auth';
import { db } from '../../../../src/db';
import {
  sellerBalances,
  withdrawalRequests,
  sellerTransactions,
} from '../../../../src/db/schema';
import { eq, sql, and, desc } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const currentUser = session?.user;
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { amount, paypalEmail } = body;

    if (!amount || !paypalEmail) {
      return NextResponse.json(
        { error: 'Amount and PayPal email are required' },
        { status: 400 },
      );
    }

    const withdrawAmount = parseFloat(amount);
    if (!Number.isFinite(withdrawAmount) || withdrawAmount <= 0) {
      return NextResponse.json(
        { error: 'Invalid withdrawal amount' },
        { status: 400 },
      );
    }

    if (withdrawAmount < 1.0) {
      return NextResponse.json(
        { error: 'Minimum withdrawal amount is $1.00' },
        { status: 400 },
      );
    }

    // Validate PayPal email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(paypalEmail)) {
      return NextResponse.json(
        { error: 'Invalid PayPal email format' },
        { status: 400 },
      );
    }

    // Process withdrawal request atomically
    const result = await db.execute(sql`
      WITH balance_check AS (
        SELECT available_balance
        FROM seller_balances
        WHERE user_id = ${currentUser.id} AND available_balance >= ${withdrawAmount}
      ),
      update_balance AS (
        UPDATE seller_balances
        SET available_balance = available_balance - ${withdrawAmount},
            pending_balance = pending_balance + ${withdrawAmount},
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ${currentUser.id} AND EXISTS (SELECT 1 FROM balance_check)
        RETURNING user_id
      ),
      insert_withdrawal AS (
        INSERT INTO withdrawal_requests (user_id, amount, paypal_email, status, requested_at)
        SELECT ${currentUser.id}, ${withdrawAmount}, ${paypalEmail}, 'pending', CURRENT_TIMESTAMP
        WHERE EXISTS (SELECT 1 FROM update_balance)
        RETURNING id
      ),
      insert_transaction AS (
        INSERT INTO seller_transactions (user_id, type, amount, description, withdrawal_id, created_at)
        SELECT ${currentUser.id}, 'withdrawal', -${withdrawAmount}, 'Withdrawal request', iw.id, CURRENT_TIMESTAMP
        FROM insert_withdrawal iw
        RETURNING id
      )
      SELECT
        (SELECT 1 FROM balance_check) as balance_ok,
        (SELECT 1 FROM update_balance) as update_ok,
        (SELECT id FROM insert_withdrawal) as withdrawal_id,
        (SELECT 1 FROM insert_transaction) as transaction_ok;
    `);

    const outcome = result?.rows?.[0];
    if (!outcome || !outcome.balance_ok) {
      return NextResponse.json(
        { error: 'Insufficient balance' },
        { status: 400 },
      );
    }

    if (
      !outcome.update_ok ||
      !outcome.withdrawal_id ||
      !outcome.transaction_ok
    ) {
      return NextResponse.json(
        { error: 'Withdrawal request failed' },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      withdrawalId: outcome.withdrawal_id,
      message:
        'Withdrawal request submitted successfully. Processing may take 1-3 business days.',
    });
  } catch (error) {
    console.error('Error processing withdrawal request:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const currentUser = session?.user;
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const withdrawals = await db
      .select()
      .from(withdrawalRequests)
      .where(eq(withdrawalRequests.userId, currentUser.id!))
      .orderBy(desc(withdrawalRequests.requestedAt))
      .limit(20);

    return NextResponse.json({ withdrawals });
  } catch (error) {
    console.error('Error fetching withdrawal requests:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
