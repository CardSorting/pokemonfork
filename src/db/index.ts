import { drizzle } from 'drizzle-orm/neon-http';
import { neon, neonConfig } from '@neondatabase/serverless';
import * as schema from './schema';

// Optimize Neon HTTP behavior to reduce handshake/round-trip overhead
// These settings reuse connections and enable HTTP/2 pipelining where supported
neonConfig.fetchConnectionCache = true;
if ('pipeline' in (neonConfig as any)) {
  (neonConfig as any).pipeline = true;
}

// Get the database URL from environment variables
const sql = neon(process.env.DATABASE_URL!);

// Create the drizzle database instance
export const db = drizzle(sql, { schema });

export * from './schema';
