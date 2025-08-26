import { NextRequest, NextResponse } from 'next/server';
import { getPreGenerationManager } from '@features/pregeneration/manager';
import { poolService } from '@features/pregeneration/pool-service';

export async function GET(request: NextRequest) {
  try {
    const manager = getPreGenerationManager();
    const status = await manager.getStatus();
    
    // Get additional stats (legacy method for compatibility)
    const packsNeedingGeneration = await poolService.getPacksNeedingGeneration();
    
    return NextResponse.json({
      success: true,
      data: {
        ...status,
        packsNeedingGeneration,
      },
    });
  } catch (error) {
    console.error('[PreGen Status API] Error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { action } = await request.json();
    const manager = getPreGenerationManager();
    
    switch (action) {
      case 'start':
        await manager.start();
        return NextResponse.json({ success: true, message: 'Pre-generation started' });
        
      case 'stop':
        await manager.stop();
        return NextResponse.json({ success: true, message: 'Pre-generation stopped' });
        
      case 'force_fill':
        await manager.forceFillPools();
        return NextResponse.json({ success: true, message: 'Force fill initiated' });
        
      default:
        return NextResponse.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('[PreGen Control API] Error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}