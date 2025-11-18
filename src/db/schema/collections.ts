import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from './users';
import { cards } from './cards';

export const collections = pgTable(
  'collections',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    type: varchar('type', { length: 30 }).notNull(), // 'user_created', 'nano_composite', 'special_pack', etc.
    userId: varchar('user_id', { length: 255 })
      .notNull()
      .references(() => users.userId),

    // Collection metadata
    isPrivate: boolean('is_private').default(true),
    coverImageUrl: text('cover_image_url'),
    tags: jsonb('tags'), // Array of strings for categorization

    // Statistics
    totalCards: integer('total_cards').default(0),
    totalViews: integer('total_views').default(0),

    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => ({
    // Indexes for performance
    idxUserId: index('collections_user_id_idx').on(table.userId),
    idxType: index('collections_type_idx').on(table.type),
    idxTypeUser: index('collections_type_user_idx').on(
      table.type,
      table.userId,
    ),
  }),
);

// Junction table for collection-card relationships (many-to-many)
// This allows cards to be in multiple collections
export const collectionCards = pgTable(
  'collection_cards',
  {
    id: serial('id').primaryKey(),
    collectionId: integer('collection_id')
      .notNull()
      .references(() => collections.id, { onDelete: 'cascade' }),
    cardId: integer('card_id')
      .notNull()
      .references(() => cards.id), // References cards.id
    userId: varchar('user_id', { length: 255 })
      .notNull()
      .references(() => users.userId), // Ensure owner matches

    // Position/order in collection
    position: integer('position').default(0),

    // When added to collection
    addedAt: timestamp('added_at').defaultNow().notNull(),
  },
  table => ({
    // Indexes for performance
    idxCollectionId: index('collection_cards_collection_id_idx').on(
      table.collectionId,
    ),
    idxCardId: index('collection_cards_card_id_idx').on(table.cardId),
    idxUserCollection: index('collection_cards_user_collection_idx').on(
      table.userId,
      table.collectionId,
    ),
  }),
);

export type Collection = typeof collections.$inferSelect;
export type NewCollection = typeof collections.$inferInsert;
export type CollectionCard = typeof collectionCards.$inferSelect;
export type NewCollectionCard = typeof collectionCards.$inferInsert;
