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

    const categories = await AdminPackService.getCategories();
    return NextResponse.json({ categories });
  } catch (error) {
    console.error('[Admin Pack Categories] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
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
    const { name, description, color } = body;

    if (!name) {
      return NextResponse.json(
        {
          error: 'Missing required field: name',
        },
        { status: 400 },
      );
    }

    const result = await AdminPackService.createCategory(session.user.id, {
      name,
      description,
      color,
    });

    if (result.success) {
      return NextResponse.json({
        message: 'Category created successfully',
        categoryId: result.categoryId,
      });
    } else {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
  } catch (error) {
    console.error('[Admin Pack Categories] POST error:', error);
    return NextResponse.json(
      { error: 'Failed to create category' },
      { status: 500 },
    );
  }
}
