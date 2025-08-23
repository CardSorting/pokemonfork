import { NextRequest, NextResponse } from 'next/server';
import { eq, and, isNotNull, desc, sql, count, inArray } from 'drizzle-orm';
import { db } from '../../../../../src/db';
import { cards } from '../../../../../src/db/schema/cards';
import { authUsers } from '../../../../../src/db/schema/auth';
import { cardLikes } from '../../../../../src/db/schema/card-social';
import { follows } from '../../../../../src/db/schema/follows';
import { auth } from '../../../../../auth';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 50);
    const cursor = searchParams.get('cursor'); // For pagination
    
    // Get current user for personalization
    const session = await auth();
    const currentUserId = session?.user?.id;

    // Build base query for animated public cards with engagement data
    const baseQuery = db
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
        cardEditorState: cards.cardEditorState,
        animationUrl: cards.animationUrl,
        animationKey: cards.animationKey,
        animationPrompt: cards.animationPrompt,
        animatedAt: cards.animatedAt,
        createdAt: cards.createdAt,
        isPublic: cards.isPublic,
        userId: cards.userId,
        username: authUsers.name,
        userAvatar: authUsers.image,
        // Engagement metrics for algorithmic sorting
        likesCount: sql<number>`COALESCE(likes_data.likes_count, 0)`,
        isLiked: currentUserId ? sql<boolean>`CASE WHEN user_likes.card_id IS NOT NULL THEN true ELSE false END` : sql<boolean>`false`,
        isFollowedUser: currentUserId ? sql<boolean>`CASE WHEN user_follows.following_user_id IS NOT NULL THEN true ELSE false END` : sql<boolean>`false`,
        // Social score for ranking (likes + recency + following boost)
        socialScore: sql<number>`
          COALESCE(likes_data.likes_count, 0) * 10 + 
          EXTRACT(EPOCH FROM (NOW() - ${cards.animatedAt})) / -3600 +
          CASE WHEN ${currentUserId ? sql`user_follows.following_user_id IS NOT NULL` : sql`false`} THEN 50 ELSE 0 END
        `
      })
      .from(cards)
      .leftJoin(authUsers, eq(cards.userId, authUsers.id))
      // Left join for likes count
      .leftJoin(
        sql`(
          SELECT 
            card_id, 
            COUNT(*) as likes_count 
          FROM card_likes 
          GROUP BY card_id
        ) as likes_data`,
        sql`likes_data.card_id = ${cards.id}`
      );

    // Add user-specific joins only if user is logged in
    let query = baseQuery;
    if (currentUserId) {
      query = query
        .leftJoin(
          sql`card_likes as user_likes`,
          sql`user_likes.card_id = ${cards.id} AND user_likes.user_id = ${currentUserId}`
        )
        .leftJoin(
          sql`follows as user_follows`,
          sql`user_follows.follower_user_id = ${currentUserId} AND user_follows.following_user_id = ${cards.userId}`
        );
    }

    // Apply filters and ordering
    const finalQuery = query
      .where(
        and(
          eq(cards.isPublic, true),
          isNotNull(cards.animatedAt),
          cursor ? sql`${cards.animatedAt} < ${cursor}` : undefined
        )
      )
      .orderBy(desc(sql`social_score`), desc(cards.animatedAt))
      .limit(limit);

    const result = await finalQuery;

    // Transform the data to match expected format
    const transformedCards = result.map(card => ({
      ...card,
      user: {
        name: card.username || 'Anonymous',
        image: card.userAvatar || null
      },
      // Clean up the additional fields
      socialScore: undefined, // Remove from response
    }));

    // Get cursor for next page (last item's animatedAt)
    const nextCursor = transformedCards.length > 0 
      ? transformedCards[transformedCards.length - 1].animatedAt 
      : null;

    return NextResponse.json({
      data: transformedCards,
      total: transformedCards.length,
      nextCursor,
      hasMore: transformedCards.length === limit
    });

  } catch (error) {
    console.error('Error fetching animated cards feed:', error);
    return NextResponse.json(
      { error: 'Failed to fetch animated cards' },
      { status: 500 }
    );
  }
}