import { NextResponse } from 'next/server';
import { auth } from '@auth';
import { ImageGenerationQueries } from '@db/queries/image-generation';

// GET /api/image-generation/history - Get user's complete generation history
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const history = await ImageGenerationQueries.getUserGenerationHistory(session.user.id);

    return NextResponse.json({
      success: true,
      ...history,
    });
  } catch (error) {
    console.error('Error fetching generation history:', error);
    return NextResponse.json(
      { error: 'Failed to fetch generation history' },
      { status: 500 }
    );
  }
}