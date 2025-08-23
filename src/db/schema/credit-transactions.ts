import {
  integer,
  pgTable,
  serial,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from './users';
import { boosterJobs } from './booster-jobs';

export const creditTransactions = pgTable('credit_transactions', {
  id: serial('id').primaryKey(),
  userId: varchar('user_id', { length: 255 })
    .notNull()
    .references(() => users.userId),
  delta: integer('delta').notNull(), // positive for add, negative for consume
  reason: varchar('reason', { length: 64 }).notNull(),
  jobId: integer('job_id').references(() => boosterJobs.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type CreditTransaction = typeof creditTransactions.$inferSelect;
export type NewCreditTransaction = typeof creditTransactions.$inferInsert;
