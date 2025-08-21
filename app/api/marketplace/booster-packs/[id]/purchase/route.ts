import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@auth';
import { db } from '@db';
import { 
  customBoosterPackListings, 
  customBoosterPacks,
  customBoosterPackPurchases,
  users,
  creditTransactions
} from '@db/schema';
import { CustomBoosterService } from '@services/CustomBoosterService';
import { eq, and, sql } from 'drizzle-orm';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const listingId = parseInt(params.id);
    if (isNaN(listingId)) {
      return NextResponse.json({ error: 'Invalid listing ID' }, { status: 400 });
    }

    const body = await request.json();
    const { quantity = 1 } = body;

    if (quantity < 1 || quantity > 10) {
      return NextResponse.json({ 
        error: 'Quantity must be between 1 and 10' 
      }, { status: 400 });
    }

    // Start a transaction
    return await db.transaction(async (tx) => {
      // Get the listing details
      const [listing] = await tx
        .select({
          id: customBoosterPackListings.id,
          packId: customBoosterPackListings.packId,
          name: customBoosterPacks.name,
          packsAvailable: customBoosterPackListings.packsAvailable,
          priceCredits: customBoosterPackListings.priceCredits,
          priceUsd: customBoosterPackListings.priceUsd,
          sellerUserId: customBoosterPackListings.sellerUserId,
        })
        .from(customBoosterPackListings)
        .innerJoin(customBoosterPacks, eq(customBoosterPackListings.packId, customBoosterPacks.id))
        .where(
          and(
            eq(customBoosterPackListings.id, listingId),
            eq(customBoosterPackListings.status, 'active'),
            eq(customBoosterPacks.isActive, true)
          )
        );

      if (!listing) {
        throw new Error('Booster pack not found or no longer available');
      }

      if (listing.sellerUserId === session.user.id) {
        throw new Error('Cannot purchase your own booster pack');
      }

      if (listing.packsAvailable < quantity) {
        throw new Error('Not enough packs available');
      }

      // Get user's current credits
      const [buyer] = await tx
        .select({ credits: users.credits })
        .from(users)
        .where(eq(users.userId, session.user.id));

      if (!buyer) {
        throw new Error('User not found');
      }

      const totalCost = listing.priceCredits * quantity;
      if (buyer.credits < totalCost) {
        return NextResponse.json({
          error: `Insufficient credits. ${totalCost} credits required for purchase.`,
          required: totalCost,
          available: buyer.credits
        }, { status: 402 });
      }

      // Update user credits
      await tx
        .update(users)
        .set({ 
          credits: sql`${users.credits} - ${totalCost}`,
          updatedAt: sql`NOW()`
        })
        .where(eq(users.userId, session.user.id));

      // Update seller credits
      await tx
        .update(users)
        .set({ 
          credits: sql`${users.credits} + ${totalCost}`,
          updatedAt: sql`NOW()`
        })
        .where(eq(users.userId, listing.sellerUserId));

      // Record the purchase
      const [purchase] = await tx
        .insert(customBoosterPackPurchases)
        .values({
          listingId: listing.id,
          buyerUserId: session.user.id,
          packsPurchased: quantity,
          totalPriceCredits: totalCost,
          totalPriceUsd: (parseFloat(listing.priceUsd) * quantity).toFixed(2)
        })
        .returning();

      // Update pack availability
      await tx
        .update(customBoosterPackListings)
        .set({
          packsAvailable: sql`${customBoosterPackListings.packsAvailable} - ${quantity}`,
          updatedAt: sql`NOW()`
        })
        .where(eq(customBoosterPackListings.id, listingId));

      // Mark as sold out if no packs remain
      await tx
        .update(customBoosterPackListings)
        .set({ 
          status: 'sold_out',
          updatedAt: sql`NOW()`
        })
        .where(
          and(
            eq(customBoosterPackListings.id, listingId),
            sql`${customBoosterPackListings.packsAvailable} = 0`
          )
        );

      // Record credit transactions for audit trail
      await tx.insert(creditTransactions).values([
        {
          userId: session.user.id,
          amount: -totalCost,
          type: 'purchase',
          description: `Purchased ${quantity}x ${listing.name} booster pack(s)`,
          relatedId: purchase.id.toString(),
          relatedType: 'booster_pack_purchase'
        },
        {
          userId: listing.sellerUserId,
          amount: totalCost,
          type: 'sale',
          description: `Sold ${quantity}x ${listing.name} booster pack(s)`,
          relatedId: purchase.id.toString(),
          relatedType: 'booster_pack_sale'
        }
      ]);

      // Create booster opening job(s) for the purchased pack(s)
      const baseUrl = request.nextUrl.origin;
      const { jobId, success } = await CustomBoosterService.addCustomPackOpeningJob(
        session.user.id,
        listing.packId,
        quantity,
        purchase.id,
        baseUrl
      );

      if (!success) {
        console.warn(`Failed to create booster opening job for purchase ${purchase.id}`);
      }
      
      return NextResponse.json({
        purchaseId: purchase.id,
        packName: listing.name,
        quantity,
        totalCost,
        jobId: success ? jobId : null,
        message: 'Purchase successful! Your booster pack is being prepared for opening.',
      });
    });

  } catch (error) {
    console.error('Error purchasing booster pack:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Purchase failed' },
      { status: 500 }
    );
  }
}