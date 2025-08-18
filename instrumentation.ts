/**
 * Next.js Instrumentation
 * This file runs once when the Next.js server starts
 */

export async function register() {
  // Only run on server-side
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    console.log('[Instrumentation] Initializing server-side services...');
    
    // Check if we're in a serverless environment (Vercel)
    const isServerless = process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.DISABLE_PERSISTENT_WORKERS;
    
    if (isServerless) {
      console.log('[Instrumentation] Serverless environment detected - using on-demand job processing');
      console.log('[Instrumentation] Workers disabled - jobs will be processed via API endpoints');
      console.log('[Instrumentation] Use /api/workers/trigger to process jobs manually');
      console.log('[Instrumentation] Use /api/cron/process-jobs for automated processing');
    } else {
      // Only start persistent workers in non-serverless environments
      const { startWorkerProcess } = await import('./src/features/booster-queue/worker-manager');
      await startWorkerProcess();
      console.log('[Instrumentation] Persistent workers started for traditional server deployment');
    }
    
    console.log('[Instrumentation] Server-side services initialized');
  }
}
