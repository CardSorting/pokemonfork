import {
  boolean,
  decimal,
  index,
  integer,
  json,
  pgTable,
  serial,
  smallint,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { users } from './users';
import { cards } from './cards';
import { claimedSpecialCards } from './special-collection';
import { adminCreatedCards } from './admin-packs';

// Enhanced print order status with admin workflow
export const PrintOrderStatus = {
  PENDING: 'pending', // Initial state
  AWAITING_ADMIN_REVIEW: 'awaiting_admin_review', // Requires admin approval
  ADMIN_REVIEWED: 'admin_reviewed', // Admin has reviewed but not approved
  ADMIN_APPROVED: 'admin_approved', // Admin approved
  ADMIN_REJECTED: 'admin_rejected', // Admin rejected
  PROCESSING: 'processing', // Being prepared
  PRINTING: 'printing', // Sent to printer
  SHIPPED: 'shipped', // Shipped to customer
  DELIVERED: 'delivered', // Delivered to customer
  CANCELLED: 'cancelled', // Cancelled by user
  REFUNDED: 'refunded', // Refunded due to issue
  RETURNED: 'returned', // Returned by customer
} as const;

// Admin decision types
export const AdminDecisionType = {
  APPROVE: 'approve',
  REJECT: 'reject',
  REQUEST_CHANGES: 'request_changes',
  HOLD: 'hold',
} as const;

export const printOrders = pgTable(
  'print_orders',
  {
    id: serial('id').primaryKey(),
    userId: varchar('user_id', { length: 255 })
      .notNull()
      .references(() => users.userId, { onDelete: 'restrict' }), // Prevent deletion of users with orders

    // Card reference with proper cascade handling - can be either regular card or special collection card
    cardId: integer('card_id').references(() => cards.id, {
      onDelete: 'restrict',
    }), // Prevent deletion of cards being printed
    specialCardId: integer('special_card_id').references(
      () => claimedSpecialCards.id,
      { onDelete: 'restrict' }, // Prevent deletion of special cards being printed
    ),
    adminCreatedCardId: integer('admin_created_card_id').references(
      () => adminCreatedCards.id,
      { onDelete: 'restrict' }, // Link to admin-created cards
    ),
    cardType: varchar('card_type', { length: 20 }).notNull().default('regular'), // 'regular' | 'special' | 'admin_created'

    // Card name (denormalized for easier admin access)
    cardName: varchar('card_name', { length: 255 }).notNull(),
    cardImageUrl: varchar('card_image_url', { length: 500 }), // For admin verification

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
    discountAmount: decimal('discount_amount', {
      precision: 10,
      scale: 2,
    }).default('0.00'), // Admin-applied discounts
    totalPrice: decimal('total_price', { precision: 10, scale: 2 }).notNull(),
    isInternational: boolean('is_international').notNull().default(false),
    requiresAdminApproval: boolean('requires_admin_approval')
      .notNull()
      .default(false), // High-value or special orders

    // Enhanced Status Tracking with Admin Workflow
    status: varchar('status', { length: 32 })
      .notNull()
      .default(PrintOrderStatus.PENDING),
    previousStatus: varchar('previous_status', { length: 32 }), // Track status changes

    // Admin Workflow Tracking
    reviewedByAdminId: varchar('reviewed_by_admin_id', {
      length: 255,
    }).references(() => users.userId),
    reviewedAt: timestamp('reviewed_at'),
    reviewDecision: varchar('review_decision', { length: 20 }), // approve | reject | request_changes | hold
    reviewNotes: text('review_notes'), // Admin's review comments
    reviewPriority: varchar('review_priority', { length: 20 }).default(
      'normal',
    ), // low | normal | high | urgent

    // Shipping and Fulfillment
    trackingNumber: varchar('tracking_number', { length: 100 }),
    carrier: varchar('carrier', { length: 50 }), // 'usps', 'fedex', 'ups', etc.
    shippedAt: timestamp('shipped_at'),
    deliveredAt: timestamp('delivered_at'),
    estimatedDelivery: timestamp('estimated_delivery'),

    // Quality Control
    printQualityRating: smallint('print_quality_rating'), // 1-5 rating by admin
    customerFeedback: text('customer_feedback'),

    // Admin Notes (historical - keeping for compatibility)
    adminNotes: text('admin_notes'),

    // Audit and Compliance
    lastModifiedByAdminId: varchar('last_modified_by_admin_id', {
      length: 255,
    }).references(() => users.userId),
    version: integer('version').default(1),
    businessRuleViolations: json('business_rule_violations'), // Track any violations

    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => ({
    // Enhanced indexes for admin workflows
    idxUserId: index('print_orders_user_id_idx').on(table.userId),
    idxCardId: index('print_orders_card_id_idx').on(table.cardId),
    idxSpecialCardId: index('print_orders_special_card_id_idx').on(
      table.specialCardId,
    ),
    idxAdminCreatedCardId: index('print_orders_admin_created_card_id_idx').on(
      table.adminCreatedCardId,
    ),
    idxCardType: index('print_orders_card_type_idx').on(table.cardType),
    idxStatus: index('print_orders_status_idx').on(table.status),
    idxRequiresApproval: index('print_orders_requires_approval_idx').on(
      table.requiresAdminApproval,
      table.status,
    ),
    idxReviewedBy: index('print_orders_reviewed_by_idx').on(
      table.reviewedByAdminId,
    ),
    idxReviewPriority: index('print_orders_review_priority_idx').on(
      table.reviewPriority,
      table.createdAt,
    ),
    idxCreatedAt: index('print_orders_created_at_idx').on(table.createdAt),
    idxUpdatedAt: index('print_orders_updated_at_idx').on(table.updatedAt),

    // Composite indexes for admin dashboard queries
    idxAdminWorkflow: index('print_orders_admin_workflow_idx').on(
      table.status,
      table.requiresAdminApproval,
      table.reviewPriority,
      table.createdAt,
    ),
    idxPendingReview: index('print_orders_pending_review_idx')
      .on(table.status, table.createdAt)
      .where(
        sql`${table.status} IN ('pending', 'awaiting_admin_review', 'admin_reviewed')`,
      ),

    // Performance indexes for reporting
    idxTimeBased: index('print_orders_time_based_idx').on(
      table.status,
      table.createdAt,
      table.shippedAt,
      table.deliveredAt,
    ),
    idxCarrierTracking: index('print_orders_carrier_tracking_idx').on(
      table.carrier,
      table.trackingNumber,
      table.status,
    ),
  }),
);

export type PrintOrder = typeof printOrders.$inferSelect;
export type NewPrintOrder = typeof printOrders.$inferInsert;
