import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../auth';
import { poolService } from '../../../src/features/pregeneration/pool-service';
import { userService } from '../../../src/services/user-service';
import { CreditService } from '../../../src/services/credit-service';
import { BOOSTER_COST_CREDITS } from '../../../src/constants';

type BoosterCardSlot = 'common' | 'uncommon' | 'rare';

/**
 * Get a random rarity based on the standard distribution
 * 60% common, 30% uncommon, 10% rare
 */
function getRandomRarity(): BoosterCardSlot {
  const random = Math.random();
  if (random < 0.6) return 'common';
  if (random < 0.9) return 'uncommon';
  return 'rare';
}

export async function POST(request: NextRequest) {
  console.log('[booster-pack-open] Received pack opening request.');
  
  try {
    const session = await auth();
    const currentUser = session?.user;
    if (!currentUser) {
      console.log('[booster-pack-open] Unauthorized.');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { packSlug } = await request.json();
    if (!packSlug) {
      return NextResponse.json({ error: 'Pack slug is required' }, { status: 400 });
    }

    console.log(`[booster-pack-open] User ${currentUser.id} opening pack: ${packSlug}`);

    // Ensure user exists
    try {
      const email = (currentUser as any)?.email;
      const username = (currentUser as any)?.username ?? (currentUser as any)?.name;
      
      const result = await userService.ensureUserExists({
        userId: currentUser.id!,
        email,
        username,
      });

      if (result.isNewUser && result.creditsAwarded) {
        console.log(`[booster-pack-open] 🎉 New user ${currentUser.id} opening their first pack with ${result.creditsAwarded} welcome credits!`);
      }
    } catch (e) {
      console.error('[booster-pack-open] Failed to ensure user exists:', e);
      return NextResponse.json({ error: 'Failed to prepare user account' }, { status: 500 });
    }

    // Check if user has enough credits
    const hasCredits = await CreditService.hasEnoughCredits(currentUser.id!, BOOSTER_COST_CREDITS);
    if (!hasCredits) {
      const balance = await CreditService.getBalance(currentUser.id!);
      return NextResponse.json({ 
        error: 'Insufficient credits',
        required: BOOSTER_COST_CREDITS,
        balance: balance?.balance || 0
      }, { status: 400 });
    }

    // Check pack stock
    const stockData = await poolService.getPackStock(packSlug);
    const availableStock = stockData[packSlug] || 0;
    
    if (availableStock <= 0) {
      return NextResponse.json({ 
        error: 'Pack is out of stock',
        stockAvailable: availableStock
      }, { status: 400 });
    }

    // Draw 1 card with random rarity distribution
    const packDistribution: BoosterCardSlot[] = [getRandomRarity()];
    
    console.log(`[booster-pack-open] Drawing ${packDistribution.length} cards from ${packSlug} pool with rarity: ${packDistribution[0]}`);
    
    const drawResult = await poolService.drawCards(packSlug, packDistribution, currentUser.id!);
    
    if (!drawResult.success || drawResult.cardIds.length !== 1) {
      console.error(`[booster-pack-open] Failed to draw card. Got ${drawResult.cardIds.length} cards, failed: ${drawResult.failedSlots.join(', ')}`);
      return NextResponse.json({ 
        error: 'Failed to draw card - insufficient cards in pool',
        cardsDrawn: drawResult.cardIds.length,
        failedSlots: drawResult.failedSlots
      }, { status: 500 });
    }

    // Deduct credits for the pack opening
    try {
      const deductionResult = await CreditService.deductCredits({
        userId: currentUser.id!,
        amount: BOOSTER_COST_CREDITS,
        reason: `Opened ${packSlug} booster pack (1 card)`,
        metadata: { packSlug, cardCount: 1 }
      });
      
      if (!deductionResult.success) {
        console.error('[booster-pack-open] Failed to deduct credits:', deductionResult.error);
        return NextResponse.json({ error: 'Failed to process payment' }, { status: 500 });
      }
      
      console.log(`[booster-pack-open] Deducted ${BOOSTER_COST_CREDITS} credits from user ${currentUser.id}`);
    } catch (e) {
      console.error('[booster-pack-open] Failed to deduct credits:', e);
      return NextResponse.json({ error: 'Failed to process payment' }, { status: 500 });
    }

    console.log(`[booster-pack-open] Successfully opened pack for user ${currentUser.id}. Cards: ${drawResult.cardIds.join(', ')}`);

    return NextResponse.json({
      success: true,
      packSlug,
      cardIds: drawResult.cardIds,
      totalCards: drawResult.cardIds.length,
      creditsDeducted: BOOSTER_COST_CREDITS,
      remainingStock: availableStock - 1
    });

  } catch (error) {
    console.error('[booster-pack-open] Error:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}