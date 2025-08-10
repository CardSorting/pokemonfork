import { and, desc, eq, like, sql } from 'drizzle-orm';
import { db } from '../index';
import { type Card, type NewCard, cards } from '../schema';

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
  }): Promise<Card[]> => {
    const conditions: any[] = [];
    if (filters?.isPublic !== undefined) {
      conditions.push(eq(cards.isPublic, filters.isPublic));
    }
    if (filters?.userId) {
      conditions.push(eq(cards.userId, filters.userId));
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
        dexEntry: cards.dexEntry,
        dexStats: cards.dexStats,
        moves: cards.moves,
        ability: cards.ability,
        weakness: cards.weakness,
        resistance: cards.resistance,
        retreatCost: cards.retreatCost,
        imageData: cards.imageData,
        cardEditorState: cards.cardEditorState,
        createdAt: cards.createdAt,
        updatedAt: cards.updatedAt,
        isPublic: cards.isPublic,
        userId: cards.userId,
      })
      .from(cards);

    const queryWithWhere =
      conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;

    const safeLimit = Math.max(1, Math.min(50, Math.floor(filters?.limit ?? 50)));
    const safeOffset = Math.max(0, Math.floor(filters?.offset ?? 0));
    return queryWithWhere
      .orderBy(desc(cards.createdAt))
      .limit(safeLimit)
      .offset(safeOffset);
  },

  // Get summary list of cards (minimal columns for listing)
  getAllSummary: async (filters?: {
    isPublic?: boolean;
    userId?: string;
    limit?: number;
    offset?: number;
  }): Promise<Array<{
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
  }>> => {
    const conditions: any[] = [];
    if (filters?.isPublic !== undefined) {
      conditions.push(eq(cards.isPublic, filters.isPublic));
    }
    if (filters?.userId) {
      conditions.push(eq(cards.userId, filters.userId));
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
        // Extract first generated image URL as a lightweight primary image
        primaryImage: sql<string>`${cards.imageData}->'generated'->>0`,
        primaryThumb: sql<string>`${cards.imageData}->'thumbs'->>0`,
      })
      .from(cards);

    const queryWithWhere =
      conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;

    const safeLimit = Math.max(1, Math.min(50, Math.floor(filters?.limit ?? 50)));
    const safeOffset = Math.max(0, Math.floor(filters?.offset ?? 0));
    return queryWithWhere
      .orderBy(desc(cards.createdAt))
      .limit(safeLimit)
      .offset(safeOffset);
  },

  // Get a card by ID
  getById: async (id: number): Promise<Card | null> => {
    const result = await db.select().from(cards).where(eq(cards.id, id)).limit(1);
    return result[0] || null;
  },

  // Search cards by name (full records, but capped)
  searchByName: async (
    searchTerm: string,
    isPublic = true,
    limit = 50,
    offset = 0,
  ): Promise<Card[]> => {
    const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
    const safeOffset = Math.max(0, Math.floor(offset));
    return db
      .select()
      .from(cards)
      .where(
        and(like(cards.name, `%${searchTerm}%`), eq(cards.isPublic, isPublic)),
      )
      .orderBy(desc(cards.createdAt))
      .limit(safeLimit)
      .offset(safeOffset);
  },

  // Search cards by name (summary, minimal columns, capped)
  searchByNameSummary: async (
    searchTerm: string,
    isPublic = true,
    limit = 50,
    offset = 0,
  ): Promise<Array<{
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
  }>> => {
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
        primaryImage: sql<string>`${cards.imageData}->'generated'->>0`,
      })
      .from(cards)
      .where(
        and(like(cards.name, `%${searchTerm}%`), eq(cards.isPublic, isPublic)),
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
    return result.rowCount > 0;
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
