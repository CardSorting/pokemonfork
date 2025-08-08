import { integer, json, pgEnum, pgTable, serial, text, timestamp, varchar } from 'drizzle-orm/pg-core';

export const jobStatusEnum = pgEnum('booster_job_status', [
  'queued',
  'processing',
  'completed',
  'failed',
  'canceled',
]);

export const itemStatusEnum = pgEnum('booster_item_status', [
  'queued',
  'generating_card',
  'generating_image',
  'saving',
  'completed',
  'failed',
]);

export const boosterJobs = pgTable('booster_jobs', {
  id: serial('id').primaryKey(),
  userId: varchar('user_id', { length: 255 }).notNull(),
  status: jobStatusEnum('status').default('queued').notNull(),
  totalItems: integer('total_items').notNull(),
  completedItems: integer('completed_items').default(0).notNull(),
  error: text('error'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const boosterJobItems = pgTable('booster_job_items', {
  id: serial('id').primaryKey(),
  jobId: integer('job_id').notNull(),
  index: integer('index').notNull(),
  slot: varchar('slot', { length: 16 }).notNull(),
  pokemonName: varchar('pokemon_name', { length: 255 }).notNull(),
  status: itemStatusEnum('status').default('queued').notNull(),
  cardJson: json('card_json'),
  imageDataUrl: text('image_data_url'),
  createdCardId: integer('created_card_id'),
  error: text('error'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export type BoosterJob = typeof boosterJobs.$inferSelect;
export type NewBoosterJob = typeof boosterJobs.$inferInsert;
export type BoosterJobItem = typeof boosterJobItems.$inferSelect;
export type NewBoosterJobItem = typeof boosterJobItems.$inferInsert;


