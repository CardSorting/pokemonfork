// Enhanced admin packs schema with better relationships
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from './users';

export const adminPackTemplates = pgTable('admin_pack_templates', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  cardCount: integer('card_count').notNull().default(5),
  rarityDistribution: jsonb('rarity_distribution').notNull(), // { common: 3, uncommon: 1, rare: 1 }
  packType: varchar('pack_type', { length: 50 }).notNull().default('manual'), // 'manual', 'themed', 'custom'
  themeConfig: jsonb('theme_config'), // Optional theme-specific settings
  isActive: boolean('is_active').notNull().default(true),
  createdById: varchar('created_by_id', { length: 255 })
    .notNull()
    .references(() => users.userId),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const adminPackCreations = pgTable('admin_pack_creations', {
  id: serial('id').primaryKey(),
  templateId: integer('template_id')
    .notNull()
    .references(() => adminPackTemplates.id),
  recipientUserId: varchar('recipient_user_id', { length: 255 })
    .notNull()
    .references(() => users.userId),
  createdById: varchar('created_by_id', { length: 255 })
    .notNull()
    .references(() => users.userId),
  status: varchar('status', { length: 20 }).notNull().default('pending'), // 'pending', 'processing', 'completed', 'failed'
  cardsGenerated: integer('cards_generated').notNull().default(0),
  totalCards: integer('total_cards').notNull(),
  creditCost: integer('credit_cost').notNull().default(38), // Cost to open the pack
  packData: jsonb('pack_data'), // Configuration used for this specific pack creation
  result: jsonb('result'), // Generated cards and metadata
  error: text('error'),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const adminPackCategories = pgTable('admin_pack_categories', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  color: varchar('color', { length: 7 }).default('#1976d2'), // Hex color for UI
  isActive: boolean('is_active').notNull().default(true),
  createdById: varchar('created_by_id', { length: 255 })
    .notNull()
    .references(() => users.userId),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const adminCreatedCards = pgTable('admin_created_cards', {
  id: serial('id').primaryKey(),
  packCreationId: integer('pack_creation_id')
    .notNull()
    .references(() => adminPackCreations.id),
  cardName: varchar('card_name', { length: 255 }).notNull(),
  imageUrl: text('image_url').notNull(),
  rarity: varchar('rarity', { length: 50 }).notNull(),
  categoryId: integer('category_id').references(() => adminPackCategories.id),
  slotNumber: integer('slot_number').notNull(), // Which slot in the pack (1-5, etc.)
  ownerId: varchar('owner_id', { length: 255 })
    .notNull()
    .references(() => users.userId),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
