import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@auth';
import { ImageGenerationQueries } from '@db/queries/image-generation';

// GET /api/image-generation/sessions - Get user's generation sessions
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get('limit') || '20');
    const offset = parseInt(url.searchParams.get('offset') || '0');

    const sessions = await ImageGenerationQueries.getUserSessions(
      session.user.id,
      limit,
      offset
    );

    // Get image count for each session
    const sessionsWithStats = await Promise.all(
      sessions.map(async (sessionData) => {
        const sessionImages = await ImageGenerationQueries.getSessionImages(sessionData.id);
        return {
          ...sessionData,
          imageCount: sessionImages.length,
        };
      })
    );

    return NextResponse.json({
      success: true,
      sessions: sessionsWithStats,
    });
  } catch (error) {
    console.error('Error fetching sessions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch sessions' },
      { status: 500 }
    );
  }
}