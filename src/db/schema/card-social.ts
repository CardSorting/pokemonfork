import {
  index,
  integer,
  pgTable,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';

// Per-card likes
export const cardLikes = pgTable(
  'card_likes',
  {
    id: serial('id').primaryKey(),
    cardId: integer('card_id').notNull(),
    userId: varchar('user_id', { length: 255 }).notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  table => ({
    uniqCardUser: uniqueIndex('card_likes_card_user_uidx').on(
      table.cardId,
      table.userId,
    ),
    idxCard: index('card_likes_card_idx').on(table.cardId),
    idxUser: index('card_likes_user_idx').on(table.userId),
  }),
);

export type CardLike = typeof cardLikes.$inferSelect;
export type NewCardLike = typeof cardLikes.$inferInsert;

// Per-card comments
export const cardComments = pgTable(
  'card_comments',
  {
    id: serial('id').primaryKey(),
    cardId: integer('card_id').notNull(),
    userId: varchar('user_id', { length: 255 }).notNull(),
    content: text('content').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  table => ({
    idxCard: index('card_comments_card_idx').on(table.cardId),
    idxUser: index('card_comments_user_idx').on(table.userId),
    idxCreated: index('card_comments_created_at_idx').on(table.createdAt),
  }),
);

export type CardComment = typeof cardComments.$inferSelect;
export type NewCardComment = typeof cardComments.$inferInsert;

// Per-card star ratings (1-5 stars)
export const cardRatings = pgTable(
  'card_ratings',
  {
    id: serial('id').primaryKey(),
    cardId: integer('card_id').notNull(),
    userId: varchar('user_id', { length: 255 }).notNull(),
    rating: smallint('rating').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  table => ({
    uniqCardUser: uniqueIndex('card_ratings_card_user_uidx').on(
      table.cardId,
      table.userId,
    ),
    idxCard: index('card_ratings_card_idx').on(table.cardId),
    idxUser: index('card_ratings_user_idx').on(table.userId),
  }),
);

export type CardRating = typeof cardRatings.$inferSelect;
export type NewCardRating = typeof cardRatings.$inferInsert;
