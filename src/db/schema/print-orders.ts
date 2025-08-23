import {
  boolean,
  decimal,
  index,
  integer,
  json,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from './users';
import { cards } from './cards';
import { paypalTransactions } from './paypal-transactions';

export const printOrders = pgTable(
  'print_orders',
  {
    id: serial('id').primaryKey(),
    userId: varchar('user_id', { length: 255 })
      .notNull()
      .references(() => users.userId),
    cardId: integer('card_id')
      .notNull()
      .references(() => cards.id),
    paypalTransactionId: integer('paypal_transaction_id').references(
      () => paypalTransactions.id,
    ),

    // Customer Details
    customerName: varchar('customer_name', { length: 255 }).notNull(),
    shippingAddress: json('shipping_address').notNull(), // {address, city, state, zip, country}
    customerEmail: varchar('customer_email', { length: 255 }).notNull(),
    customerPhone: varchar('customer_phone', { length: 50 }),

    // Order Details
    printPrice: decimal('print_price', { precision: 10, scale: 2 }).notNull(), // 4.99
    shippingPrice: decimal('shipping_price', {
      precision: 10,
      scale: 2,
    }).notNull(), // 0.00 or 10.00
    totalPrice: decimal('total_price', { precision: 10, scale: 2 }).notNull(),
    isInternational: boolean('is_international').notNull().default(false),

    // Status Tracking
    status: varchar('status', { length: 32 }).notNull().default('pending'), // pending | processing | shipped | delivered | cancelled
    trackingNumber: varchar('tracking_number', { length: 100 }),
    adminNotes: text('admin_notes'),

    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => ({
    idxUserId: index('print_orders_user_id_idx').on(table.userId),
    idxCardId: index('print_orders_card_id_idx').on(table.cardId),
    idxStatus: index('print_orders_status_idx').on(table.status),
    idxCreatedAt: index('print_orders_created_at_idx').on(table.createdAt),
  }),
);

export type PrintOrder = typeof printOrders.$inferSelect;
export type NewPrintOrder = typeof printOrders.$inferInsert;
