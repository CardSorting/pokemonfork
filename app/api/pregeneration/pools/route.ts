import { NextRequest, NextResponse } from 'next/server';
import { poolService } from '@features/pregeneration/pool-service';

export async function GET(request: NextRequest) {
  try {
    const sharedStats = await poolService.getPoolStats();
    const packStats = await poolService.getPackPoolStats();
    const totalSize = await poolService.getTotalPoolSize();
    const packsNeeding = await poolService.getPacksNeedingGeneration();
    const { slotsNeeded } = await poolService.getSlotsNeedingGeneration();
    
    return NextResponse.json({
      success: true,
      data: {
        sharedPoolStats: sharedStats,
        packPoolStats: packStats,
        totalPoolSize: totalSize,
        slotsNeedingGeneration: slotsNeeded,
        packsNeedingGeneration: packsNeeding, // Legacy compatibility
      },
    });
  } catch (error) {
    console.error('[PreGen Pools API] Error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const olderThanDays = parseInt(url.searchParams.get('olderThanDays') || '30');
    
    const deletedCount = await poolService.cleanupOldCards(olderThanDays);
    
    return NextResponse.json({
      success: true,
      data: {
        deletedCount,
        message: `Cleaned up ${deletedCount} old pre-generated cards`,
      },
    });
  } catch (error) {
    console.error('[PreGen Cleanup API] Error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}