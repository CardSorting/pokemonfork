import { NextRequest, NextResponse } from 'next/server';
import { cardQueries } from '../../../../src/db/queries';
import { dbUtils } from '../../../../src/db/utils';
import type { UpdateCardRequest } from '../../../../src/db/types';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Validate database connection
    dbUtils.validateEnv();

    const { id } = await params;
    const cardId = parseInt(id, 10);
    if (Number.isNaN(cardId)) {
      return NextResponse.json(
        { error: 'Card ID must be a number' },
        { status: 400 }
      );
    }

    const card = await cardQueries.getById(cardId);

    if (!card) {
      return NextResponse.json({ error: 'Card not found' }, { status: 404 });
    }

    return NextResponse.json(
      {
        success: true,
        data: card,
      },
      { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=120, stale-while-revalidate=300', 'Vary': 'Accept-Encoding' } },
    );
  } catch (error) {
    console.error('Error fetching card:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch card',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Validate database connection
    dbUtils.validateEnv();

    const { id } = await params;
    const cardId = parseInt(id, 10);
    if (Number.isNaN(cardId)) {
      return NextResponse.json(
        { error: 'Card ID must be a number' },
        { status: 400 }
      );
    }

    const updateData: Partial<UpdateCardRequest> = await request.json();

    // Remove id from update data if present
    delete updateData.id;

    // Sanitize string inputs
    if (updateData.name) {
      updateData.name = dbUtils.sanitizeString(updateData.name);
    }
    if (updateData.description) {
      updateData.description = dbUtils.sanitizeString(
        updateData.description,
        1000
      );
    }

    // If updating imageData, merge with existing to preserve generated images array
    if (updateData.imageData) {
      const existing = await cardQueries.getById(cardId);
      if (existing && typeof existing.imageData === 'object' && existing.imageData !== null) {
        const existingImageData = existing.imageData as any;
        const incomingImageData = updateData.imageData as any;
        updateData.imageData = {
          ...existingImageData,
          ...incomingImageData,
          generated: incomingImageData.generated ?? existingImageData.generated,
        } as any;
      }
    }

    const updatedCard = await cardQueries.update(cardId, updateData as any);

    if (!updatedCard) {
      return NextResponse.json({ error: 'Card not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: updatedCard,
    });
  } catch (error) {
    console.error('Error updating card:', error);
    return NextResponse.json(
      {
        error: 'Failed to update card',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Validate database connection
    dbUtils.validateEnv();

    const { id } = await params;
    const cardId = parseInt(id, 10);
    if (Number.isNaN(cardId)) {
      return NextResponse.json(
        { error: 'Card ID must be a number' },
        { status: 400 }
      );
    }

    const deleted = await cardQueries.delete(cardId);

    if (!deleted) {
      return NextResponse.json({ error: 'Card not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Card deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting card:', error);
    return NextResponse.json(
      {
        error: 'Failed to delete card',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}