import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../src/db';
import { boosterJobs } from '../../../src/db/schema/booster-jobs';
import { auth } from '../../../auth';
import { users } from '../../../src/db/schema/users';
import { creditTransactions } from '../../../src/db/schema/credit-transactions';
import { and, desc, eq, gt, isNull, lte, or, sql } from 'drizzle-orm';
import { userService } from '../../../src/services/user-service';
import { CreditService } from '../../../src/services/credit-service';
import { BOOSTER_COST_CREDITS } from '../../../src/constants';


export async function POST(request: NextRequest) {
  console.log('[booster-open] Received request.');
  try {
    // Parse request body to get pack slug
    const body = await request.json();
    const packSlug = body.packSlug || null;
    console.log(`[booster-open] Pack slug: ${packSlug}`);
    
    const session = await auth();
    const currentUser = session?.user;
    if (!currentUser) {
      console.log('[booster-open] Unauthorized.');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.log(`[booster-open] User identified: ${currentUser.id}`);

    // Ensure a local user record exists to satisfy FK on booster_jobs.user_id
    try {
      const email = (currentUser as any)?.email ?? (currentUser as any)?.email ?? undefined;
      const username = (currentUser as any)?.username ?? (currentUser as any)?.name ?? undefined;
      
      const result = await userService.ensureUserExists({
        userId: currentUser.id!,
        email,
        username,
      });

      // Log welcome for new users opening their first booster
      if (result.isNewUser && result.creditsAwarded) {
        console.log(`[booster-open] 🎉 New user ${currentUser.id} opening their first booster with ${result.creditsAwarded} welcome credits!`);
      }
    } catch (e) {
      console.error('[booster-open] Failed to ensure user exists:', e);
      return NextResponse.json({ error: 'Failed to prepare user account' }, { status: 500 });
    }

    // First validate user has enough credits
    const hasCredits = await CreditService.hasEnoughCredits(currentUser.id!, BOOSTER_COST_CREDITS);
    if (!hasCredits) {
      const balance = await CreditService.getBalance(currentUser.id!);
      if (!balance) {
        return NextResponse.json({ error: 'Account not found' }, { status: 404 });
      }
      return NextResponse.json({ 
        error: 'Insufficient credits for booster pack opening.',
        required: BOOSTER_COST_CREDITS,
        available: balance.balance,
        message: `${BOOSTER_COST_CREDITS} credits are required to open a booster pack. You currently have ${balance.balance} credits.`,
        suggestedAction: 'purchase_credits'
      }, { status: 402 });
    }

    let createdJobId: number | null = null;
    try {
      // Atomically: create job, deduct credits, and record transaction
      const result = await db.execute(sql`
        WITH inserted_job AS (
          INSERT INTO booster_jobs (user_id, pack_slug, status, created_at, updated_at)
          VALUES (${currentUser.id}, ${packSlug}, 'pending', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          RETURNING id
        ),
        credit_deduction AS (
          UPDATE users
          SET credits = credits - ${BOOSTER_COST_CREDITS},
              updated_at = CURRENT_TIMESTAMP
          WHERE user_id = ${currentUser.id} 
            AND credits >= ${BOOSTER_COST_CREDITS}
            AND is_active = true
          RETURNING user_id, credits as new_balance
        ),
        transaction_log AS (
          INSERT INTO credit_transactions (user_id, delta, reason, job_id, created_at)
          SELECT 
            ${currentUser.id}, 
            ${-BOOSTER_COST_CREDITS}, 
            'booster_open',
            ij.id,
            CURRENT_TIMESTAMP
          FROM inserted_job ij
          WHERE EXISTS (SELECT 1 FROM credit_deduction)
          RETURNING id as transaction_id
        )
        SELECT 
          ij.id as job_id,
          cd.new_balance,
          tl.transaction_id
        FROM inserted_job ij
        CROSS JOIN credit_deduction cd
        CROSS JOIN transaction_log tl;
      `);

      const row = result?.rows?.[0];
      if (!row) {
        // Check specific failure reason
        const balance = await CreditService.getBalance(currentUser.id!);
        if (!balance) {
          return NextResponse.json({ error: 'Account not found' }, { status: 403 });
        }
        if (!balance.isActive) {
          return NextResponse.json({ error: 'Account is inactive' }, { status: 403 });
        }
        if (balance.balance < BOOSTER_COST_CREDITS) {
          return NextResponse.json({ 
            error: 'Insufficient credits for booster pack opening.',
            required: BOOSTER_COST_CREDITS,
            available: balance.balance,
            message: `${BOOSTER_COST_CREDITS} credits are required to open a booster pack. You currently have ${balance.balance} credits.`,
            suggestedAction: 'purchase_credits'
          }, { status: 402 });
        }
        return NextResponse.json({ error: 'Transaction failed' }, { status: 500 });
      }
      
      createdJobId = Number(row.job_id);
      console.log(`[booster-open] Successfully charged ${BOOSTER_COST_CREDITS} credits. New balance: ${row.new_balance}`);
    } catch (err) {
      console.error('[booster-open] Failed to charge credits and create job:', err);
      return NextResponse.json({ error: 'Failed to open booster. Please try again later.' }, { status: 500 });
    }

    const job = { id: createdJobId! } as { id: number };
    console.log(`[booster-open] Created job with id: ${job.id}`);

    const baseUrl = new URL('/', request.url).origin;
    console.log(`[booster-open] 🚀 Adding job ${job.id} to pg-boss queue system`);
    
    try {
      // Use pg-boss queue system
      const { addJobToQueue } = await import('../../../src/features/booster-queue/manager');
      
      // Determine priority (1-10, lower number = higher priority)
      let priority = 5; // Default priority
      // You could implement premium user logic here
      // if (await isPremiumUser(currentUser.id!)) priority = 3;
      
      // Submit to pg-boss queue
      const success = await addJobToQueue({
        id: job.id,
        userId: currentUser.id!,
        baseUrl,
        priority,
        type: 'full_job'
      });
      
      if (success) {
        console.log(`[booster-open] ✅ Job ${job.id} submitted to pg-boss queue (priority: ${priority})`);
        return NextResponse.json({ 
          jobId: job.id,
          priority,
          system: 'pg-boss'
        });
      } else {
        console.warn(`[booster-open] ⚠️  Pg-boss queue submission failed for job ${job.id}, trying fallback`);
        throw new Error('Pg-boss queue submission failed');
      }
    } catch (queueErr) {
      console.error('[booster-open] ❌ Pg-boss queue submission failed, attempting inline processing:', queueErr);
      try {
        // Fallback to direct processing if queue fails
        const { generateCard } = await import('../../../src/features/booster-queue/processing');
        console.log(`[booster-open] 🔧 Starting inline processing for job ${job.id}`);
        await generateCard(job.id, currentUser.id!, baseUrl);
        console.log(`[booster-open] ✅ Inline processing complete for job ${job.id}`);
        return NextResponse.json({ jobId: job.id, inline: true });
      } catch (inlineErr) {
        console.error('[booster-open] ❌ Inline processing also failed:', inlineErr);
        
        // Refund credits since processing failed
        try {
          const refundResult = await CreditService.addCredits({
            userId: currentUser.id!,
            amount: BOOSTER_COST_CREDITS,
            reason: 'booster_processing_failed',
            jobId: job.id
          });
          
          if (refundResult.success) {
            console.log(`[booster-open] 💰 Refunded ${BOOSTER_COST_CREDITS} credits to user ${currentUser.id} due to processing failure`);
          } else {
            console.error(`[booster-open] ❌ Failed to refund credits: ${refundResult.error}`);
          }
        } catch (refundErr) {
          console.error('[booster-open] ❌ Credit refund failed:', refundErr);
        }
        
        return NextResponse.json({ error: 'All processing methods failed' }, { status: 500 });
      }
    }
  } catch (e) {
    console.error('[booster-open] Error:', e);
    return NextResponse.json({ error: 'Failed to create booster job' }, { status: 500 });
  }
}
