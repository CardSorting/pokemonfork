import { db } from '../db';
import { creditTransactions } from '../db/schema/credit-transactions';
import { userQueries } from '../db/queries';
import { sql } from 'drizzle-orm';
import { WELCOME_CREDITS } from '../constants';
import { notificationService } from './notification-service';
import type { NewUser, User } from '../db/schema/users';

interface UserCreationResult {
  user: User;
  isNewUser: boolean;
  creditsAwarded?: number;
}

export const userService = {
  /**
   * Gracefully ensures a user exists in the local database with welcome credits
   * This is the main entry point for user creation/upsert with welcome credits
   */
  ensureUserExists: async (userData: NewUser): Promise<UserCreationResult> => {
    try {
      // First try the optimized atomic operation
      const result = await userService.atomicUpsertWithWelcomeCredits(userData);
      return result;
    } catch (error) {
      console.warn(
        '[userService.ensureUserExists] Atomic operation failed, falling back to safe method:',
        error,
      );

      // Fallback: Check if user exists first, then create if needed
      return await userService.safeUserCreation(userData);
    }
  },

  /**
   * Atomic upsert with welcome credits - preferred method
   */
  atomicUpsertWithWelcomeCredits: async (
    userData: NewUser,
  ): Promise<UserCreationResult> => {
    // Ensure undefined values are converted to null for SQL
    const email = userData.email ?? null;
    const username = userData.username ?? null;

    // First check if email exists with different user_id to avoid conflict
    if (email) {
      const existingUserByEmail = await userQueries.getByEmail(email);
      if (
        existingUserByEmail &&
        existingUserByEmail.userId !== userData.userId
      ) {
        // Email exists with different user_id, just return existing user
        console.log(
          `[userService.atomicUpsert] Email ${email} exists with different user_id. Using existing user.`,
        );
        return {
          user: existingUserByEmail,
          isNewUser: false,
        };
      }
    }

    const result = await db.execute(sql`
      WITH user_upsert AS (
        INSERT INTO users (user_id, email, username, credits, created_at, updated_at, is_active)
        VALUES (${userData.userId}, ${email}, ${username}, ${WELCOME_CREDITS}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, true)
        ON CONFLICT (user_id) DO UPDATE SET
          email = CASE WHEN EXCLUDED.email IS NOT NULL THEN EXCLUDED.email ELSE users.email END,
          username = CASE WHEN EXCLUDED.username IS NOT NULL THEN EXCLUDED.username ELSE users.username END,
          updated_at = CURRENT_TIMESTAMP
        RETURNING *, (xmax = 0) AS was_inserted
      ),
      welcome_credit_tx AS (
        INSERT INTO credit_transactions (user_id, delta, reason, created_at)
        SELECT user_id, ${WELCOME_CREDITS}, 'welcome_bonus', CURRENT_TIMESTAMP
        FROM user_upsert
        WHERE was_inserted = true
        RETURNING 1
      )
      SELECT 
        id, user_id, email, username, credits, created_at, updated_at, is_active,
        was_inserted
      FROM user_upsert;
    `);

    const row = result?.rows?.[0];
    if (!row) {
      throw new Error('Failed to upsert user');
    }

    const user: User = {
      id: Number(row.id),
      userId: String(row.user_id),
      email: row.email ? String(row.email) : null,
      username: row.username ? String(row.username) : null,
      credits: Number(row.credits),
      createdAt: row.created_at ? new Date(String(row.created_at)) : null,
      updatedAt: row.updated_at ? new Date(String(row.updated_at)) : null,
      isActive: Boolean(row.is_active),
    };

    const isNewUser = Boolean(row.was_inserted);

    // Create welcome notification for new users
    if (isNewUser) {
      notificationService.createWelcomeNotification(
        userData.userId,
        WELCOME_CREDITS,
        {
          logToConsole: true,
        },
      );
    }

    return {
      user,
      isNewUser,
      creditsAwarded: isNewUser ? WELCOME_CREDITS : undefined,
    };
  },

  /**
   * Safe fallback method - checks first, then creates if needed
   */
  safeUserCreation: async (userData: NewUser): Promise<UserCreationResult> => {
    // Check if user already exists by user_id
    const existingUser = await userQueries.getByUserId(userData.userId);

    if (existingUser) {
      // User exists, just update non-critical fields
      const updatedUser = await userQueries.update(userData.userId, {
        email: userData.email,
        username: userData.username,
      });

      return {
        user: updatedUser || existingUser,
        isNewUser: false,
      };
    }

    // Also check if user exists by email (in case of user_id mismatch)
    if (userData.email) {
      const existingUserByEmail = await userQueries.getByEmail(userData.email);
      if (existingUserByEmail) {
        // User exists with same email but different user_id
        // Don't update user_id due to foreign key constraints - just return existing user
        console.log(
          `[userService] User exists with email ${userData.email} but different user_id. Using existing user_id ${existingUserByEmail.userId} instead of ${userData.userId}`,
        );

        // Just update the username if provided
        if (
          userData.username &&
          userData.username !== existingUserByEmail.username
        ) {
          const updatedUser = await userQueries.update(
            existingUserByEmail.userId,
            {
              username: userData.username,
            },
          );
          if (updatedUser) {
            return {
              user: updatedUser,
              isNewUser: false,
            };
          }
        }

        return {
          user: existingUserByEmail,
          isNewUser: false,
        };
      }
    }

    // User doesn't exist, create with welcome credits
    try {
      // Create user with welcome credits
      const newUserData = {
        userId: userData.userId,
        email: userData.email,
        username: userData.username,
        credits: WELCOME_CREDITS,
      };

      const newUser = await userQueries.create(newUserData);

      // Record welcome credit transaction
      await db.insert(creditTransactions).values({
        userId: userData.userId,
        delta: WELCOME_CREDITS,
        reason: 'welcome_bonus',
      });

      notificationService.createWelcomeNotification(
        userData.userId,
        WELCOME_CREDITS,
        {
          logToConsole: true,
        },
      );

      return {
        user: newUser,
        isNewUser: true,
        creditsAwarded: WELCOME_CREDITS,
      };
    } catch (error) {
      console.error('[userService] Failed to create new user:', error);

      // Last resort: create user with default credits (0)
      const basicUserData = {
        userId: userData.userId,
        email: userData.email,
        username: userData.username,
        // Don't set credits, let database default to 0
      };
      const basicUser = await userQueries.create(basicUserData);

      return {
        user: basicUser,
        isNewUser: true,
        creditsAwarded: 0,
      };
    }
  },

  /**
   * Get user with graceful error handling
   */
  getUserSafely: async (userId: string): Promise<User | null> => {
    try {
      return await userQueries.getByUserId(userId);
    } catch (error) {
      console.error('[userService] Failed to get user:', error);
      return null;
    }
  },

  /**
   * Get user credits with fallback
   */
  getUserCredits: async (userId: string): Promise<number> => {
    try {
      const user = await userService.getUserSafely(userId);
      return user?.credits ?? 0;
    } catch (error) {
      console.error('[userService] Failed to get user credits:', error);
      return 0;
    }
  },
};
