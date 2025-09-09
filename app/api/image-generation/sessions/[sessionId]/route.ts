import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@auth';
import { ImageGenerationQueries } from '@db/queries/image-generation';

// GET /api/image-generation/sessions/[sessionId] - Get specific session with images and messages
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const resolvedParams = await params;
    const sessionData = await ImageGenerationQueries.getSessionWithImagesAndMessages(
      resolvedParams.sessionId
    );

    if (!sessionData) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    // Verify session belongs to user
    if (sessionData.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      session: sessionData,
    });
  } catch (error) {
    console.error('Error fetching session:', error);
    return NextResponse.json(
      { error: 'Failed to fetch session' },
      { status: 500 }
    );
  }
}

// PATCH /api/image-generation/sessions/[sessionId] - Update session (e.g., title)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { title } = await request.json();

    const resolvedParams = await params;
    
    // Verify session belongs to user
    const sessionData = await ImageGenerationQueries.getSessionBySessionId(resolvedParams.sessionId);
    if (!sessionData || sessionData.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Session not found or access denied' },
        { status: 404 }
      );
    }

    if (title) {
      await ImageGenerationQueries.updateSessionTitle(resolvedParams.sessionId, title);
    }

    return NextResponse.json({
      success: true,
      message: 'Session updated successfully',
    });
  } catch (error) {
    console.error('Error updating session:', error);
    return NextResponse.json(
      { error: 'Failed to update session' },
      { status: 500 }
    );
  }
}