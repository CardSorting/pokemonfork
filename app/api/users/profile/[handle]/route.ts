import { NextRequest, NextResponse } from 'next/server';
import { followQueries, userQueries } from '../../../../../src/db/queries';
import { dbUtils } from '../../../../../src/db/utils';
import { stackServerApp } from '../../../../../stack';
import { notificationService } from '../../../../../src/services/notification-service';

export const runtime = 'edge';

// Flexible lookup: treat handle as username first, otherwise as userId
export async function GET(_request: NextRequest, context: { params: Promise<{ handle: string }> }) {
  try {
    dbUtils.validateEnv();
    const { handle: rawHandle } = await context.params;
    if (!rawHandle || typeof rawHandle !== 'string') {
      return NextResponse.json({ success: false, error: 'Handle is required' }, { status: 400 });
    }

    // Decode the handle to handle URL-encoded usernames (e.g., "Bozo%20Egg" -> "Bozo Egg")
    const handle = decodeURIComponent(rawHandle);

    let user = await userQueries.getByUsername(handle);
    if (!user) {
      user = await userQueries.getByUserId(handle);
    }

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    // Get follow counts and whether current user follows
    let followers = 0;
    let following = 0;
    let isFollowing = false;
    try {
      const currentUser = await stackServerApp.getUser();
      const [counts, followingState] = await Promise.all([
        followQueries.counts(user.userId),
        currentUser ? followQueries.isFollowing(currentUser.id, user.userId) : Promise.resolve(false),
      ]);
      followers = counts.followers;
      following = counts.following;
      isFollowing = Boolean(followingState);
      const cacheHeader = currentUser ? 'private, max-age=30, stale-while-revalidate=120' : 'public, max-age=60, s-maxage=300, stale-while-revalidate=900';
      // Build a public avatar URL (derived, no PII): prefer username; fallback to userId
      const avatarUrl = `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(user.username || user.userId)}&backgroundType=gradientLinear&fontWeight=700`;

      return NextResponse.json(
        {
          success: true,
          data: {
            userId: user.userId,
            username: user.username || null,
            createdAt: user.createdAt ?? null,
            avatarUrl,
            followers,
            following,
            isFollowing,
          },
        },
        { headers: { 'Cache-Control': cacheHeader, 'Vary': currentUser ? 'Cookie' : 'Accept-Encoding' } },
      );
    } catch {}
    // Fallback when user state check fails: return public cacheable minimal info
    const avatarUrl = `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(user.username || user.userId)}&backgroundType=gradientLinear&fontWeight=700`;
    return NextResponse.json({
      success: true,
      data: {
        userId: user.userId,
        username: user.username || null,
        createdAt: user.createdAt ?? null,
        avatarUrl,
        followers,
        following,
        isFollowing,
      },
    }, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=900' } });
  } catch (error) {
    console.error('Error fetching profile by handle:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch user' }, { status: 500 });
  }
}


export async function POST(request: NextRequest, context: { params: Promise<{ handle: string }> }) {
  try {
    dbUtils.validateEnv();
    const currentUser = await stackServerApp.getUser();
    if (!currentUser) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    const { handle: rawHandle } = await context.params;
    const body = await request.json().catch(() => ({}));
    const action = (body?.action || '').toString();

    // Decode the handle to handle URL-encoded usernames (e.g., "Bozo%20Egg" -> "Bozo Egg")
    const handle = decodeURIComponent(rawHandle);

    let target = await userQueries.getByUsername(handle);
    if (!target) target = await userQueries.getByUserId(handle);
    if (!target) return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    if (target.userId === currentUser.id) return NextResponse.json({ success: false, error: 'Cannot follow yourself' }, { status: 400 });

    if (action === 'follow') {
      const followed = await followQueries.follow(currentUser.id, target.userId);
      
      // Create notification for the user being followed
      if (followed) {
        await notificationService.notifyNewFollower(
          target.userId,
          currentUser.id,
          currentUser.displayName || currentUser.primaryEmail || undefined
        );
      }
    } else if (action === 'unfollow') {
      await followQueries.unfollow(currentUser.id, target.userId);
    } else {
      return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
    }

    const counts = await followQueries.counts(target.userId);
    const isFollowing = await followQueries.isFollowing(currentUser.id, target.userId);
    return NextResponse.json({ success: true, data: { followers: counts.followers, following: counts.following, isFollowing } });
  } catch (error) {
    console.error('Error updating follow state:', error);
    return NextResponse.json({ success: false, error: 'Failed to update follow state' }, { status: 500 });
  }
}


