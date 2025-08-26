import { NextRequest, NextResponse } from 'next/server';
import { cardQueries } from '../../../src/db/queries';
import { dbUtils } from '../../../src/db/utils';
import { auth } from '../../../auth';
import type { CreateCardRequest, CardFilters } from '../../../src/db/types';

function stringifyUnknownError(error: unknown): string {
  try {
    if (!error) return '';
    if (typeof error === 'string') return error;
    if (error instanceof Error) {
      const cause = (error as any).cause;
      const causeMsg = cause?.message || '';
      return [error.message, causeMsg].filter(Boolean).join(' | ');
    }
    return JSON.stringify(error);
  } catch {
    return '' + error;
  }
}

function isQuotaExceededError(error: unknown): boolean {
  const blob = stringifyUnknownError(error).toLowerCase();
  if (!blob) return false;
  return (
    blob.includes('exceeded the data transfer quota') ||
    blob.includes('quota') && blob.includes('neon')
  );
}

export async function GET(request: NextRequest) {
  try {
    // Validate database connection
    dbUtils.validateEnv();
    // Opportunistically ensure the indexes used by this endpoint exist
    // This is safe and fast due to IF NOT EXISTS and runs only once per process
    await dbUtils.ensurePerformanceIndexes();

    const { searchParams } = new URL(request.url);
    const isPublic = searchParams.get('isPublic');
    const userId = searchParams.get('userId');
    const limit = searchParams.get('limit') || '20';
    const offset = searchParams.get('offset') || '0';
    const search = searchParams.get('search');
    const excludeCustom = searchParams.get('excludeCustom');
    // Default to summary to reduce payload unless explicitly requested
    const view = (searchParams.get('view') || 'summary').toLowerCase();

    // Get current user for authentication checks
    const session = await auth();
    const currentUser = session?.user;
    const isOwnerRequest = currentUser && userId === currentUser.id;

    let cards;

    // Handle search
    if (search) {
      const safeLimit = Math.max(1, Math.min(50, parseInt(limit, 10) || 20));
      const safeOffset = Math.max(0, parseInt(offset, 10) || 0);
      
      // For owner requests, allow searching both public and private cards
      const searchPublicOnly = isOwnerRequest ? false : isPublic !== 'false';
      
      cards =
        view === 'summary'
          ? await cardQueries.searchByNameSummary(search, searchPublicOnly, safeLimit, safeOffset)
          : await cardQueries.searchByName(search, searchPublicOnly, safeLimit, safeOffset);
    } else {
      // Handle filters
      const filters: CardFilters = {
        limit: Math.max(1, Math.min(50, parseInt(limit, 10) || 20)),
        offset: Math.max(0, parseInt(offset, 10) || 0),
        excludeCustom: excludeCustom === 'true',
      };

      // For owner requests, include private cards unless explicitly excluded
      if (isPublic !== null && !isOwnerRequest) {
        filters.isPublic = isPublic === 'true';
      } else if (isPublic !== null && isOwnerRequest) {
        // Owner can explicitly filter by public/private
        filters.isPublic = isPublic === 'true';
      }
      // If isPublic is null and it's an owner request, include both public and private

      if (userId) {
        filters.userId = userId;
      }

      cards = view === 'summary'
        ? await cardQueries.getAllSummary(filters)
        : await cardQueries.getAll(filters);
    }

    const isUserScoped = Boolean(userId);
    const explicitlyPublic = isPublic === 'true';
    const explicitlyPrivate = isPublic === 'false';
    
    // Disable caching for user-specific requests to ensure fresh data after pack openings
    const cacheHeader = !isUserScoped && explicitlyPublic
      ? 'public, max-age=300, s-maxage=600, stale-while-revalidate=1200'
      : 'no-store';

    return NextResponse.json(
      {
        success: true,
        data: cards,
        count: cards.length,
      },
      {
        headers: {
          'Cache-Control': cacheHeader,
          'Vary': 'Accept-Encoding',
        },
      },
    );
  } catch (error) {
    console.error('Error fetching cards:', error);
    if (isQuotaExceededError(error)) {
      return NextResponse.json(
        {
          success: false,
          data: [],
          count: 0,
          error: 'Service temporarily unavailable',
          message:
            'Database quota exceeded. Please try again in a bit. Upgrading is in progress.',
          code: 'NEON_QUOTA_EXCEEDED',
        },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    return NextResponse.json(
      {
        success: false,
        data: [],
        count: 0,
        error: 'Failed to fetch cards',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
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