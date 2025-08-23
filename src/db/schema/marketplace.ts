import {
  decimal,
  index,
  integer,
  pgTable,
  serial,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { cards } from './cards';
import { users } from './users';

export const marketplaceListings = pgTable(
  'marketplace_listings',
  {
    id: serial('id').primaryKey(),
    cardId: integer('card_id')
      .notNull()
      .references(() => cards.id),
    sellerUserId: varchar('seller_user_id', { length: 255 })
      .notNull()
      .references(() => users.userId),
    priceCredits: integer('price_credits').notNull(),
    priceUsd: decimal('price_usd', { precision: 10, scale: 2 }).notNull(),
    status: varchar('status', { length: 32 }).notNull().default('active'), // active | sold | canceled
    buyerUserId: varchar('buyer_user_id', { length: 255 }).references(
      () => users.userId,
    ),
    soldAt: timestamp('sold_at'),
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
    // Compound index for 1 of 1 marketplace constraint checks
    idxSellerStatusForDuplicateCheck: index(
      'marketplace_listings_seller_status_idx',
    ).on(table.sellerUserId, table.status),
  }),
);

export type MarketplaceListing = typeof marketplaceListings.$inferSelect;
