import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../src/db';
import { boosterJobs } from '../../../src/db/schema/booster-jobs';
import { stackServerApp } from '../../../stack';
import { users } from '../../../src/db/schema/users';
import { creditTransactions } from '../../../src/db/schema/credit-transactions';
import { and, desc, eq, gt, isNull, lte, or, sql } from 'drizzle-orm';
import { userService } from '../../../src/services/user-service';
import { BOOSTER_COST_CREDITS } from '../../../src/constants';


export async function POST(request: NextRequest) {
  console.log('[booster-open] Received request.');
  try {
    const currentUser = await stackServerApp.getUser();
    if (!currentUser) {
      console.log('[booster-open] Unauthorized.');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.log(`[booster-open] User identified: ${currentUser.id}`);

    // Ensure a local user record exists to satisfy FK on booster_jobs.user_id
    try {
      const email = (currentUser as any)?.email ?? (currentUser as any)?.primaryEmail ?? undefined;
      const username = (currentUser as any)?.username ?? (currentUser as any)?.displayName ?? undefined;
      
      const result = await userService.ensureUserExists({
        userId: currentUser.id,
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

    let createdJobId: number | null = null;
    try {
      // Atomically: ensure user has credits, decrement credits, create job, and record transaction
      const delta = -BOOSTER_COST_CREDITS;
      const result = await db.execute(sql`
        WITH updated_user AS (
          UPDATE users
          SET credits = credits - ${BOOSTER_COST_CREDITS},
              updated_at = CURRENT_TIMESTAMP
          WHERE user_id = ${currentUser.id} AND credits >= ${BOOSTER_COST_CREDITS}
          RETURNING user_id
        ),
        inserted_job AS (
          INSERT INTO booster_jobs (user_id, status, created_at, updated_at)
          SELECT ${currentUser.id}, 'pending', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
          WHERE EXISTS (SELECT 1 FROM updated_user)
          RETURNING id
        ),
        inserted_tx AS (
          INSERT INTO credit_transactions (user_id, delta, reason, job_id, created_at)
          SELECT ${currentUser.id}, ${delta}, 'booster_open', inserted_job.id, CURRENT_TIMESTAMP
          FROM inserted_job
          RETURNING 1
        )
        SELECT id FROM inserted_job;
      `);

      const row = result?.rows?.[0];
      if (!row) {
        // Determine specific reason: likely insufficient credits
        const userRes = await db
          .select({ credits: users.credits })
          .from(users)
          .where(eq(users.userId, currentUser.id))
          .limit(1);
        const credits = userRes[0]?.credits ?? 0;
        const msg = credits < BOOSTER_COST_CREDITS ? 'Not enough credits' : 'Unavailable';
        return NextResponse.json({ error: msg }, { status: 403 });
      }
      createdJobId = Number((row as any).id);
    } catch (err) {
      console.error('[booster-open] Failed to charge credits and create job:', err);
      return NextResponse.json({ error: 'Failed to open booster. Please try again later.' }, { status: 500 });
    }

    const job = { id: createdJobId! } as { id: number };
    console.log(`[booster-open] Created job with id: ${job.id}`);

    const baseUrl = new URL('/', request.url).origin;
    console.log(`[booster-open] 🚀 Adding job ${job.id} to RabbitMQ native queue system`);
    
    try {
      // Use RabbitMQ-native system that handles all optimization automatically
      const { submitRabbitMQJob, getRabbitMQNativeManager } = await import('../../../src/features/booster-queue/rabbitmq-native');
      
      // Check RabbitMQ health
      const manager = await getRabbitMQNativeManager();
      const health = await manager.getQueueHealth();
      
      if (!health.healthy) {
        console.warn(`[booster-open] RabbitMQ unhealthy, falling back to inline processing for job ${job.id}`);
        throw new Error('RabbitMQ is unhealthy');
      }
      
      // Determine priority (1-10, RabbitMQ handles ordering)
      let priority = 5; // Default priority
      // You could implement premium user logic here
      // if (await isPremiumUser(currentUser.id)) priority = 8;
      
      // Submit to RabbitMQ - it handles all distribution and optimization
      const useParallel = process.env.ENABLE_PARALLEL_SUBTASKS !== 'false';
      const success = await submitRabbitMQJob(job.id, currentUser.id, baseUrl, useParallel, priority);
      
      if (success) {
        console.log(`[booster-open] ✅ Job ${job.id} submitted to RabbitMQ (parallel: ${useParallel}, priority: ${priority})`);
        return NextResponse.json({ 
          jobId: job.id,
          priority,
          parallel: useParallel,
          system: 'rabbitmq-native'
        });
      } else {
        console.warn(`[booster-open] ⚠️  RabbitMQ submission failed for job ${job.id}, trying fallback`);
        throw new Error('RabbitMQ submission failed');
      }
    } catch (queueErr) {
      console.error('[booster-open] ❌ RabbitMQ submission failed, attempting inline processing:', queueErr);
      try {
        // Fallback to direct processing if RabbitMQ fails
        const { generateCardSafe } = await import('../../../src/features/booster-queue/processing-safe');
        console.log(`[booster-open] 🔧 Starting inline processing for job ${job.id}`);
        await generateCardSafe(job.id, currentUser.id, baseUrl);
        console.log(`[booster-open] ✅ Inline processing complete for job ${job.id}`);
        return NextResponse.json({ jobId: job.id, inline: true });
      } catch (inlineErr) {
        console.error('[booster-open] ❌ Inline processing also failed:', inlineErr);
        return NextResponse.json({ error: 'All processing methods failed' }, { status: 500 });
      }
    }
  } catch (e) {
    console.error('[booster-open] Error:', e);
    return NextResponse.json({ error: 'Failed to create booster job' }, { status: 500 });
  }
}
