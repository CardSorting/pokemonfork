#!/usr/bin/env tsx

import 'dotenv/config';
import { poolService } from '../src/features/pregeneration/pool-service';

async function clearAndRefillPool() {
  console.log('🗑️  Clear and Refill Pool');
  console.log('========================');

  try {
    // Step 1: Check current pool state
    console.log('\n1. Current pool state:');
    const initialStats = await poolService.getPoolStats();
    console.log(`   Current: ${initialStats.common}c, ${initialStats.uncommon}u, ${initialStats.rare}r (total: ${initialStats.total})`);

    // Step 2: Clear all pre-generated cards
    console.log('\n2. Clearing all pre-generated cards...');
    const deletedCount = await clearPregeneratedCards();
    console.log(`   ✅ Deleted ${deletedCount} pre-generated cards`);

    // Step 3: Verify pool is empty
    console.log('\n3. Verifying pool is empty...');
    const emptyStats = await poolService.getPoolStats();
    console.log(`   Pool after clearing: ${emptyStats.common}c, ${emptyStats.uncommon}u, ${emptyStats.rare}r (total: ${emptyStats.total})`);

    if (emptyStats.total > 0) {
      console.warn('   ⚠️  Pool not completely empty, some cards may remain');
    } else {
      console.log('   ✅ Pool successfully emptied');
    }

    // Step 4: Start refilling with fresh cards
    console.log('\n4. Starting fresh pool fill...');
    console.log('   Running sequential fill script...\n');

    // Import and run the sequential filler
    const { spawn } = await import('child_process');
    
    return new Promise<void>((resolve, reject) => {
      const child = spawn('npx', [
        'tsx', 
        'scripts/fill-pool-sequential.ts',
        '--common', '50',
        '--uncommon', '25', 
        '--rare', '12',
        '--delay', '2000'
      ], {
        stdio: 'inherit',
        cwd: process.cwd()
      });

      child.on('close', (code) => {
        if (code === 0) {
          console.log('\n✅ Pool refill completed successfully!');
          resolve();
        } else {
          console.error(`\n❌ Pool refill failed with code ${code}`);
          reject(new Error(`Fill process exited with code ${code}`));
        }
      });

      child.on('error', (error) => {
        console.error('\n❌ Failed to start fill process:', error);
        reject(error);
      });
    });

  } catch (error) {
    console.error('\n❌ Clear and refill failed:', error);
    process.exit(1);
  }
}

async function clearPregeneratedCards(): Promise<number> {
  // Use direct database connection to clear pre-generated cards
  const { db } = await import('../src/db');
  const { cards } = await import('../src/db/schema');
  const { eq, and, isNull } = await import('drizzle-orm');
  
  try {
    console.log('   Deleting pre-generated cards that haven\'t been assigned to users...');
    
    const result = await db
      .delete(cards)
      .where(
        and(
          eq(cards.pregenerated, true),
          isNull(cards.userId)
        )
      );
    
    return result.rowCount || 0;
  } catch (error) {
    console.error('   Failed to delete cards via ORM, trying direct SQL...');
    
    // Fallback to direct SQL
    const DATABASE_URL = process.env.DATABASE_URL;
    if (!DATABASE_URL) {
      throw new Error('DATABASE_URL not found');
    }

    const { spawn } = await import('child_process');
    
    return new Promise<number>((resolve, reject) => {
      const deleteQuery = `
        DELETE FROM cards 
        WHERE pregenerated = true 
          AND user_id IS NULL;
      `;

      const child = spawn('psql', [DATABASE_URL, '-c', deleteQuery], {
        stdio: ['pipe', 'pipe', 'pipe']
      });

      let output = '';
      child.stdout.on('data', (data) => {
        output += data.toString();
      });

      child.stderr.on('data', (data) => {
        console.error('   SQL Error:', data.toString());
      });

      child.on('close', (code) => {
        if (code === 0) {
          // Extract delete count from output like "DELETE 42"
          const match = output.match(/DELETE (\d+)/);
          const deleteCount = match ? parseInt(match[1]) : 0;
          resolve(deleteCount);
        } else {
          reject(new Error(`SQL deletion failed with code ${code}`));
        }
      });
    });
  }
}

// Add option to just clear without refilling
const shouldRefill = !process.argv.includes('--clear-only');

if (shouldRefill) {
  console.log('🔄 This will clear all pre-generated cards and refill with fresh AI cards');
  console.log('💡 Use --clear-only flag to just clear without refilling');
} else {
  console.log('🗑️  This will only clear pre-generated cards (no refill)');
}

console.log('');

if (shouldRefill) {
  clearAndRefillPool();
} else {
  // Just clear
  clearPregeneratedCards().then(count => {
    console.log(`\n✅ Cleared ${count} pre-generated cards from pool`);
  }).catch(error => {
    console.error('\n❌ Clear operation failed:', error);
    process.exit(1);
  });
}