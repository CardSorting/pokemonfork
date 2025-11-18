import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../../../auth';
import { CommunityPackService } from '../../../../../src/features/admin-packs/service';

export const dynamic = 'force-dynamic';

// Check if user is admin using same logic as admin layout
async function isAdmin(user: {
  email?: string | null;
  id?: string;
}): Promise<boolean> {
  return (
    user?.email === process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
    user?.id === process.env.NEXT_PUBLIC_ADMIN_USER_ID
  );
}

export async function GET(_request: NextRequest) {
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

    const pools = await CommunityPackService.getCardPools();
    return NextResponse.json({ pools });
  } catch (error) {
    console.error('[Admin Packs] GET pools error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pools' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const { name } = body;

    if (!name) {
      return NextResponse.json(
        { error: 'Pool name is required' },
        { status: 400 },
      );
    }

    // Pool creation is not implemented in CommunityPackService yet
    // For now, return not implemented
    return NextResponse.json(
      { error: 'Pool creation not yet implemented' },
      { status: 501 },
    );
  } catch (error) {
    console.error('[Admin Packs] POST pool error:', error);
    return NextResponse.json(
      { error: 'Failed to create pool' },
      { status: 500 },
    );
  }
}
