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

export const sellerBalances = pgTable(
  'seller_balances',
  {
    id: serial('id').primaryKey(),
    userId: varchar('user_id', { length: 255 })
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' })
      .unique(),
    availableBalance: decimal('available_balance', { precision: 10, scale: 2 })
      .notNull()
      .default('0.00'),
    pendingBalance: decimal('pending_balance', { precision: 10, scale: 2 })
      .notNull()
      .default('0.00'),
    totalEarnings: decimal('total_earnings', { precision: 10, scale: 2 })
      .notNull()
      .default('0.00'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => ({
    idxUserId: index('seller_balances_user_id_idx').on(table.userId),
    idxAvailableBalance: index('seller_balances_available_balance_idx').on(
      table.availableBalance,
    ),
  }),
);

export const sellerTransactions = pgTable(
  'seller_transactions',
  {
    id: serial('id').primaryKey(),
    userId: varchar('user_id', { length: 255 })
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    type: varchar('type', { length: 32 }).notNull(), // sale | withdrawal | fee
    amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
    description: varchar('description', { length: 255 }).notNull(),
    listingId: integer('listing_id').references(() => marketplaceListings.id, {
      onDelete: 'set null',
    }),
    withdrawalId: integer('withdrawal_id').references(
      () => withdrawalRequests.id,
      { onDelete: 'set null' },
    ),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => ({
    idxUserId: index('seller_transactions_user_id_idx').on(table.userId),
    idxType: index('seller_transactions_type_idx').on(table.type),
    idxListingId: index('seller_transactions_listing_id_idx').on(
      table.listingId,
    ),
    idxWithdrawalId: index('seller_transactions_withdrawal_id_idx').on(
      table.withdrawalId,
    ),
    idxCreatedAt: index('seller_transactions_created_at_idx').on(
      table.createdAt,
    ),
  }),
);

export const withdrawalRequests = pgTable(
  'withdrawal_requests',
  {
    id: serial('id').primaryKey(),
    userId: varchar('user_id', { length: 255 })
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
    paypalEmail: varchar('paypal_email', { length: 255 }).notNull(),
    status: varchar('status', { length: 32 }).notNull().default('pending'), // pending | processing | completed | failed | cancelled
    paypalPayoutId: varchar('paypal_payout_id', { length: 255 }),
    notes: varchar('notes', { length: 500 }),
    requestedAt: timestamp('requested_at').defaultNow().notNull(),
    processedAt: timestamp('processed_at'),
    completedAt: timestamp('completed_at'),
  },
  table => ({
    idxUserId: index('withdrawal_requests_user_id_idx').on(table.userId),
    idxStatus: index('withdrawal_requests_status_idx').on(table.status),
    idxRequestedAt: index('withdrawal_requests_requested_at_idx').on(
      table.requestedAt,
    ),
  }),
);

export type SellerBalance = typeof sellerBalances.$inferSelect;
export type SellerTransaction = typeof sellerTransactions.$inferSelect;
export type WithdrawalRequest = typeof withdrawalRequests.$inferSelect;
