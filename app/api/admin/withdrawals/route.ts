import { NextRequest, NextResponse } from 'next/server';
import { stackServerApp } from '../../../../stack';
import { db } from '../../../../src/db';
import { withdrawalRequests } from '../../../../src/db/schema';
import { desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const currentUser = await stackServerApp.getUser();
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin (implement your own admin check logic)
    const isAdmin = currentUser.primaryEmail === process.env.ADMIN_EMAIL || currentUser.id === process.env.ADMIN_USER_ID;
    if (!isAdmin) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const withdrawals = await db
      .select()
      .from(withdrawalRequests)
      .orderBy(desc(withdrawalRequests.requestedAt))
      .limit(100);

    return NextResponse.json({ withdrawals });
  } catch (error) {
    console.error('Error fetching withdrawals:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
