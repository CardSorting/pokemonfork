import { relations } from 'drizzle-orm';
import { cards } from './cards';
import { collectionCards, collections } from './collections';
import { users } from './users';

// Define relationships for cards table
export const cardsRelations = relations(cards, ({ many }) => ({
  collectionCards: many(collectionCards),
}));

// Define relationships for collections table
export const collectionsRelations = relations(collections, ({ many }) => ({
  collectionCards: many(collectionCards),
}));

// Define relationships for collection_cards junction table
export const collectionCardsRelations = relations(
  collectionCards,
  ({ one }) => ({
    card: one(cards, {
      fields: [collectionCards.cardId],
      references: [cards.id],
    }),
    collection: one(collections, {
      fields: [collectionCards.collectionId],
      references: [collections.id],
    }),
    user: one(users, {
      fields: [collectionCards.userId],
      references: [users.userId],
    }),
  }),
);
