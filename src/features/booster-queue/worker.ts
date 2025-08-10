#!/usr/bin/env tsx
/**
 * Standalone Booster Queue Worker
 * Run with: npm run worker:booster
 * 
 * This worker is automatically started with the Next.js app via instrumentation.ts
 * Use this script only if you need to run the worker separately
 */

import 'dotenv/config';
import { startWorkerProcess } from './worker-manager';

console.log('[Worker] Starting standalone booster queue worker...');

// Start the worker
startWorkerProcess().catch((error) => {
  console.error('[Worker] Failed to start:', error);
  process.exit(1);
});
