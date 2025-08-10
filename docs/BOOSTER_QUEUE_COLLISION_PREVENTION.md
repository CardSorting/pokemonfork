# Booster Queue Collision Prevention

## Overview
This document outlines the improvements made to the booster pack opening flow to prevent collisions and race conditions when processing multiple jobs, especially for the same user.

## Previous Issues

### 1. Race Condition in User State Updates
- Multiple workers could read the same `queueIndex` simultaneously
- Both would increment and save, causing lost updates
- Users could receive duplicate rarities instead of progressing through the queue

### 2. No Idempotency Protection
- Jobs could be processed multiple times if messages were redelivered
- No mechanism to detect already-processed jobs

### 3. No Database Transactions
- Multiple database operations weren't atomic
- System could be left in inconsistent state if failures occurred mid-process

## Implemented Solutions

### 1. Safe Processing Function (`processing-safe.ts`)

#### Idempotency Check
```typescript
// Check if job already completed
if (existingJob[0].status === 'complete') {
  console.log(`Job ${jobId} already complete, skipping`);
  return existingJob[0].result;
}
```

#### Atomic Job Locking
```typescript
// Only update if status is still 'pending' (atomic operation)
const lockResult = await db.update(boosterJobs)
  .set({ status: 'processing', updatedAt: new Date() })
  .where(sql`${boosterJobs.id} = ${jobId} AND ${boosterJobs.status} = 'pending'`)
  .returning();
```

#### Row-Level Locking with FOR UPDATE
```sql
WITH current_state AS (
  SELECT * FROM booster_user_state 
  WHERE user_id = ${userId}
  FOR UPDATE  -- Locks the row during transaction
)
```

#### Atomic User State Update
- Uses PostgreSQL's UPSERT with atomic operations
- Queue index increment is atomic
- Prevents concurrent modifications to same user's state

### 2. LavinMQ Configuration

#### Message Acknowledgment
- Messages are only acknowledged after successful processing
- Failed messages are requeued with `channel.nack(msg, false, true)`

#### Prefetch Setting
```typescript
await channel.prefetch(1);  // Process one message at a time per worker
```

### 3. Testing Tool (`test-concurrent-jobs.ts`)

Validates that:
- Multiple concurrent jobs for same user process correctly
- Queue index increments properly
- No duplicate cards are generated
- Each job gets unique rarity slot from the queue

## How It Works

1. **Job Creation**: API creates job with unique auto-incrementing ID
2. **Queue Addition**: Job added to LavinMQ with persistent flag
3. **Worker Processing**:
   - Attempts to acquire lock by updating status from 'pending' to 'processing'
   - If another worker grabbed it, exits gracefully
   - Uses row-level locking when updating user state
   - Atomically increments queue index
   - Creates card and updates job status to 'complete'
4. **Message Handling**:
   - ACK sent only after successful completion
   - NACK with requeue on failure
   - Idempotency check prevents reprocessing

## Benefits

✅ **No Lost Updates**: Row-level locking ensures atomic user state updates
✅ **No Duplicate Processing**: Idempotency checks prevent reprocessing
✅ **Consistent State**: All operations are atomic or properly rolled back
✅ **Fair Distribution**: Prefetch=1 ensures even work distribution
✅ **Resilient**: Automatic reconnection and retry on failures

## Running Tests

To validate the collision prevention:

```bash
# Start the worker
npm run worker:booster

# In another terminal, run the test
npx tsx src/features/booster-queue/test-concurrent-jobs.ts
```

The test will:
1. Create 5 concurrent jobs for the same user
2. Queue them all simultaneously
3. Verify all process without collisions
4. Check that queue index and card counts are correct

## Migration Note

To use the new safe processing:
- Worker now imports `generateCardSafe` from `./processing-safe`
- Original `processing.ts` remains for reference
- No database schema changes required
- Fully backward compatible with existing jobs
