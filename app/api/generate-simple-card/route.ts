import { NextRequest, NextResponse } from 'next/server';
import { generateSimpleCardData } from '../../../src/features/generation/card-service';
import { auth } from '../../../auth';
import { CreditService } from '../../../src/services/credit-service';
import { GeneratedCardsService } from '../../../src/services/generated-cards-service';
import { AI_GENERATION_COST_CREDITS } from '../../../src/constants';

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth();
    const currentUser = session?.user;
    
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { pokemonName } = await request.json();

    if (!pokemonName?.trim()) {
      return NextResponse.json(
        { error: 'Pokemon name is required' },
        { status: 400 }
      );
    }

    // Check if user has enough credits
    const hasEnoughCredits = await CreditService.hasEnoughCredits(currentUser.id!, AI_GENERATION_COST_CREDITS);
    if (!hasEnoughCredits) {
      const balance = await CreditService.getBalance(currentUser.id!);
      return NextResponse.json(
        { 
          error: 'Insufficient credits for AI card generation.',
          required: AI_GENERATION_COST_CREDITS,
          available: balance?.balance || 0,
          message: `${AI_GENERATION_COST_CREDITS} credits are required to generate a complete card with AI. You currently have ${balance?.balance || 0} credits.`,
          suggestedAction: 'purchase_credits'
        },
        { status: 402 }
      );
    }

    // Deduct credits before generation
    const deductionResult = await CreditService.deductCredits({
      userId: currentUser.id!,
      amount: AI_GENERATION_COST_CREDITS,
      reason: 'ai_generation'
    });

    if (!deductionResult.success) {
      return NextResponse.json(
        { error: `Failed to process credits: ${deductionResult.error}` },
        { status: 500 }
      );
    }

    try {
      const generationStartTime = Date.now();
      const cardData = await generateSimpleCardData(pokemonName.trim());
      const generationEndTime = Date.now();
      const generationTimeMs = generationEndTime - generationStartTime;

      // Save the generated card data to the database
      const saveResult = await GeneratedCardsService.saveGeneratedCard({
        userId: currentUser.id!,
        pokemonName: pokemonName.trim(),
        generatedData: cardData,
        generationTimeMs,
        rawAiResponse: cardData // Store the full response for analysis
      });

      if (!saveResult.success) {
        console.warn('[generate-simple-card] Failed to save generated card:', saveResult.error);
        // Don't fail the request if saving fails, just log it
      }

      return NextResponse.json(cardData);
    } catch (generationError) {
      // If generation fails, refund the credits
      await CreditService.addCredits({
        userId: currentUser.id!,
        amount: AI_GENERATION_COST_CREDITS,
        reason: 'ai_generation_refund'
      });
      throw generationError;
    }
  } catch (error) {
    console.error('AI generation error:', error);

    let errorMessage = 'Failed to generate card. Please try again.';
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        errorMessage = 'Google AI service not properly configured.';
      } else if (error.message.includes('parse')) {
        errorMessage = 'AI returned invalid data. Please try again.';
      } else if (error.message.includes('No response')) {
        errorMessage = 'AI service temporarily unavailable. Please try again.';
      }
    }

    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}