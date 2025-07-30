import { NextRequest, NextResponse } from 'next/server';
import { cardQueries } from '../../../src/db/queries';
import { dbUtils } from '../../../src/db/utils';
import type { CreateCardRequest, CardFilters } from '../../../src/db/types';

export async function GET(request: NextRequest) {
  try {
    // Validate database connection
    dbUtils.validateEnv();

    const { searchParams } = new URL(request.url);
    const isPublic = searchParams.get('isPublic');
    const userId = searchParams.get('userId');
    const limit = searchParams.get('limit') || '50';
    const offset = searchParams.get('offset') || '0';
    const search = searchParams.get('search');

    let cards;

    // Handle search
    if (search) {
      cards = await cardQueries.searchByName(search, isPublic !== 'false');
    } else {
      // Handle filters
      const filters: CardFilters = {
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10),
      };

      if (isPublic !== null) {
        filters.isPublic = isPublic === 'true';
      }

      if (userId) {
        filters.userId = userId;
      }

      cards = await cardQueries.getAll(filters);
    }

    return NextResponse.json({
      success: true,
      data: cards,
      count: cards.length,
    });
  } catch (error) {
    console.error('Error fetching cards:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch cards',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Validate database connection
    dbUtils.validateEnv();

    const cardData: CreateCardRequest = await request.json();

    // Basic validation
    if (!cardData.name || !cardData.type || !cardData.supertype) {
      return NextResponse.json(
        {
          error: 'Missing required fields',
          required: ['name', 'type', 'supertype'],
        },
        { status: 400 }
      );
    }

    // Sanitize string inputs
    cardData.name = dbUtils.sanitizeString(cardData.name);
    if (cardData.description) {
      cardData.description = dbUtils.sanitizeString(cardData.description, 1000);
    }

    const newCard = await cardQueries.create(cardData as any);

    return NextResponse.json(
      {
        success: true,
        data: newCard,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating card:', error);
    return NextResponse.json(
      {
        error: 'Failed to create card',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}