import type { Config } from 'drizzle-kit';

export default {
  schema: './src/db/schema/*',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  verbose: true,
  strict: false,
  tablesFilter: [
    '!version',
    '!queue',
    '!schedule',
    '!__drizzle_migrations',
    '!subscription',
    '!archive',
    '!j*',
  ],
  breakpoints: false,
  // Enhanced configuration for industrial-grade database operations
  migrations: {
    prefix: 'timestamp', // Use timestamp-based migration files
    sequential: true, // Ensure migrations run in sequence
    table: '__drizzle_migrations_advanced', // Custom migration table name
  },
} as Config;
