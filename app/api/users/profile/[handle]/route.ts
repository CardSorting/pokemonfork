import { NextRequest, NextResponse } from 'next/server';
import { userQueries } from '../../../../../src/db/queries';
import { dbUtils } from '../../../../../src/db/utils';

// Flexible lookup: treat handle as username first, otherwise as userId
export async function GET(_request: NextRequest, context: { params: Promise<{ handle: string }> }) {
  try {
    dbUtils.validateEnv();
    const { handle } = await context.params;
    if (!handle || typeof handle !== 'string') {
      return NextResponse.json({ success: false, error: 'Handle is required' }, { status: 400 });
    }

    let user = await userQueries.getByUsername(handle);
    if (!user) {
      user = await userQueries.getByUserId(handle);
    }

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        userId: user.userId,
        username: user.username || null,
        createdAt: user.createdAt ?? null,
      },
    });
  } catch (error) {
    console.error('Error fetching profile by handle:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch user' }, { status: 500 });
  }
}


