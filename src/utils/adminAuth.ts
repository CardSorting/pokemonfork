import { auth } from '../../auth';
import { db } from '../db';
import { users } from '../db/schema';
import { eq } from 'drizzle-orm';

/**
 * Check if a user is an admin based on their user ID or email
 * Uses environment variables ADMIN_USER_ID and ADMIN_EMAIL
 */
export async function isAdmin(userId: string): Promise<boolean> {
  try {
    if (!userId) {
      return false;
    }

    const adminUserId = process.env.ADMIN_USER_ID;
    if (adminUserId) {
      const isAdminUser = userId === adminUserId;
      if (isAdminUser) {
        console.log(
          `[AdminAuth] Admin access verified via USER_ID for ${userId}`,
        );
      }
      return isAdminUser;
    }

    const adminEmail = process.env.ADMIN_EMAIL;
    if (adminEmail) {
      const [user] = await db
        .select({ email: users.email })
        .from(users)
        .where(eq(users.userId, userId))
        .limit(1);

      const isAdminEmail =
        user?.email?.toLowerCase() === adminEmail.toLowerCase();
      if (isAdminEmail) {
        console.log(
          `[AdminAuth] Admin access verified via EMAIL for ${userId}`,
        );
      }
      return isAdminEmail;
    }

    console.warn(
      '[AdminAuth] ADMIN_USER_ID or ADMIN_EMAIL environment variable not set',
    );
    return false;
  } catch (error) {
    console.error('[AdminAuth] Error checking admin status:', error);
    return false;
  }
}

/**
 * Middleware to check if current session user is admin
 * Returns the user if admin, otherwise throws an error
 */
export async function requireAdmin() {
  const session = await auth();
  const currentUser = session?.user;

  if (!currentUser?.id) {
    throw new Error('Authentication required');
  }

  const isUserAdmin = await isAdmin(currentUser.id);
  if (!isUserAdmin) {
    throw new Error('Admin access required');
  }

  return currentUser;
}

/**
 * Get current session and check admin status
 * Returns null if not authenticated or not admin
 */
export async function getAdminSession() {
  try {
    const session = await auth();
    const currentUser = session?.user;

    if (!currentUser?.id) {
      return null;
    }

    const isUserAdmin = await isAdmin(currentUser.id);
    if (!isUserAdmin) {
      return null;
    }

    return { user: currentUser, session };
  } catch (error) {
    console.error('Error getting admin session:', error);
    return null;
  }
}
