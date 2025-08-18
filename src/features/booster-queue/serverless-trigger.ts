/**
 * Serverless Job Processing Trigger
 * Handles job processing in serverless environments like Vercel
 */

/**
 * Trigger job processing in serverless environment
 * This replaces persistent workers with on-demand processing
 */
export async function triggerJobProcessing(options: {
  queues?: string[] | 'all';
  maxJobsPerQueue?: number;
  background?: boolean;
} = {}) {
  const {
    queues = 'all',
    maxJobsPerQueue = 3,
    background = true
  } = options;

  // Only trigger in serverless environments
  const isServerless = process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.DISABLE_PERSISTENT_WORKERS;
  
  if (!isServerless) {
    console.log('[Serverless Trigger] Not in serverless environment - persistent workers should handle jobs');
    return { triggered: false, reason: 'Not serverless environment' };
  }

  try {
    const baseUrl = process.env.VERCEL_URL 
      ? `https://${process.env.VERCEL_URL}` 
      : process.env.NEXTAUTH_URL
      ? process.env.NEXTAUTH_URL
      : 'http://localhost:3000';

    const triggerUrl = `${baseUrl}/api/workers/trigger`;
    
    const requestBody = {
      queues,
      maxJobsPerQueue
    };

    if (background) {
      // Fire and forget - don't wait for response
      fetch(triggerUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      }).catch(error => {
        console.error('[Serverless Trigger] Background job processing failed:', error);
      });

      console.log('[Serverless Trigger] Job processing triggered in background');
      return { triggered: true, mode: 'background' };

    } else {
      // Wait for response
      const response = await fetch(triggerUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      console.log(`[Serverless Trigger] Job processing completed: ${result.summary?.totalProcessed || 0} jobs processed`);
      
      return { triggered: true, mode: 'synchronous', result };
    }

  } catch (error) {
    console.error('[Serverless Trigger] Failed to trigger job processing:', error);
    return { 
      triggered: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

/**
 * Check if jobs are pending and trigger processing if needed
 */
export async function checkAndTriggerJobs() {
  try {
    const baseUrl = process.env.VERCEL_URL 
      ? `https://${process.env.VERCEL_URL}` 
      : process.env.NEXTAUTH_URL
      ? process.env.NEXTAUTH_URL
      : 'http://localhost:3000';

    // Check queue status
    const response = await fetch(`${baseUrl}/api/workers/trigger`, {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`Health check failed: HTTP ${response.status}`);
    }

    const status = await response.json();
    const totalPendingJobs = status.totalPendingJobs || 0;

    if (totalPendingJobs > 0) {
      console.log(`[Serverless Trigger] Found ${totalPendingJobs} pending jobs, triggering processing...`);
      return await triggerJobProcessing({ background: true });
    } else {
      console.log('[Serverless Trigger] No pending jobs found');
      return { triggered: false, reason: 'No pending jobs' };
    }

  } catch (error) {
    console.error('[Serverless Trigger] Failed to check jobs:', error);
    return { 
      triggered: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

/**
 * Utility to trigger processing after submitting a job
 * Uses auto-trigger for Hobby plan compatibility
 */
export async function afterJobSubmission() {
  // Immediate trigger using auto-trigger endpoint
  setTimeout(async () => {
    try {
      const baseUrl = process.env.VERCEL_URL 
        ? `https://${process.env.VERCEL_URL}` 
        : process.env.NEXTAUTH_URL
        ? process.env.NEXTAUTH_URL
        : 'http://localhost:3000';

      // Use auto-trigger for faster, smaller batch processing
      const response = await fetch(`${baseUrl}/api/workers/auto-trigger`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        const result = await response.json();
        if (result.triggered) {
          console.log(`[Serverless Trigger] Auto-processed ${result.processed} jobs`);
        }
      } else {
        // Fallback to regular trigger
        await triggerJobProcessing({ background: true, maxJobsPerQueue: 1 });
      }
    } catch (error) {
      console.warn('[Serverless Trigger] Auto-trigger failed, using fallback:', error);
      await triggerJobProcessing({ background: true, maxJobsPerQueue: 1 });
    }
  }, 500); // Faster trigger
}