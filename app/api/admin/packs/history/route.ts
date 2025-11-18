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
    const recipientUserId = searchParams.get('recipientUserId');
    const limit = parseInt(searchParams.get('limit') || '50');

    const history = await AdminPackService.getPackHistory(
      session.user.id, // adminUserId filter
      recipientUserId || undefined,
      Math.min(limit, 100), // Cap at 100
    );

    return NextResponse.json({ history });
  } catch (error) {
    console.error('[Admin Packs] GET history error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pack history' },
      { status: 500 },
    );
  }
}
