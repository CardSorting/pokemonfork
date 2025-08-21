/**
 * Next.js Instrumentation
 * This file runs once when the Next.js server starts
 */

export async function register() {
  // Only run on server-side
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    console.log('[Instrumentation] Initializing server-side services...');
    
    // Start persistent workers for dedicated server environment
    const { startWorkerProcess } = await import('./src/features/booster-queue/worker-manager');
    const { startAnimationWorkerProcess } = await import('./src/features/animation-queue/worker-manager');
    
    await startWorkerProcess();
    await startAnimationWorkerProcess();
    console.log('[Instrumentation] Persistent workers started for dedicated server deployment');
    
    console.log('[Instrumentation] Server-side services initialized');
  }
}
