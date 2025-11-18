import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '../../../src/db';
import { collections } from '../../../src/db/schema';
import { auth } from '../../../auth';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // Filter by collection type

    const whereConditions = type
      ? and(eq(collections.userId, session.user.id), eq(collections.type, type))
      : eq(collections.userId, session.user.id);

    const userCollections = await db
      .select()
      .from(collections)
      .where(whereConditions)
      .orderBy(collections.updatedAt);

    return NextResponse.json({
      success: true,
      collections: userCollections,
    });
  } catch (error) {
    console.error('Collections fetch error:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch collections',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 },
      );
    }

    const body = await request.json();
    const {
      name,
      description,
      type = 'user_created',
      tags,
      isPrivate = true,
    } = body;

    if (!name?.trim()) {
      return NextResponse.json(
        { error: 'Collection name is required' },
        { status: 400 },
      );
    }

    const newCollection = await db
      .insert(collections)
      .values({
        name: name.trim(),
        description: description?.trim(),
        type,
        userId: session.user.id,
        tags,
        isPrivate,
      })
      .returning();

    return NextResponse.json({
      success: true,
      collection: newCollection[0],
    });
  } catch (error) {
    console.error('Collection creation error:', error);
    return NextResponse.json(
      {
        error: 'Failed to create collection',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 },
    );
  }
}
