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
    const { templateId, recipientUserId, cards } = body;

    if (!templateId || !recipientUserId || !cards || !Array.isArray(cards)) {
      return NextResponse.json(
        {
          error:
            'Missing required fields: templateId, recipientUserId, cards (array)',
        },
        { status: 400 },
      );
    }

    // Validate each card has required fields
    for (const [index, card] of cards.entries()) {
      if (!card.name || !card.imageUrl || !card.rarity) {
        return NextResponse.json(
          {
            error: `Card at index ${index} missing required fields: name, imageUrl, rarity`,
          },
          { status: 400 },
        );
      }
    }

    const result = await AdminPackService.createPack(session.user.id, {
      templateId,
      recipientUserId,
      cards,
    });

    if (result.success) {
      return NextResponse.json({
        message: 'Pack created successfully',
        packId: result.packId,
        cardsCreated: cards.length,
        recipientUserId,
      });
    } else {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
  } catch (error) {
    console.error('[Admin Packs] POST create error:', error);
    return NextResponse.json(
      { error: 'Failed to create pack' },
      { status: 500 },
    );
  }
}
