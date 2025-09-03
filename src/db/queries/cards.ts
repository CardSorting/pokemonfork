import { and, desc, eq, like, sql } from 'drizzle-orm';
import { db } from '../index';
import { type Card, type NewCard, cards } from '../schema';
import { CardAbility, CardMove } from '@components/CardDisplayWrapper/types';
import { CardInterface } from '@features/cardEditor/types';

export const cardQueries = {
  // Create a new card
  create: async (cardData: NewCard): Promise<Card> => {
    const [newCard] = await db.insert(cards).values(cardData).returning();
    return newCard;
  },

  // Get all cards with optional filters
  getAll: async (filters?: {
    isPublic?: boolean;
    userId?: string;
    limit?: number;
    offset?: number;
    excludeCustom?: boolean;
  }): Promise<Card[]> => {
    const conditions: ReturnType<typeof eq>[] = [];
    if (filters?.isPublic !== undefined) {
      conditions.push(eq(cards.isPublic, filters.isPublic));
    }
    if (filters?.userId) {
      conditions.push(eq(cards.userId, filters.userId));
    }
    // Only filter by source if explicitly excluding custom cards
    // When excludeCustom is not specified, include both booster and custom cards
    if (filters?.excludeCustom === true) {
      conditions.push(eq(cards.source, 'booster'));
    }

    const baseQuery = db
      .select({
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
        updatedAt: cards.updatedAt,
        isPublic: cards.isPublic,
        userId: cards.userId,
        source: cards.source,
        pregenerated: cards.pregenerated,
        packSlug: cards.packSlug,
        raritySlot: cards.raritySlot,
      })
      .from(cards);

    const queryWithWhere =
      conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;

    const safeLimit = Math.max(
      1,
      Math.min(50, Math.floor(filters?.limit ?? 50)),
    );
    const safeOffset = Math.max(0, Math.floor(filters?.offset ?? 0));
    const result = await queryWithWhere
      .orderBy(desc(cards.createdAt))
      .limit(safeLimit)
      .offset(safeOffset);

    return result;
  },

  // Get summary list of cards (minimal columns for listing, but include cardEditorState for rendering)
  getAllSummary: async (filters?: {
    isPublic?: boolean;
    userId?: string;
    limit?: number;
    offset?: number;
    excludeCustom?: boolean;
    source?: string; // Add source filter to parameters
  }): Promise<
    {
      id: number;
      name: string;
      type: string;
      subtype: string | null;
      supertype: string;
      rarity: string | null;
      hitpoints: number | null;
      isPublic: boolean | null;
      createdAt: Date | null;
      primaryImage: string | null;
      primaryThumb: string | null;
      cardEditorState: CardInterface | null;
      imageData: {
        dataUrl?: string;
        width?: number;
        height?: number;
        generated?: string[];
        thumbs?: string[];
      } | null;
      illustrator: string | null;
      description: string | null;
      dexStats: string | null;

      ability: CardAbility | null;
      moves: CardMove[] | { move1?: CardMove; move2?: CardMove } | null;
      pregenerated: boolean | null;
      packSlug: string | null;
      raritySlot: string | null;
      source: string | null; // Add source field to interface
    }[]
  > => {
    const conditions: ReturnType<typeof eq>[] = [];
    if (filters?.isPublic !== undefined) {
      conditions.push(eq(cards.isPublic, filters.isPublic));
    }
    if (filters?.userId) {
      conditions.push(eq(cards.userId, filters.userId));
    }
    // Only filter by source if explicitly excluding custom cards
    // When excludeCustom is not specified, include both booster and custom cards
    if (filters?.excludeCustom === true) {
      conditions.push(eq(cards.source, 'booster'));
    }
    // Add source filter if specified
    if (filters?.source && filters.source !== 'all') {
      conditions.push(eq(cards.source, filters.source));
    }

    const baseQuery = db
      .select({
        id: cards.id,
        name: cards.name,
        type: cards.type,
        subtype: cards.subtype,
        supertype: cards.supertype,
        rarity: cards.rarity,
        hitpoints: cards.hitpoints,
        isPublic: cards.isPublic,
        createdAt: cards.createdAt,
        // For now, we no longer rely on stored image data - cards will be rendered dynamically
        primaryImage: sql<string>`null`,
        primaryThumb: sql<string>`null`,
        // Include fields needed for card rendering
        cardEditorState: sql<CardInterface | null>`${cards.cardEditorState}`,
        imageData: sql<{
          dataUrl?: string;
          width?: number;
          height?: number;
          generated?: string[];
          thumbs?: string[];
        } | null>`${cards.imageData}`,
        illustrator: sql<string | null>`${cards.illustrator}`,
        description: sql<string | null>`${cards.description}`,
        dexStats: sql<string | null>`${cards.dexStats}`,

        ability: sql<CardAbility | null>`${cards.ability}`,
        moves: sql<
          CardMove[] | { move1?: CardMove; move2?: CardMove } | null
        >`${cards.moves}`,
        // Include pregeneration fields
        pregenerated: cards.pregenerated,
        packSlug: cards.packSlug,
        raritySlot: cards.raritySlot,
        // Include source field for marketplace display
        source: cards.source,
      })
      .from(cards);

    const queryWithWhere =
      conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;

    const safeLimit = Math.max(
      1,
      Math.min(50, Math.floor(filters?.limit ?? 50)),
    );
    const safeOffset = Math.max(0, Math.floor(filters?.offset ?? 0));
    const result = await queryWithWhere
      .orderBy(desc(cards.createdAt))
      .limit(safeLimit)
      .offset(safeOffset);

    return result;
  },

  // Get a card by ID
  getById: async (id: number): Promise<Card | null> => {
    const result = await db
      .select()
      .from(cards)
      .where(eq(cards.id, id))
      .limit(1);
    return result[0] || null;
  },

  // Search cards by name (full records, but capped)
  searchByName: async (
    searchTerm: string,
    publicOnly = true,
    limit = 50,
    offset = 0,
  ): Promise<Card[]> => {
    const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
    const safeOffset = Math.max(0, Math.floor(offset));

    const conditions = [like(cards.name, `%${searchTerm}%`)];
    if (publicOnly) {
      conditions.push(eq(cards.isPublic, true));
    }

    return db
      .select()
      .from(cards)
      .where(and(...conditions))
      .orderBy(desc(cards.createdAt))
      .limit(safeLimit)
      .offset(safeOffset);
  },

  // Search cards by name (summary, minimal columns, capped)
  searchByNameSummary: async (
    searchTerm: string,
    publicOnly = true,
    limit = 50,
    offset = 0,
  ): Promise<
    Array<{
      id: number;
      name: string;
      type: string;
      subtype: string | null;
      supertype: string;
      rarity: string | null;
      hitpoints: number | null;
      isPublic: boolean | null;
      createdAt: Date | null;
      primaryImage: string | null;
      cardEditorState: CardInterface | null;
      imageData: {
        dataUrl?: string;
        width?: number;
        height?: number;
        generated?: string[];
        thumbs?: string[];
      } | null;
      illustrator: string | null;
      description: string | null;
      dexStats: string | null;

      ability: CardAbility | null;
      moves: CardMove[] | { move1?: CardMove; move2?: CardMove } | null;
    }>
  > => {
    const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
    const safeOffset = Math.max(0, Math.floor(offset));
    return db
      .select({
        id: cards.id,
        name: cards.name,
        type: cards.type,
        subtype: cards.subtype,
        supertype: cards.supertype,
        rarity: cards.rarity,
        hitpoints: cards.hitpoints,
        isPublic: cards.isPublic,
        createdAt: cards.createdAt,
        primaryImage: sql<string>`null`,
        // Include fields needed for card rendering
        cardEditorState: sql<CardInterface | null>`${cards.cardEditorState}`,
        imageData: sql<{
          dataUrl?: string;
          width?: number;
          height?: number;
          generated?: string[];
          thumbs?: string[];
        } | null>`${cards.imageData}`,
        illustrator: sql<string | null>`${cards.illustrator}`,
        description: sql<string | null>`${cards.description}`,
        dexStats: sql<string | null>`${cards.dexStats}`,

        ability: sql<CardAbility | null>`${cards.ability}`,
        moves: sql<
          CardMove[] | { move1?: CardMove; move2?: CardMove } | null
        >`${cards.moves}`,
      })
      .from(cards)
      .where(
        publicOnly
          ? and(like(cards.name, `%${searchTerm}%`), eq(cards.isPublic, true))
          : like(cards.name, `%${searchTerm}%`),
      )
      .orderBy(desc(cards.createdAt))
      .limit(safeLimit)
      .offset(safeOffset);
  },

  // Update a card
  update: async (
    id: number,
    updates: Partial<NewCard>,
  ): Promise<Card | null> => {
    const [updatedCard] = await db
      .update(cards)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(cards.id, id))
      .returning();
    return updatedCard || null;
  },

  // Delete a card
  delete: async (id: number): Promise<boolean> => {
    const result = await db.delete(cards).where(eq(cards.id, id));
    return (result.rowCount ?? 0) > 0;
  },

  // Get cards by user
  getByUserId: async (
    userId: string,
    includePrivate = false,
  ): Promise<Card[]> => {
    const conditions = [eq(cards.userId, userId)];

    if (!includePrivate) {
      conditions.push(eq(cards.isPublic, true));
    }

    return db
      .select()
      .from(cards)
      .where(and(...conditions))
      .orderBy(desc(cards.createdAt));
  },

  // Get public cards
  getPublicCards: async (limit = 50, offset = 0): Promise<Card[]> => {
    return db
      .select()
      .from(cards)
      .where(eq(cards.isPublic, true))
      .orderBy(desc(cards.createdAt))
      .limit(limit)
      .offset(offset);
  },
};
