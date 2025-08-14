import { NextResponse } from 'next/server';
import { stackServerApp } from '../../../stack';
import { db } from '../../../src/db';
import { users } from '../../../src/db/schema/users';
import { eq } from 'drizzle-orm';
import { dbUtils } from '../../../src/db/utils';
import { userService } from '../../../src/services/user-service';
import { notificationService } from '../../../src/services/notification-service';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const runtime = 'edge';

export async function GET() {
  try {
    await dbUtils.ensurePerformanceIndexes();
    const currentUser = await stackServerApp.getUser();
    if (!currentUser) {
      return NextResponse.json(
        { credits: null },
        { status: 200, headers: { 'Cache-Control': 'private, max-age=30', 'Vary': 'Cookie' } }
      );
    }

    // Ensure user exists in local database with welcome credits if new
    let welcomeData: any = {};
    try {
      const email = (currentUser as any)?.email ?? (currentUser as any)?.primaryEmail ?? undefined;
      const username = (currentUser as any)?.username ?? (currentUser as any)?.displayName ?? undefined;
      
      const result = await userService.ensureUserExists({
        userId: currentUser.id,
        email,
        username,
      });

      // Add welcome data for new users
      if (result.isNewUser && result.creditsAwarded) {
        welcomeData = {
          isNewUser: true,
          welcomeMessage: notificationService.getWelcomeMessage(result.creditsAwarded),
          boosterInfo: notificationService.getBoosterUnlockMessage(result.creditsAwarded),
          onboardingTips: notificationService.getOnboardingTips(),
          creditsAwarded: result.creditsAwarded,
        };
      }
    } catch (e) {
      console.error('[credits] Failed to ensure user exists:', e);
      // Continue anyway to avoid breaking the credits check
    }

    const row = await db
      .select({ credits: users.credits })
      .from(users)
      .where(eq(users.userId, currentUser.id))
      .limit(1);
    const credits = row[0]?.credits ?? 0;
    return NextResponse.json(
      { 
        credits,
        ...welcomeData
      },
      { headers: { 'Cache-Control': 'private, max-age=15, stale-while-revalidate=60', 'Vary': 'Cookie' } }
    );
  } catch (e) {
    console.error('[credits] GET error', e);
    return NextResponse.json(
      { credits: null },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}


