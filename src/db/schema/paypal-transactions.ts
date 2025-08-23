import {
  decimal,
  index,
  integer,
  pgTable,
  serial,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from './users';
import { marketplaceListings } from './marketplace';

export const paypalTransactions = pgTable(
  'paypal_transactions',
  {
    id: serial('id').primaryKey(),
    userId: varchar('user_id', { length: 255 })
      .notNull()
      .references(() => users.userId),
    paypalOrderId: varchar('paypal_order_id', { length: 255 })
      .notNull()
      .unique(),
    paypalCaptureId: varchar('paypal_capture_id', { length: 255 }),
    listingId: integer('listing_id').references(() => marketplaceListings.id),
    amountUsd: decimal('amount_usd', { precision: 10, scale: 2 }).notNull(),
    status: varchar('status', { length: 32 }).notNull().default('pending'), // pending | completed | failed | cancelled
    paypalStatus: varchar('paypal_status', { length: 32 }), // PayPal's status
    reason: varchar('reason', { length: 64 }).notNull(), // marketplace_purchase | booster_purchase | print_order
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => ({
    idxUserId: index('paypal_transactions_user_id_idx').on(table.userId),
    idxPaypalOrderId: index('paypal_transactions_paypal_order_id_idx').on(
      table.paypalOrderId,
    ),
    idxStatus: index('paypal_transactions_status_idx').on(table.status),
  }),
);

export type PaypalTransaction = typeof paypalTransactions.$inferSelect;
