import { NextRequest, NextResponse } from 'next/server';
import { userQueries } from '../../../../../src/db/queries';
import { dbUtils } from '../../../../../src/db/utils';

export async function GET(_request: NextRequest, context: { params: Promise<{ username: string }> }) {
  try {
    dbUtils.validateEnv();
    const { username: rawUsername } = await context.params;
    if (!rawUsername || typeof rawUsername !== 'string') {
      return NextResponse.json({ success: false, error: 'Username is required' }, { status: 400 });
    }

    // Decode the username to handle URL-encoded usernames (e.g., "Bozo%20Egg" -> "Bozo Egg")
    const username = decodeURIComponent(rawUsername);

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


