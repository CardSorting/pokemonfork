import { NextRequest, NextResponse } from 'next/server';
import { userQueries } from '../../../../../src/db/queries';
import { dbUtils } from '../../../../../src/db/utils';

export async function GET(_request: NextRequest, context: { params: Promise<{ username: string }> }) {
  try {
    dbUtils.validateEnv();
    const { username } = await context.params;
    if (!username || typeof username !== 'string') {
      return NextResponse.json({ success: false, error: 'Username is required' }, { status: 400 });
    }

    const user = await userQueries.getByUsername(username);
    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    // Only expose minimal public profile data
    return NextResponse.json({
      success: true,
      data: {
        userId: user.userId,
        username: user.username || username,
        createdAt: user.createdAt ?? null,
      },
    });
  } catch (error) {
    console.error('Error fetching user by username:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch user' }, { status: 500 });
  }
}


