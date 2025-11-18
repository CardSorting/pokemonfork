import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../../../auth';
import { AdminPackService } from '../../../../../src/features/admin-packs/service';

export const dynamic = 'force-dynamic';

// Check if user is admin using same logic as admin layout
async function isAdmin(user: any): Promise<boolean> {
  return (
    user?.email === process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
    user?.id === process.env.NEXT_PUBLIC_ADMIN_USER_ID
  );
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!(await isAdmin(session.user))) {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 },
      );
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'userId parameter required' },
        { status: 400 },
      );
    }

    const cards = await AdminPackService.getUserCards(userId);
    return NextResponse.json({ cards, userId });
  } catch (error) {
    console.error('[Admin Packs] GET user-cards error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user cards' },
      { status: 500 },
    );
  }
}
