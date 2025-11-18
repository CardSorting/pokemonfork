import { Pool } from 'pg';

// Use Neon database connection
const connectionString =
  process.env.DATABASE_URL ||
  'REDACTED_SECRET';

console.log('Attempting connection to Neon database...');

// Neon requires SSL
const pool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false,
  },
  connectionTimeoutMillis: 10000,
});

async function runMigration() {
  let client;
  try {
    client = await pool.connect();
    console.log('✓ Connected successfully!');
  } catch (error: any) {
    console.error('❌ Connection failed:', error.message);
    console.error('\nPossible issues:');
    console.error('1. Connection string might be incorrect');
    console.error('2. Database might not be accessible');
    console.error('3. SSL settings might need adjustment');
    throw error;
  }

  try {
    console.log('\nRunning migration...');

    await client.query('BEGIN');

    // Add columns if they don't exist
    await client.query(
      'ALTER TABLE auth_user ADD COLUMN IF NOT EXISTS password text',
    );
    console.log('✓ Added password column');

    await client.query(
      'ALTER TABLE auth_user ADD COLUMN IF NOT EXISTS "failedLoginAttempts" integer DEFAULT 0',
    );
    console.log('✓ Added failedLoginAttempts column');

    await client.query(
      'ALTER TABLE auth_user ADD COLUMN IF NOT EXISTS "lockedUntil" timestamp',
    );
    console.log('✓ Added lockedUntil column');

    await client.query(
      'ALTER TABLE auth_user ADD COLUMN IF NOT EXISTS "lastLoginAt" timestamp',
    );
    console.log('✓ Added lastLoginAt column');

    await client.query(
      'ALTER TABLE auth_user ADD COLUMN IF NOT EXISTS "createdAt" timestamp DEFAULT now()',
    );
    console.log('✓ Added createdAt column');

    await client.query('COMMIT');
    console.log('\n✅ Migration completed successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration().catch(console.error);
