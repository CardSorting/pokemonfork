import { NextRequest, NextResponse } from 'next/server';
import { generateCardImageFromData } from '../../../../src/features/generation/image-service';

export async function POST(request: NextRequest) {
  try {
    const cardData = await request.json();
    
    if (!cardData) {
      return NextResponse.json({ error: 'Card data is required' }, { status: 400 });
    }

    const imageResult = await generateCardImageFromData(cardData);
    
    return NextResponse.json({
      success: true,
      data: imageResult
    });
  } catch (error) {
    console.error('Error generating card image:', error);
    return NextResponse.json(
      { error: 'Failed to generate card image' },
      { status: 500 }
    );
  }
}
