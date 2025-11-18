import {
  boolean,
  index,
  integer,
  json,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

export const cards = pgTable(
  'cards',
  {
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

    dexStats: json('dex_stats'),
    moves: json('moves'),
    ability: json('ability'),
    weakness: json('weakness'),
    resistance: json('resistance'),
    retreatCost: integer('retreat_cost'),
    imageData: json('image_data'),
    cardEditorState: json('card_editor_state'),
    animationUrl: text('animation_url'),
    animationKey: text('animation_key'),
    animationPrompt: text('animation_prompt'),
    animatedAt: timestamp('animated_at'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
    isPublic: boolean('is_public').default(false),
    userId: varchar('user_id', { length: 255 }),
    source: varchar('source', { length: 20 }).default('booster'),
    collectionId: integer('collection_id'), // Reference to a collection if this card belongs to one - FK added in migration
    collectionType: varchar('collection_type', { length: 30 }), // Type of collection: 'user_generated', 'special_pack', 'nano_composite', etc.
    pregenerated: boolean('pregenerated').default(false),
    packSlug: varchar('pack_slug', { length: 50 }),
    raritySlot: varchar('rarity_slot', { length: 20 }),
  },
  table => ({
    // Speed up common filters and sorting; reduces scanned rows → fewer bytes sent
    idxIsPublicCreatedAt: index('cards_is_public_created_at_idx').on(
      table.isPublic,
      table.createdAt,
    ),
    idxUserIdCreatedAt: index('cards_user_id_created_at_idx').on(
      table.userId,
      table.createdAt,
    ),
    idxCreatedAt: index('cards_created_at_idx').on(table.createdAt),
    idxAnimatedAt: index('cards_animated_at_idx').on(table.animatedAt),
    idxPregeneratedPackRarity: index('cards_pregenerated_pack_rarity_idx').on(
      table.pregenerated,
      table.packSlug,
      table.raritySlot,
    ),
  }),
);

export type Card = typeof cards.$inferSelect;
export type NewCard = typeof cards.$inferInsert;
