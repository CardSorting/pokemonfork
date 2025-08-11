import { integer, pgTable, serial, text, varchar, timestamp, jsonb } from 'drizzle-orm/pg-core';
import { users } from './users';
import { boosterDrops } from './booster-drops';

export const boosterJobs = pgTable('booster_jobs', {
  id: serial('id').primaryKey(),
  userId: varchar('user_id', { length: 255 }).notNull().references(() => users.userId),
  dropId: integer('drop_id').references(() => boosterDrops.id),
  status: varchar('status', { length: 20 }).notNull().default('pending'), // pending, processing, complete, failed
  result: jsonb('result'),
  error: text('error'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
