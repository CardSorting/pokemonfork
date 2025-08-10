/**
 * Next.js Instrumentation
 * This file runs once when the Next.js server starts
 */

export async function register() {
  // Only run on server-side
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    console.log('[Instrumentation] Initializing server-side services...');
    
    // Start the booster queue worker
    const { startWorkerProcess } = await import('./src/features/booster-queue/worker-manager');
    await startWorkerProcess();
    
    console.log('[Instrumentation] Server-side services initialized');
  }
}
