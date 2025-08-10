import { NextRequest, NextResponse } from 'next/server';
import { isWorkerRunning } from '../../../src/features/booster-queue/worker-manager';
import { stackServerApp } from '../../../stack';

export async function GET(request: NextRequest) {
  try {
    // Optional: Check if user is authenticated (remove if you want public access)
    const currentUser = await stackServerApp.getUser({ tokenStore: request });
    
    const status = {
      workerRunning: isWorkerRunning(),
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV,
      amqpUrl: process.env.AMQP_URL ? 'configured' : 'using default',
      workerDisabled: process.env.DISABLE_BOOSTER_WORKER === 'true'
    };
    
    return NextResponse.json(status);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to get worker status', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
