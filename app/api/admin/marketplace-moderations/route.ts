import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../../auth';
import { db } from '../../../../src/db';
import {
  marketplaceListings,
  claimedSpecialCards,
  users,
} from '../../../../src/db';
import { and, desc, eq, sql } from 'drizzle-orm';
import { notificationService } from '../../../../src/services/notification-service';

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
    const currentUser = session?.user;
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!(await isAdmin(currentUser))) {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 },
      );
    }

    const url = new URL(request.url);
    const status = url.searchParams.get('status') || 'pending'; // pending | approved | rejected
    const limit = Math.max(
      1,
      Math.min(100, parseInt(url.searchParams.get('limit') || '20', 10)),
    );
    const offset = Math.max(
      0,
      parseInt(url.searchParams.get('offset') || '0', 10),
    );

    // Get marketplace listings with moderation details
    const listings = await db
      .select({
        id: marketplaceListings.id,
        cardId: marketplaceListings.cardId,
        cardCategory: marketplaceListings.cardCategory,
        sellerUserId: marketplaceListings.sellerUserId,
        sellerUsername: users.username,
        priceCredits: marketplaceListings.priceCredits,
        status: marketplaceListings.status,
        moderationStatus: marketplaceListings.moderationStatus,
        moderationReason: marketplaceListings.moderationReason,
        moderatedBy: marketplaceListings.moderatedBy,
        moderatedAt: marketplaceListings.moderatedAt,
        createdAt: marketplaceListings.createdAt,
        // Special collection card details for ATC cards
        cardName: claimedSpecialCards.cardName,
        imageUrl: claimedSpecialCards.imageUrl,
        rarity: claimedSpecialCards.rarity,
        categoryName: claimedSpecialCards.categoryName,
      })
      .from(marketplaceListings)
      .innerJoin(users, eq(users.userId, marketplaceListings.sellerUserId))
      .leftJoin(
        claimedSpecialCards,
        and(
          eq(claimedSpecialCards.id, marketplaceListings.cardId),
          eq(marketplaceListings.cardCategory, 'special'),
        ),
      )
      .where(eq(marketplaceListings.moderationStatus, status))
      .orderBy(desc(marketplaceListings.createdAt))
      .limit(limit)
      .offset(offset);

    // Get total count for pagination
    const totalRows = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(marketplaceListings)
      .where(eq(marketplaceListings.moderationStatus, status));
    const total = totalRows?.[0]?.count ?? 0;

    return NextResponse.json({
      data: listings,
      total,
      limit,
      page: Math.floor(offset / limit) + 1,
      status,
    });
  } catch (error) {
    console.error('[Admin Marketplace Moderation] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch moderation queue' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const currentUser = session?.user;
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!(await isAdmin(currentUser))) {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 },
      );
    }

    const body = await request.json();
    const { listingId, action, reason } = body; // action: 'approve' | 'reject'

    if (!listingId || !action || !['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    if (action === 'reject' && !reason?.trim()) {
      return NextResponse.json(
        { error: 'Rejection reason is required' },
        { status: 400 },
      );
    }

    // Update the marketplace listing
    const moderationStatus = action === 'approve' ? 'approved' : 'rejected';
    const updateData: any = {
      moderationStatus,
      moderatedBy: currentUser.id!,
      moderatedAt: new Date(),
    };

    if (action === 'reject') {
      updateData.moderationReason = reason.trim();
    }

    const [updatedListing] = await db
      .update(marketplaceListings)
      .set(updateData)
      .where(eq(marketplaceListings.id, listingId))
      .returning();

    if (!updatedListing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    // Send notification to the seller about the moderation decision
    try {
      await notificationService.notifyMarketplaceModeration(
        updatedListing.sellerUserId,
        updatedListing.id,
        action === 'approve' ? 'approved' : 'rejected',
        undefined, // cardName - could be fetched if needed
        action === 'reject' ? reason.trim() : undefined,
      );
    } catch (notificationError) {
      console.error(
        'Failed to send moderation notification:',
        notificationError,
      );
      // Don't fail the entire request if notification fails
    }

    return NextResponse.json({
      success: true,
      data: updatedListing,
      message: `Listing ${
        action === 'approve' ? 'approved' : 'rejected'
      } successfully`,
    });
  } catch (error) {
    console.error('[Admin Marketplace Moderation] POST error:', error);
    return NextResponse.json(
      { error: 'Failed to moderate listing' },
      { status: 500 },
    );
  }
}
