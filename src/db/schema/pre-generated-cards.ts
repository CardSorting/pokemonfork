import {
  index,
  json,
  pgTable,
  serial,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

export const preGeneratedCards = pgTable(
  'pre_generated_cards',
  {
    id: serial('id').primaryKey(),
    pokemonName: varchar('pokemon_name', { length: 255 }).notNull(),
    originalPokemon: varchar('original_pokemon', { length: 255 }).notNull(),
    rarity: varchar('rarity', { length: 20 }).notNull(),
    typeId: varchar('type_id', { length: 10 }).notNull(),
    cardData: json('card_data').$type<any>().notNull(),
    cardEditorState: json('card_editor_state').$type<any>().notNull(),
    imageUrls: json('image_urls').$type<string[] | null>(),
    status: varchar('status', { length: 20 }).default('available').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    assignedAt: timestamp('assigned_at'),
    assignedTo: varchar('assigned_to', { length: 255 }),
  },
  table => ({
    // Indexes for fast lookups by rarity and status
    idxRarityStatus: index('pre_cards_rarity_status_idx').on(
      table.rarity,
      table.status,
    ),
    // Index for type-based lookups
    idxTypeStatus: index('pre_cards_type_status_idx').on(
      table.typeId,
      table.status,
    ),
    // General status index for pool management
    idxStatus: index('pre_cards_status_idx').on(table.status),
  }),
);

export type PreGeneratedCard = typeof preGeneratedCards.$inferSelect;
export type NewPreGeneratedCard = typeof preGeneratedCards.$inferInsert;