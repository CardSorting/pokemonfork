import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../auth';
import { YugiohCardService } from '../../../src/services/yugioh-card-service';
import { YugiohCardData } from '../../../src/features/yugiohEditor/types';
import { backblazeStorage, validateBackblazeConfig, generateYugiohCardFileName } from '../../../src/utils/backblaze';

// POST - Save a new Yu-Gi-Oh card
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { cardData, imageDataUrl } = body;

    if (!cardData) {
      return NextResponse.json(
        { error: 'Card data is required' }, 
        { status: 400 }
      );
    }

    // Validate card data structure
    if (!cardData.cardTitle?.trim()) {
      return NextResponse.json(
        { error: 'Card name is required' }, 
        { status: 400 }
      );
    }

    if (!cardData.cardType || !['Monster', 'Spell', 'Trap'].includes(cardData.cardType)) {
      return NextResponse.json(
        { error: 'Valid card type is required (Monster, Spell, or Trap)' }, 
        { status: 400 }
      );
    }

    const savedCard = await YugiohCardService.saveCard(
      session.user.id,
      cardData as YugiohCardData,
      imageDataUrl
    );

    return NextResponse.json({
      success: true,
      card: savedCard,
    });

  } catch (error) {
    console.error('Error saving Yu-Gi-Oh card:', error);
    return NextResponse.json(
      { error: 'Failed to save card' }, 
      { status: 500 }
    );
  }
}

// GET - Get user's Yu-Gi-Oh cards
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;

    // For now, just get all user cards (pagination can be added to service later)
    const cards = await YugiohCardService.getUserCards(session.user.id);
    
    // Simple client-side pagination
    const paginatedCards = cards.slice(offset, offset + limit);
    
    return NextResponse.json({
      cards: paginatedCards,
      pagination: {
        page,
        limit,
        total: cards.length,
        totalPages: Math.ceil(cards.length / limit),
      },
    });

  } catch (error) {
    console.error('Error getting Yu-Gi-Oh cards:', error);
    return NextResponse.json(
      { error: 'Failed to get cards' }, 
      { status: 500 }
    );
  }
}