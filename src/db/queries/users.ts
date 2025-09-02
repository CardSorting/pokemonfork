import { eq, ilike } from 'drizzle-orm';
import { db } from '../index';
import { type NewUser, type User, users } from '../schema';
import { sql } from 'drizzle-orm';
import { WELCOME_CREDITS } from '../../constants';

// Reserved usernames that cannot be used
const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'root',
  'system',
  'api',
  'www',
  'mail',
  'ftp',
  'webmaster',
  'postmaster',
  'hostmaster',
  'abuse',
  'security',
  'support',
  'help',
  'info',
  'contact',
  'sales',
  'marketing',
  'billing',
  'legal',
  'privacy',
  'terms',
  'about',
  'blog',
  'news',
  'press',
  'media',
  'public',
  'private',
  'internal',
  'external',
  'static',
  'assets',
  'cdn',
  'cache',
  'backup',
  'test',
  'testing',
  'dev',
  'development',
  'staging',
  'prod',
  'production',
  'beta',
  'alpha',
  'demo',
  'null',
  'undefined',
  'void',
  'nil',
  'none',
  'empty',
  'blank',
  'anonymous',
  'guest',
  'user',
  'users',
  'account',
  'accounts',
  'profile',
  'profiles',
  'settings',
  'config',
  'configuration',
  'dashboard',
  'panel',
  'console',
  'control',
  'manage',
  'management',
  'gallery',
  'marketplace',
  'cards',
  'card',
  'create',
  'edit',
  'delete',
  'update',
  'upload',
  'download',
  'share',
  'export',
  'import',
  'search',
  'browse',
  'view',
  'show',
  'display',
  'list',
  'index',
  'home',
  'main',
  'welcome',
  'login',
  'logout',
  'signin',
  'signup',
  'register',
  'auth',
  'oauth',
  'callback',
  'verify',
  'confirm',
  'reset',
  'forgot',
  'password',
  'email',
  'phone',
  'mobile',
  'yugioh',
  'pokemon',
  'tcg',
  'card-game',
  'booster',
  'pack',
  'packs',
]);

// Check if username is reserved
const isReservedUsername = (username: string): boolean => {
  return RESERVED_USERNAMES.has(username.toLowerCase());
};

// Normalize username for comparison (lowercase, trim)
const normalizeUsername = (username: string): string => {
  return username.toLowerCase().trim();
};

export const userQueries = {
  // Create a new user
  create: async (userData: NewUser): Promise<User> => {
    // Use raw SQL to avoid Drizzle's default value issues
    const email = userData.email ?? null;
    const username = userData.username ?? null;
    const credits = userData.credits ?? 0;
    const isActive = userData.isActive ?? true;

    const result = await db.execute(sql`
      INSERT INTO users (user_id, email, username, credits, is_active)
      VALUES (${userData.userId}, ${email}, ${username}, ${credits}, ${isActive})
      RETURNING id, user_id, email, username, credits, created_at, updated_at, is_active
    `);

    const row = result?.rows?.[0];
    if (!row) {
      throw new Error('Failed to create user');
    }

    return {
      id: Number(row.id),
      userId: String(row.user_id),
      email: row.email ? String(row.email) : null,
      username: row.username ? String(row.username) : null,
      credits: Number(row.credits),
      createdAt: row.created_at ? new Date(String(row.created_at)) : null,
      updatedAt: row.updated_at ? new Date(String(row.updated_at)) : null,
      isActive: Boolean(row.is_active),
    };
  },

  // Get user by userId
  getByUserId: async (userId: string): Promise<User | null> => {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.userId, userId))
      .limit(1);
    return result[0] || null;
  },

  // Get user by username
  getByUsername: async (username: string): Promise<User | null> => {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1);
    return result[0] || null;
  },

  // Get user by email
  getByEmail: async (email: string): Promise<User | null> => {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    return result[0] || null;
  },

  // Update user
  update: async (
    userId: string,
    updates: Partial<NewUser>,
  ): Promise<User | null> => {
    // Build update query dynamically based on provided fields
    const updateData: Record<string, unknown> = {};

    if (updates.email !== undefined) {
      updateData.email = updates.email;
    }
    if (updates.username !== undefined) {
      updateData.username = updates.username;
    }
    if (updates.credits !== undefined) {
      updateData.credits = updates.credits;
    }
    if (updates.isActive !== undefined) {
      updateData.is_active = updates.isActive;
    }

    if (Object.keys(updateData).length === 0) {
      // No updates provided, just return existing user
      return await userQueries.getByUserId(userId);
    }

    // Always update the updated_at timestamp
    updateData.updated_at = sql`CURRENT_TIMESTAMP`;

    const result = await db
      .update(users)
      .set(updateData)
      .where(eq(users.userId, userId))
      .returning({
        id: users.id,
        userId: users.userId,
        email: users.email,
        username: users.username,
        credits: users.credits,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
        isActive: users.isActive,
      });

    const row = result[0];
    if (!row) return null;

    return {
      id: row.id,
      userId: row.userId,
      email: row.email,
      username: row.username,
      credits: row.credits || 0,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      isActive: row.isActive,
    };
  },

  // Check if username is available (case-insensitive)
  isUsernameAvailable: async (
    username: string,
    excludeUserId?: string,
  ): Promise<boolean> => {
    const normalizedUsername = normalizeUsername(username);

    // Check if username is reserved
    if (isReservedUsername(normalizedUsername)) {
      return false;
    }

    // Check for existing users with similar username (case-insensitive)
    let whereCondition = ilike(users.username, normalizedUsername);

    // Exclude current user if updating their own username
    if (excludeUserId) {
      whereCondition = sql`${whereCondition} AND ${users.userId} != ${excludeUserId}`;
    }

    const existingUsers = await db
      .select({ userId: users.userId })
      .from(users)
      .where(whereCondition)
      .limit(1);
    return existingUsers.length === 0;
  },

  // Update username with atomic collision prevention
  updateUsername: async (
    userId: string,
    newUsername: string,
  ): Promise<{ success: boolean; user?: User; error?: string }> => {
    const normalizedUsername = normalizeUsername(newUsername);

    // Validate username format
    if (!newUsername.trim()) {
      return { success: false, error: 'Username is required' };
    }
    if (newUsername.length < 3) {
      return {
        success: false,
        error: 'Username must be at least 3 characters',
      };
    }
    if (newUsername.length > 30) {
      return {
        success: false,
        error: 'Username must be less than 30 characters',
      };
    }
    if (!/^[a-zA-Z0-9\-_.]+$/.test(newUsername)) {
      return {
        success: false,
        error:
          'Username can only contain letters, numbers, hyphens, underscores, and periods',
      };
    }
    if (/^[.\-_]/.test(newUsername) || /[.\-_]$/.test(newUsername)) {
      return {
        success: false,
        error: 'Username cannot start or end with special characters',
      };
    }

    // Check if username is reserved
    if (isReservedUsername(normalizedUsername)) {
      return {
        success: false,
        error: 'This username is reserved and cannot be used',
      };
    }

    try {
      // Use atomic operation with CTE to prevent race conditions
      const result = await db.execute(sql`
        WITH username_check AS (
          SELECT user_id FROM users 
          WHERE LOWER(TRIM(username)) = ${normalizedUsername} 
          AND user_id != ${userId}
          LIMIT 1
        ),
        user_update AS (
          UPDATE users 
          SET username = ${newUsername}, updated_at = CURRENT_TIMESTAMP
          WHERE user_id = ${userId} 
          AND NOT EXISTS (SELECT 1 FROM username_check)
          RETURNING id, user_id, email, username, credits, created_at, updated_at, is_active
        )
        SELECT 
          u.*,
          CASE WHEN c.user_id IS NOT NULL THEN 'collision' ELSE 'success' END as status
        FROM user_update u
        FULL OUTER JOIN username_check c ON true;
      `);

      const row = result?.rows?.[0];

      if (!row) {
        // Check if it was a collision or user not found
        const collisionCheck = await db.execute(sql`
          SELECT user_id FROM users 
          WHERE LOWER(TRIM(username)) = ${normalizedUsername} 
          AND user_id != ${userId}
          LIMIT 1
        `);

        if (collisionCheck?.rows?.length > 0) {
          return { success: false, error: 'Username is already taken' };
        } else {
          return { success: false, error: 'User not found or update failed' };
        }
      }

      if (row.status === 'collision') {
        return { success: false, error: 'Username is already taken' };
      }

      const user: User = {
        id: Number(row.id),
        userId: String(row.user_id),
        email: row.email ? String(row.email) : null,
        username: row.username ? String(row.username) : null,
        credits: Number(row.credits || 0),
        createdAt: row.created_at ? new Date(String(row.created_at)) : null,
        updatedAt: row.updated_at ? new Date(String(row.updated_at)) : null,
        isActive: Boolean(row.is_active),
      };

      return { success: true, user };
    } catch (error) {
      // Handle database constraint violations
      if (
        error instanceof Error &&
        error.message.includes('duplicate key value')
      ) {
        return { success: false, error: 'Username is already taken' };
      }

      console.error('Error updating username:', error);
      return { success: false, error: 'Failed to update username' };
    }
  },

  // Create or update user (upsert)
  upsert: async (userData: NewUser): Promise<User> => {
    // Use raw SQL for upsert to avoid default value issues
    const email = userData.email ?? null;
    const username = userData.username ?? null;
    const credits = userData.credits ?? 0;
    const isActive = userData.isActive ?? true;

    const result = await db.execute(sql`
      INSERT INTO users (user_id, email, username, credits, is_active)
      VALUES (${userData.userId}, ${email}, ${username}, ${credits}, ${isActive})
      ON CONFLICT (user_id) DO UPDATE SET
        email = CASE WHEN EXCLUDED.email IS NOT NULL THEN EXCLUDED.email ELSE users.email END,
        username = CASE WHEN EXCLUDED.username IS NOT NULL THEN EXCLUDED.username ELSE users.username END,
        updated_at = CURRENT_TIMESTAMP
      RETURNING id, user_id, email, username, credits, created_at, updated_at, is_active
    `);

    const row = result?.rows?.[0];
    if (!row) {
      throw new Error('Failed to upsert user');
    }

    return {
      id: Number(row.id),
      userId: String(row.user_id),
      email: row.email ? String(row.email) : null,
      username: row.username ? String(row.username) : null,
      credits: Number(row.credits),
      createdAt: row.created_at ? new Date(String(row.created_at)) : null,
      updatedAt: row.updated_at ? new Date(String(row.updated_at)) : null,
      isActive: Boolean(row.is_active),
    };
  },

  // Create or update user with welcome credits for new users
  // @deprecated Use userService.ensureUserExists() for better error handling
  upsertWithWelcomeCredits: async (userData: NewUser): Promise<User> => {
    // Ensure undefined values are converted to null for SQL
    const email = userData.email ?? null;
    const username = userData.username ?? null;

    // Use atomic operation to handle user creation and welcome credits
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

    // Log if welcome credits were given
    if (row.was_inserted) {
      console.log(
        `[userQueries.upsertWithWelcomeCredits] New user ${userData.userId} created with ${WELCOME_CREDITS} welcome credits`,
      );
    }

    return {
      id: row.id,
      userId: row.user_id,
      email: row.email,
      username: row.username,
      credits: row.credits,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      isActive: row.is_active,
    } as User;
  },

  // Deactivate user
  deactivate: async (userId: string): Promise<boolean> => {
    const result = await db
      .update(users)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(users.userId, userId));
    return (result.rowCount ?? 0) > 0;
  },
};
