import { NextRequest, NextResponse } from 'next/server';
import { poolService } from '../../../src/features/pregeneration/pool-service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const packSlug = searchParams.get('pack');

    // Get stock data for specific pack or all packs
    const stockData = await poolService.getPackStock(packSlug || undefined);
    
    return NextResponse.json({ 
      success: true,
      stock: stockData 
    });
  } catch (error) {
    console.error('Failed to get pack stock:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch pack stock' 
      },
      { status: 500 }
    );
  }
}