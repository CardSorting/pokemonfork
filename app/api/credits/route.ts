import { NextResponse } from 'next/server';
import { stackServerApp } from '../../../stack';
import { db } from '../../../src/db';
import { users } from '../../../src/db/schema/users';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export async function GET() {
  try {
    const currentUser = await stackServerApp.getUser();
    if (!currentUser) {
      return NextResponse.json({ credits: null }, { status: 200 });
    }
    const row = await db
      .select({ credits: users.credits })
      .from(users)
      .where(eq(users.userId, currentUser.id))
      .limit(1);
    const credits = row[0]?.credits ?? 0;
    return NextResponse.json({ credits });
  } catch (e) {
    console.error('[credits] GET error', e);
    return NextResponse.json({ credits: null }, { status: 200 });
  }
}


