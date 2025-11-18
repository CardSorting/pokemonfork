# Username Unique Constraint Migration

This document outlines the process for safely applying the username unique constraint to the database.

## Overview

The migration `0005_fat_the_executioner.sql` adds a unique constraint to the `username` column in the `users` table. This migration is designed to handle existing duplicate usernames automatically.

## What the Migration Does

1. **Identifies duplicate usernames** (case-insensitive comparison)
2. **Resolves duplicates** by appending numbers to duplicate entries
   - First occurrence: keeps original username
   - Subsequent occurrences: appends `_1`, `_2`, etc.
   - Example: `admin`, `Admin` → `admin`, `Admin_1`
3. **Adds unique constraint** to prevent future duplicates

## Pre-Migration Steps

### 1. Backup Database

```bash
# Create a backup before running the migration
pg_dump $DATABASE_URL > backup_before_username_migration.sql
```

### 2. Check Current State (Optional)

```bash
# Run the duplicate check script (requires DATABASE_URL)
npx tsx scripts/check-username-duplicates.ts
```

### 3. Review Migration

The migration file is located at: `drizzle/0005_fat_the_executioner.sql`

## Running the Migration

### Option 1: Using Drizzle Kit (Recommended)

```bash
npm run db:migrate
```

### Option 2: Manual SQL Execution

```bash
# Connect to your database and run the migration SQL directly
psql $DATABASE_URL -f drizzle/0005_fat_the_executioner.sql
```

## Post-Migration Verification

### 1. Run Verification Script

```bash
npx tsx scripts/verify-username-migration.ts
```

### 2. Manual Verification

Check that the constraint was applied:

```sql
-- Check constraint exists
SELECT constraint_name, constraint_type
FROM information_schema.table_constraints
WHERE table_name = 'users'
AND constraint_type = 'UNIQUE'
AND constraint_name LIKE '%username%';

-- Verify no duplicates remain
SELECT username, COUNT(*) as count
FROM users
WHERE username IS NOT NULL
GROUP BY username
HAVING COUNT(*) > 1;

-- Test constraint enforcement
INSERT INTO users (user_id, username, credits, is_active)
VALUES ('test-user', 'existing-username', 0, true);
-- This should fail with a unique constraint violation
```

## Rollback Plan

If you need to rollback the migration:

```sql
-- Remove the unique constraint
ALTER TABLE "users" DROP CONSTRAINT "users_username_unique";
```

Note: Rolling back will not undo the username deduplication changes made during the migration.

## Impact on Application

### Immediate Changes

- Username updates now use atomic operations to prevent collisions
- Case-insensitive duplicate prevention
- Reserved username validation
- Enhanced error handling

### User Experience

- Users with deduplicated usernames will see their modified usernames
- New username validation includes reserved word checking
- More specific error messages for username conflicts

## Security Improvements

1. **Database-level constraint** prevents duplicates at the lowest level
2. **Atomic operations** prevent race conditions during updates
3. **Case-insensitive uniqueness** prevents confusing similar usernames
4. **Reserved username protection** prevents system conflicts

## Monitoring

After migration, monitor for:

- Users reporting username change issues
- Failed username update attempts
- Application errors related to username constraints

## Support

If users have issues with their modified usernames:

1. Explain that duplicates were automatically resolved
2. Offer to help them choose a new preferred username
3. Use the secure username update API to make changes

## Files Updated

- `src/db/schema/users.ts` - Added unique constraint
- `src/db/queries/users.ts` - Added secure update functions
- `app/api/users/profile/[handle]/route.ts` - Enhanced API endpoint
- `app/u/[username]/page.tsx` - Updated frontend validation
- `drizzle/0005_fat_the_executioner.sql` - Migration file
- `scripts/check-username-duplicates.ts` - Pre-migration check
- `scripts/verify-username-migration.ts` - Post-migration verification
