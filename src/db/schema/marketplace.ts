import {
  index,
  integer,
  pgTable,
  serial,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from './users';

export const marketplaceListings = pgTable(
  'marketplace_listings',
  {
    id: serial('id').primaryKey(),
    cardId: integer('card_id').notNull(),
    cardCategory: varchar('card_category', { length: 20 })
      .notNull()
      .default('pokemon'), // pokemon | yugioh | special
    sellerUserId: varchar('seller_user_id', { length: 255 })
      .notNull()
      .references(() => users.userId),
    priceCredits: integer('price_credits').notNull(),
    status: varchar('status', { length: 32 }).notNull().default('active'), // active | sold | canceled
    buyerUserId: varchar('buyer_user_id', { length: 255 }).references(
      () => users.userId,
    ),
    soldAt: timestamp('sold_at'),
    // Moderation fields for ATC cards
    moderationStatus: varchar('moderation_status', { length: 20 }).default(
      'approved',
    ), // approved | pending | rejected
    moderationReason: varchar('moderation_reason', { length: 500 }),
    moderatedBy: varchar('moderated_by', { length: 255 }).references(
      () => users.userId,
    ),
    moderatedAt: timestamp('moderated_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => ({
    idxStatusCreatedAt: index('marketplace_listings_status_created_at_idx').on(
      table.status,
      table.createdAt,
    ),
    idxCardId: index('marketplace_listings_card_id_idx').on(table.cardId),
    idxSellerUserId: index('marketplace_listings_seller_user_id_idx').on(
      table.sellerUserId,
    ),
    idxCardCategory: index('marketplace_listings_card_category_idx').on(
      table.cardCategory,
    ),
    idxCategoryStatus: index('marketplace_listings_category_status_idx').on(
      table.cardCategory,
      table.status,
    ),
    // Compound index for 1 of 1 marketplace constraint checks
    idxSellerStatusForDuplicateCheck: index(
      'marketplace_listings_seller_status_idx',
    ).on(table.sellerUserId, table.status),
    // Index for moderation status filtering
    idxModerationStatus: index('marketplace_listings_moderation_status_idx').on(
      table.moderationStatus,
    ),
  }),
);

export type MarketplaceListing = typeof marketplaceListings.$inferSelect;
