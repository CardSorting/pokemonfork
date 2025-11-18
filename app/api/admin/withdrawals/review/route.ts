import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../../../auth';
import { db } from '../../../../../src/db';
import {
  withdrawalRequests,
  sellerBalances,
  sellerTransactions,
} from '../../../../../src/db/schema';
import { eq, sql } from 'drizzle-orm';

const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID;
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET;
const PAYPAL_BASE_URL =
  process.env.NODE_ENV === 'production'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';

async function getPayPalAccessToken() {
  const auth = Buffer.from(
    `${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`,
  ).toString('base64');

  const response = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${auth}`,
    },
    body: 'grant_type=client_credentials',
  });

  const data = await response.json();
  return data.access_token;
}

async function createPayPalPayout(
  recipientEmail: string,
  amount: string,
  withdrawalId: number,
) {
  const accessToken = await getPayPalAccessToken();

  const payoutData = {
    sender_batch_header: {
      sender_batch_id: `withdrawal-${withdrawalId}-${Date.now()}`,
      email_subject: 'You have received a payment from PlayMore TCG',
      email_message:
        'Thank you for being a seller on PlayMore TCG. You have received a payment.',
    },
    items: [
      {
        recipient_type: 'EMAIL',
        amount: {
          value: amount,
          currency: 'USD',
        },
        receiver: recipientEmail,
        note: `PlayMore TCG marketplace earnings withdrawal - ID: ${withdrawalId}`,
        sender_item_id: `withdrawal-${withdrawalId}`,
      },
    ],
  };

  const response = await fetch(`${PAYPAL_BASE_URL}/v1/payments/payouts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payoutData),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(`PayPal payout failed: ${JSON.stringify(result)}`);
  }

  return result;
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const currentUser = session?.user;
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin
    const isAdmin =
      currentUser.email === process.env.ADMIN_EMAIL ||
      currentUser.id === process.env.ADMIN_USER_ID;
    if (!isAdmin) {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 },
      );
    }

    const body = await request.json();
    const { withdrawalId, action, notes } = body;

    if (!withdrawalId || !action || !['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid request parameters' },
        { status: 400 },
      );
    }

    // Get the withdrawal request
    const [withdrawal] = await db
      .select()
      .from(withdrawalRequests)
      .where(eq(withdrawalRequests.id, withdrawalId))
      .limit(1);

    if (!withdrawal) {
      return NextResponse.json(
        { error: 'Withdrawal request not found' },
        { status: 404 },
      );
    }

    if (withdrawal.status !== 'pending') {
      return NextResponse.json(
        { error: 'Withdrawal has already been processed' },
        { status: 400 },
      );
    }

    if (action === 'approve') {
      // Process approval and PayPal payout
      try {
        // Update withdrawal status to processing
        await db
          .update(withdrawalRequests)
          .set({
            status: 'processing',
            notes: notes || 'Approved by admin',
            processedAt: new Date(),
          })
          .where(eq(withdrawalRequests.id, withdrawalId));

        // Create PayPal payout
        const payoutResult = await createPayPalPayout(
          withdrawal.paypalEmail,
          withdrawal.amount,
          withdrawal.id,
        );

        const payoutId = payoutResult.batch_header?.payout_batch_id;

        // Update withdrawal with PayPal payout ID and complete status
        const result = await db.execute(sql`
          WITH update_withdrawal AS (
            UPDATE withdrawal_requests
            SET status = 'completed',
                paypal_payout_id = ${payoutId},
                completed_at = CURRENT_TIMESTAMP,
                notes = ${notes || 'Approved and paid via PayPal'}
            WHERE id = ${withdrawalId}
            RETURNING user_id, amount
          ),
          update_seller_balance AS (
            UPDATE seller_balances
            SET pending_balance = pending_balance - (SELECT amount FROM update_withdrawal),
                updated_at = CURRENT_TIMESTAMP
            WHERE user_id = (SELECT user_id FROM update_withdrawal)
            RETURNING user_id
          )
          SELECT
            (SELECT 1 FROM update_withdrawal) as withdrawal_ok,
            (SELECT 1 FROM update_seller_balance) as balance_ok;
        `);

        const outcome = result?.rows?.[0];
        if (!outcome || !outcome.withdrawal_ok || !outcome.balance_ok) {
          throw new Error('Database update failed');
        }

        return NextResponse.json({
          success: true,
          message: 'Withdrawal approved and PayPal payout initiated',
          payoutId,
        });
      } catch (error) {
        console.error('PayPal payout error:', error);

        // Revert withdrawal status to failed
        await db
          .update(withdrawalRequests)
          .set({
            status: 'failed',
            notes: `Failed to process PayPal payout: ${
              error instanceof Error ? error.message : 'Unknown error'
            }`,
            processedAt: new Date(),
          })
          .where(eq(withdrawalRequests.id, withdrawalId));

        // Return funds to available balance
        await db.execute(sql`
          UPDATE seller_balances
          SET available_balance = available_balance + ${withdrawal.amount},
              pending_balance = pending_balance - ${withdrawal.amount},
              updated_at = CURRENT_TIMESTAMP
          WHERE user_id = ${withdrawal.userId}
        `);

        return NextResponse.json(
          {
            error: 'PayPal payout failed. Funds returned to seller balance.',
          },
          { status: 500 },
        );
      }
    } else if (action === 'reject') {
      // Process rejection
      const result = await db.execute(sql`
        WITH update_withdrawal AS (
          UPDATE withdrawal_requests
          SET status = 'cancelled',
              notes = ${notes || 'Rejected by admin'},
              processed_at = CURRENT_TIMESTAMP
          WHERE id = ${withdrawalId}
          RETURNING user_id, amount
        ),
        update_seller_balance AS (
          UPDATE seller_balances
          SET available_balance = available_balance + (SELECT amount FROM update_withdrawal),
              pending_balance = pending_balance - (SELECT amount FROM update_withdrawal),
              updated_at = CURRENT_TIMESTAMP
          WHERE user_id = (SELECT user_id FROM update_withdrawal)
          RETURNING user_id
        ),
        insert_transaction AS (
          INSERT INTO seller_transactions (user_id, type, amount, description, withdrawal_id, created_at)
          SELECT uw.user_id, 'withdrawal', (SELECT amount FROM update_withdrawal), 'Withdrawal cancelled - funds returned', ${withdrawalId}, CURRENT_TIMESTAMP
          FROM update_withdrawal uw
          RETURNING id
        )
        SELECT
          (SELECT 1 FROM update_withdrawal) as withdrawal_ok,
          (SELECT 1 FROM update_seller_balance) as balance_ok,
          (SELECT 1 FROM insert_transaction) as transaction_ok;
      `);

      const outcome = result?.rows?.[0];
      if (!outcome || !outcome.withdrawal_ok || !outcome.balance_ok) {
        return NextResponse.json(
          { error: 'Failed to process rejection' },
          { status: 500 },
        );
      }

      return NextResponse.json({
        success: true,
        message: 'Withdrawal rejected. Funds returned to seller balance.',
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Error processing withdrawal review:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
