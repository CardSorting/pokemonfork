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

export async function GET(request: NextRequest) {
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

    const templates = await AdminPackService.getTemplates();
    return NextResponse.json({ templates });
  } catch (error) {
    console.error('[Admin Packs] GET templates error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch templates' },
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
    const {
      name,
      description,
      cardCount,
      rarityDistribution,
      packType,
      themeConfig,
    } = body;

    if (!name || !cardCount || !rarityDistribution) {
      return NextResponse.json(
        {
          error: 'Missing required fields: name, cardCount, rarityDistribution',
        },
        { status: 400 },
      );
    }

    if (cardCount < 1 || cardCount > 6) {
      return NextResponse.json(
        {
          error: 'Card count must be between 1 and 6',
        },
        { status: 400 },
      );
    }

    const result = await AdminPackService.createTemplate(session.user.id, {
      name,
      description,
      cardCount,
      rarityDistribution,
      packType,
      themeConfig,
    });

    if (result.success) {
      return NextResponse.json({
        message: 'Template created successfully',
        templateId: result.templateId,
      });
    } else {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
  } catch (error) {
    console.error('[Admin Packs] POST template error:', error);
    return NextResponse.json(
      { error: 'Failed to create template' },
      { status: 500 },
    );
  }
}
