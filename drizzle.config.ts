import type { Config } from 'drizzle-kit';

export default {
  schema: './src/db/schema/*',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  verbose: false,
  strict: false,
  tablesFilter: ['!version', '!queue', '!schedule', '!__drizzle_migrations', '!subscription', '!archive', '!j*'],
  breakpoints: false,
} satisfies Config;