/**
 * Cron Job Endpoint for Serverless Job Processing
 * Can be called by Vercel Cron or external services like Uptime Robot
 */

import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 30;

// Simple auth token for cron security
const CRON_SECRET = process.env.CRON_SECRET || 'development-only-secret';

export async function GET(request: NextRequest) {
  // Check auth token
  const authHeader = request.headers.get('authorization');
  const token = authHeader?.replace('Bearer ', '') || request.nextUrl.searchParams.get('token');
  
  if (token !== CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    console.log('[Cron] Starting job processing cycle...');
    
    // Call our trigger endpoint to process all queues
    const baseUrl = process.env.VERCEL_URL 
      ? `https://${process.env.VERCEL_URL}` 
      : 'http://localhost:3000';
      
    const response = await fetch(`${baseUrl}/api/workers/trigger`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        queues: 'all',
        maxJobsPerQueue: 5 // Process up to 5 jobs per queue per cron cycle
      }),
    });

    if (!response.ok) {
      throw new Error(`Trigger failed: HTTP ${response.status}`);
    }

    const result = await response.json();
    
    console.log(`[Cron] Processing complete: ${result.summary.totalProcessed} jobs processed, ${result.summary.totalErrors} errors`);
    
    return NextResponse.json({
      success: true,
      message: 'Cron job processing completed',
      ...result,
      cronTimestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('[Cron] Job processing failed:', error);
    
    return NextResponse.json(
      { 
        error: 'Cron job failed', 
        message: error instanceof Error ? error.message : 'Unknown error',
        cronTimestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  // Support both GET and POST for flexibility with different cron services
  return GET(request);
}