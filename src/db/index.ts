import { drizzle } from 'drizzle-orm/neon-http';
import { neon, neonConfig } from '@neondatabase/serverless';
import * as schema from './schema';

// Optimize Neon HTTP behavior to reduce handshake/round-trip overhead
// These settings reuse connections and enable HTTP/2 pipelining where supported
if ('pipeline' in (neonConfig as any)) {
  (neonConfig as any).pipeline = true;
}
// Cache fetch-based connections across edge invocations to avoid cold handshakes
if ('fetchConnectionCache' in (neonConfig as any)) {
  (neonConfig as any).fetchConnectionCache = true;
}

// Get the database URL from environment variables
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    'DATABASE_URL is not set. Please add it to .env.local (local dev) or your deployment environment.'
  );
}

const sql = neon(databaseUrl);

// Create the drizzle database instance
export const db = drizzle(sql, { schema });

export * from './schema';
