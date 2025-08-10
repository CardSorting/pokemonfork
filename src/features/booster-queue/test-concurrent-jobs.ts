#!/usr/bin/env tsx
/**
 * Test script to validate concurrent job processing without collisions
 * Run with: npx tsx src/features/booster-queue/test-concurrent-jobs.ts
 */

import 'dotenv/config';
import { db } from '../../db';
import { boosterJobs } from '../../db/schema/booster-jobs';
import { boosterUserState } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { addJobToQueue } from './manager';

const TEST_USER_ID = 'test-user-concurrent-' + Date.now();
const BASE_URL = 'http://localhost:3000';
const NUM_CONCURRENT_JOBS = 5;

async function cleanupTestData() {
  console.log('🧹 Cleaning up test data...');
  // Clean up test user state
  await db.delete(boosterUserState).where(eq(boosterUserState.userId, TEST_USER_ID));
  // Clean up test jobs
  await db.delete(boosterJobs).where(eq(boosterJobs.userId, TEST_USER_ID));
}

async function createTestJobs() {
  console.log(`📝 Creating ${NUM_CONCURRENT_JOBS} test jobs for user ${TEST_USER_ID}...`);
  
  const jobs = [];
  for (let i = 0; i < NUM_CONCURRENT_JOBS; i++) {
    const [job] = await db.insert(boosterJobs)
      .values({ userId: TEST_USER_ID })
      .returning();
    jobs.push(job);
    console.log(`  Created job ${job.id}`);
  }
  
  return jobs;
}

async function queueJobs(jobs: any[]) {
  console.log('📤 Adding jobs to queue...');
  
  // Add all jobs to queue simultaneously to simulate concurrent processing
  const promises = jobs.map(job => 
    addJobToQueue({ id: job.id, userId: TEST_USER_ID, baseUrl: BASE_URL })
  );
  
  await Promise.all(promises);
  console.log('  All jobs queued');
}

async function waitForCompletion(jobIds: number[], timeout = 30000) {
  console.log('⏳ Waiting for jobs to complete...');
  
  const startTime = Date.now();
  const checkInterval = 1000; // Check every second
  
  while (Date.now() - startTime < timeout) {
    const jobs = await db.select()
      .from(boosterJobs)
      .where(eq(boosterJobs.userId, TEST_USER_ID));
    
    const statuses = jobs.reduce((acc, job) => {
      acc[job.status] = (acc[job.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    console.log(`  Status: ${JSON.stringify(statuses)}`);
    
    const allComplete = jobs.every(job => 
      job.status === 'complete' || job.status === 'failed'
    );
    
    if (allComplete) {
      return jobs;
    }
    
    await new Promise(resolve => setTimeout(resolve, checkInterval));
  }
  
  throw new Error('Timeout waiting for jobs to complete');
}

async function validateResults(jobs: any[]) {
  console.log('✅ Validating results...');
  
  // Check that all jobs completed successfully
  const failedJobs = jobs.filter(job => job.status === 'failed');
  if (failedJobs.length > 0) {
    console.error('❌ Some jobs failed:', failedJobs.map(j => ({ id: j.id, error: j.error })));
  }
  
  const completeJobs = jobs.filter(job => job.status === 'complete');
  console.log(`  ${completeJobs.length}/${jobs.length} jobs completed successfully`);
  
  // Check user state
  const [userState] = await db.select()
    .from(boosterUserState)
    .where(eq(boosterUserState.userId, TEST_USER_ID));
  
  if (userState) {
    console.log(`  User state - Queue index: ${userState.queueIndex}`);
    console.log(`  Rarity queue: ${JSON.stringify(userState.rarityQueue)}`);
    
    // Verify queue index matches number of completed jobs
    if (userState.queueIndex === completeJobs.length) {
      console.log('✅ Queue index correctly incremented for all jobs');
    } else {
      console.error(`❌ Queue index mismatch: expected ${completeJobs.length}, got ${userState.queueIndex}`);
    }
  } else {
    console.error('❌ User state not found');
  }
  
  // Check for unique rarities assigned
  const rarities = completeJobs.map(job => (job.result as any)?.rarity);
  console.log(`  Rarities assigned: ${rarities.join(', ')}`);
  
  // Count cards generated
  const { cards } = await import('../../db/schema');
  const generatedCards = await db.select()
    .from(cards)
    .where(eq(cards.userId, TEST_USER_ID));
  
  console.log(`  Cards generated: ${generatedCards.length}`);
  
  if (generatedCards.length === completeJobs.length) {
    console.log('✅ Correct number of cards generated');
  } else {
    console.error(`❌ Card count mismatch: expected ${completeJobs.length}, got ${generatedCards.length}`);
  }
  
  return {
    totalJobs: jobs.length,
    completedJobs: completeJobs.length,
    failedJobs: failedJobs.length,
    cardsGenerated: generatedCards.length,
    queueIndex: userState?.queueIndex || 0,
  };
}

async function runTest() {
  console.log('🚀 Starting concurrent job processing test...\n');
  
  try {
    // Clean up any previous test data
    await cleanupTestData();
    
    // Create test jobs
    const jobs = await createTestJobs();
    
    // Queue all jobs simultaneously
    await queueJobs(jobs);
    
    // Wait for completion
    const completedJobs = await waitForCompletion(jobs.map(j => j.id));
    
    // Validate results
    const summary = await validateResults(completedJobs);
    
    console.log('\n📊 Test Summary:');
    console.log(`  Total jobs: ${summary.totalJobs}`);
    console.log(`  Completed: ${summary.completedJobs}`);
    console.log(`  Failed: ${summary.failedJobs}`);
    console.log(`  Cards generated: ${summary.cardsGenerated}`);
    console.log(`  Final queue index: ${summary.queueIndex}`);
    
    if (summary.completedJobs === summary.totalJobs && 
        summary.cardsGenerated === summary.totalJobs &&
        summary.queueIndex === summary.totalJobs) {
      console.log('\n✅ TEST PASSED: All jobs processed without collisions!');
    } else {
      console.log('\n❌ TEST FAILED: Inconsistencies detected');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('\n❌ Test failed with error:', error);
    process.exit(1);
  } finally {
    // Clean up test data
    await cleanupTestData();
    console.log('\n🧹 Test data cleaned up');
    process.exit(0);
  }
}

// Run the test
runTest().catch(console.error);
