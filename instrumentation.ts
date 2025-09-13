/**
 * Next.js Instrumentation
 * This file runs once when the Next.js server starts
 */

export async function register() {
  // Only run on server-side
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    console.log('[Instrumentation] Initializing server-side services...');
    
    // Only start workers if we're NOT in the dedicated worker process
    // Check if we're in the worker process by looking for the worker environment variable
    const isWorkerProcess = process.env.FLY_PROCESS_GROUP === 'workers' || 
                           process.argv.includes('workers:image') ||
                           process.env.NODE_ENV === 'production' && process.env.WORKER_PORT;
    
    if (!isWorkerProcess) {
      console.log('[Instrumentation] Starting app-level services (not worker process)...');
      
      // Start persistent workers for dedicated server environment (only in app process)
      const { startWorkerProcess } = await import('./src/features/booster-queue/worker-manager');
      const { startAnimationWorkerProcess } = await import('./src/features/animation-queue/worker-manager');
      const { startSpecialAnimationWorkerProcess } = await import('./src/features/special-animation/worker-manager');
      const { getPreGenerationManager } = await import('./src/features/pregeneration/manager');
      
      await startWorkerProcess();
      await startAnimationWorkerProcess();
      await startSpecialAnimationWorkerProcess();
      
      // Start pre-generation manager
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
      const preGenManager = getPreGenerationManager(baseUrl);
      await preGenManager.start();
      
      console.log('[Instrumentation] Persistent workers and pre-generation started for dedicated server deployment');
    } else {
      console.log('[Instrumentation] Skipping worker initialization - running in dedicated worker process');
    }
    
    console.log('[Instrumentation] Server-side services initialized');
  }
}
