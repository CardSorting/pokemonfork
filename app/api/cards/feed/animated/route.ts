import { NextRequest, NextResponse } from 'next/server';
import { eq, and, isNotNull, desc } from 'drizzle-orm';
import { db } from '../../../../../src/db';
import { cards } from '../../../../../src/db/schema/cards';
import { authUsers } from '../../../../../src/db/schema/auth';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 50); // Max 50 cards
    
    // Fetch recently animated public cards with user info
    const result = await db
      .select({
        // Card fields
        id: cards.id,
        name: cards.name,
        description: cards.description,
        type: cards.type,
        subtype: cards.subtype,
        supertype: cards.supertype,
        rarity: cards.rarity,
        hitpoints: cards.hitpoints,
        cardNumber: cards.cardNumber,
        totalInSet: cards.totalInSet,
        illustrator: cards.illustrator,
        dexEntry: cards.dexEntry,
        dexStats: cards.dexStats,
        moves: cards.moves,
        ability: cards.ability,
        weakness: cards.weakness,
        resistance: cards.resistance,
        retreatCost: cards.retreatCost,
        imageData: cards.imageData,
        cardEditorState: cards.cardEditorState, // This is crucial for CardDisplayWrapper
        animationUrl: cards.animationUrl,
        animationKey: cards.animationKey,
        animationPrompt: cards.animationPrompt,
        animatedAt: cards.animatedAt,
        createdAt: cards.createdAt,
        isPublic: cards.isPublic,
        userId: cards.userId,
        // User fields (handle potential nulls)
        username: authUsers.name,
        userAvatar: authUsers.image,
      })
      .from(cards)
      .leftJoin(authUsers, eq(cards.userId, authUsers.id))
      .where(
        and(
          eq(cards.isPublic, true),
          isNotNull(cards.animatedAt) // Only cards that have been animated
        )
      )
      .orderBy(desc(cards.animatedAt)) // Most recently animated first
      .limit(limit);

    // Transform the data to match expected format
    const transformedCards = result.map(card => ({
      ...card,
      user: {
        name: card.username || 'Anonymous',
        image: card.userAvatar || null
      }
    }));

    return NextResponse.json({
      data: transformedCards,
      total: transformedCards.length
    });

  } catch (error) {
    console.error('Error fetching animated cards feed:', error);
    return NextResponse.json(
      { error: 'Failed to fetch animated cards' },
      { status: 500 }
    );
  }
}