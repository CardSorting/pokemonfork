import { and, desc, eq, like } from 'drizzle-orm';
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
    const conditions = [];

    if (filters?.isPublic !== undefined) {
      conditions.push(eq(cards.isPublic, filters.isPublic));
    }

    if (filters?.userId) {
      conditions.push(eq(cards.userId, filters.userId));
    }

    const queryParts: any = {
      orderBy: desc(cards.createdAt),
    };

    if (filters?.limit) {
      queryParts.limit = filters.limit;
    }

    if (filters?.offset) {
      queryParts.offset = filters.offset;
    }

    if (conditions.length === 0) {
      return db.select().from(cards).orderBy(desc(cards.createdAt));
    }
    if (conditions.length === 1) {
      return db
        .select()
        .from(cards)
        .where(conditions[0])
        .orderBy(desc(cards.createdAt));
    }
    return db
      .select()
      .from(cards)
      .where(and(...conditions))
      .orderBy(desc(cards.createdAt));
  },

  // Get a card by ID
  getById: async (id: number): Promise<Card | null> => {
    const result = await db.select().from(cards).where(eq(cards.id, id));
    return result[0] || null;
  },

  // Search cards by name
  searchByName: async (
    searchTerm: string,
    isPublic = true,
  ): Promise<Card[]> => {
    return db
      .select()
      .from(cards)
      .where(
        and(like(cards.name, `%${searchTerm}%`), eq(cards.isPublic, isPublic)),
      )
      .orderBy(desc(cards.createdAt));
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
