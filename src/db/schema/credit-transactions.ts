import {
  index,
  integer,
  pgTable,
  serial,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from './users';
import { boosterJobs } from './booster-jobs';

export const creditTransactions = pgTable(
  'credit_transactions',
  {
    id: serial('id').primaryKey(),
    userId: varchar('user_id', { length: 255 })
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    delta: integer('delta').notNull(), // positive for add, negative for consume
    reason: varchar('reason', { length: 64 }).notNull(),
    jobId: integer('job_id').references(() => boosterJobs.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => ({
    idxUserId: index('credit_transactions_user_id_idx').on(table.userId),
    idxReason: index('credit_transactions_reason_idx').on(table.reason),
    idxJobId: index('credit_transactions_job_id_idx').on(table.jobId),
    idxCreatedAt: index('credit_transactions_created_at_idx').on(
      table.createdAt,
    ),
    idxDelta: index('credit_transactions_delta_idx').on(table.delta),
  }),
);

export type CreditTransaction = typeof creditTransactions.$inferSelect;
export type NewCreditTransaction = typeof creditTransactions.$inferInsert;
