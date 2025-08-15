import { NextRequest, NextResponse } from 'next/server';
import { generateUniquePokemonName, generateUniquePokemonNames } from '../../../src/features/generation/name-service';
import { getOriginalPokemonPool } from '../../../src/utils/pokemon-pool';

// This route allows testing and bulk generation of unique Pokemon names

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const count = Math.min(50, Math.max(1, parseInt(url.searchParams.get('count') || '10', 10)));
    const inspirationName = url.searchParams.get('inspiration');
    
    if (inspirationName) {
      // Generate a single name based on specific inspiration
      const uniqueName = await generateUniquePokemonName(inspirationName);
      return NextResponse.json({
        inspiration: inspirationName,
        generated: uniqueName,
        success: true
      });
    }
    
    // Generate multiple names based on original Pokemon names
    const baseUrl = url.origin;
    const originalNames = await getOriginalPokemonPool(baseUrl);
    
    // Get a random sample of original names
    const shuffled = [...originalNames].sort(() => 0.5 - Math.random());
    const sampleNames = shuffled.slice(0, count);
    
    const uniqueNames = await generateUniquePokemonNames(sampleNames);
    
    const results = sampleNames.map((original, index) => ({
      inspiration: original,
      generated: uniqueNames[index] || `${original}prime`
    }));
    
    return NextResponse.json({
      results,
      count: results.length,
      success: true
    });
    
  } catch (error) {
    console.error('Unique name generation error:', error);
    return NextResponse.json({ 
      error: 'Failed to generate unique names',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { inspirations } = body;
    
    if (!Array.isArray(inspirations)) {
      return NextResponse.json({ 
        error: 'Invalid request body. Expected { inspirations: string[] }' 
      }, { status: 400 });
    }
    
    if (inspirations.length > 100) {
      return NextResponse.json({ 
        error: 'Too many inspirations. Maximum 100 allowed.' 
      }, { status: 400 });
    }
    
    const uniqueNames = await generateUniquePokemonNames(inspirations);
    
    const results = inspirations.map((inspiration, index) => ({
      inspiration,
      generated: uniqueNames[index] || `${inspiration}prime`
    }));
    
    return NextResponse.json({
      results,
      count: results.length,
      success: true
    });
    
  } catch (error) {
    console.error('Unique name generation error:', error);
    return NextResponse.json({ 
      error: 'Failed to generate unique names',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
