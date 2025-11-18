import { NextResponse } from 'next/server';
import { db } from '../../../../../src/db';
import { marketplaceListings } from '../../../../../src/db/schema/marketplace';
import { eq } from 'drizzle-orm';
import { requireAdmin } from '../../../../../src/utils/adminAuth';

export const GET = async (
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) => {
  try {
    await requireAdmin();
  } catch (error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: idParam } = await params;
  const id = parseInt(idParam);

  try {
    const listing = await db
      .select()
      .from(marketplaceListings)
      .where(eq(marketplaceListings.id, id));

    if (listing.length === 0) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    return NextResponse.json(listing[0]);
  } catch (error) {
    console.error('Failed to fetch listing:', error);
    return NextResponse.json(
      { error: 'Failed to fetch listing' },
      { status: 500 },
    );
  }
};

export const PATCH = async (
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) => {
  try {
    await requireAdmin();
  } catch (error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: idParam } = await params;
  const id = parseInt(idParam);
  const { status } = await req.json();

  try {
    const updatedListing = await db
      .update(marketplaceListings)
      .set({ status })
      .where(eq(marketplaceListings.id, id))
      .returning();

    return NextResponse.json(updatedListing[0]);
  } catch (error) {
    console.error('Failed to update listing:', error);
    return NextResponse.json(
      { error: 'Failed to update listing' },
      { status: 500 },
    );
  }
};

export const DELETE = async (
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) => {
  try {
    await requireAdmin();
  } catch (error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: idParam } = await params;
  const id = parseInt(idParam);

  try {
    await db.delete(marketplaceListings).where(eq(marketplaceListings.id, id));
    return NextResponse.json({ message: 'Listing deleted successfully' });
  } catch (error) {
    console.error('Failed to delete listing:', error);
    return NextResponse.json(
      { error: 'Failed to delete listing' },
      { status: 500 },
    );
  }
};
