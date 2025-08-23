import { NextRequest, NextResponse } from 'next/server';
import { addAnimationJobToQueue } from '../../../src/features/animation-queue/manager';
import { db } from '../../../src/db';
import { animationJobs } from '../../../src/db/schema/animation-jobs';
import { auth } from '../../../auth';
import { eq } from 'drizzle-orm';
import { CreditService } from '../../../src/services/credit-service';

interface CardData {
  name: string;
  type: string;
  supertype: string;
  subtype?: string;
  dexEntry?: string;
}

export async function POST(request: NextRequest) {
  try {
    // Get user session
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { cardId, imageUrl, cardData } = await request.json();

    if (!cardId || !imageUrl || !cardData) {
      return NextResponse.json(
        { error: 'Missing required fields: cardId, imageUrl, and cardData are required' },
        { status: 400 }
      );
    }

    console.log(`[AnimateAPI] Creating animation job for card ${cardId} by user ${session.user.id}`);

    // Check if user has enough credits (25 credits required for animation)
    const hasEnoughCredits = await CreditService.hasEnoughCredits(session.user.id, 25);
    if (!hasEnoughCredits) {
      return NextResponse.json(
        { 
          error: 'Insufficient credits for animation generation.', 
          required: 25,
          message: '25 credits are required to animate your card. Purchase credits to continue.',
          suggestedAction: 'purchase_credits'
        },
        { status: 402 }
      );
    }

    // Deduct 25 credits for animation generation
    const creditResult = await CreditService.deductCredits({
      userId: session.user.id,
      amount: 25,
      reason: 'card_animation',
      metadata: { cardId: parseInt(cardId) }
    });

    if (!creditResult.success) {
      return NextResponse.json(
        { error: creditResult.error || 'Failed to deduct credits' },
        { status: 402 }
      );
    }

    console.log(`[AnimateAPI] Deducted 25 credits from user ${session.user.id}, new balance: ${creditResult.newBalance}`);

    // Create animation job record in database
    const [animationJobRecord] = await db.insert(animationJobs).values({
      userId: session.user.id,
      cardId: parseInt(cardId),
      imageUrl: imageUrl,
      status: 'pending',
    }).returning();

    console.log(`[AnimateAPI] Created animation job record ${animationJobRecord.id}`);

    // Create animation job for queue
    const animationJob = {
      id: animationJobRecord.id,
      userId: session.user.id,
      cardId: parseInt(cardId),
      imageUrl: imageUrl,
      cardData: cardData,
      priority: 5,
    };

    // Add job to queue
    const success = await addAnimationJobToQueue(animationJob);

    if (!success) {
      // Update job status to failed
      await db.update(animationJobs)
        .set({ 
          status: 'failed',
          error: 'Failed to add job to queue',
          updatedAt: new Date()
        })
        .where(eq(animationJobs.id, animationJobRecord.id));

      // Refund the credits since the job failed to queue
      if (creditResult.transactionId) {
        await CreditService.refundTransaction(
          session.user.id, 
          creditResult.transactionId, 
          'animation_job_queue_failed'
        );
        console.log(`[AnimateAPI] Refunded 25 credits to user ${session.user.id} due to queue failure`);
      }

      return NextResponse.json(
        { error: 'Failed to queue animation job' },
        { status: 500 }
      );
    }

    console.log(`[AnimateAPI] Animation job ${animationJobRecord.id} queued successfully`);

    return NextResponse.json({
      success: true,
      jobId: animationJobRecord.id,
      message: 'Animation job queued successfully',
      status: 'pending',
    });

  } catch (error) {
    console.error('[AnimateAPI] Animation job creation failed:', error);
    return NextResponse.json(
      { error: 'Failed to create animation job', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}