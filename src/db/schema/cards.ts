import {
  boolean,
  integer,
  json,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

export const cards = pgTable('cards', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  type: varchar('type', { length: 50 }).notNull(),
  subtype: varchar('subtype', { length: 50 }),
  supertype: varchar('supertype', { length: 50 }).notNull(),
  rarity: varchar('rarity', { length: 50 }),
  hitpoints: integer('hitpoints'),
  cardNumber: varchar('card_number', { length: 20 }),
  totalInSet: integer('total_in_set'),
  illustrator: varchar('illustrator', { length: 255 }),
  dexEntry: text('dex_entry'),
  dexStats: json('dex_stats'),
  moves: json('moves'),
  ability: json('ability'),
  weakness: json('weakness'),
  resistance: json('resistance'),
  retreatCost: integer('retreat_cost'),
  imageData: json('image_data'),
  cardEditorState: json('card_editor_state'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  isPublic: boolean('is_public').default(false),
  userId: varchar('user_id', { length: 255 }),
});

export type Card = typeof cards.$inferSelect;
export type NewCard = typeof cards.$inferInsert;
