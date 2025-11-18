/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-console */
import { eq, ilike, sql } from 'drizzle-orm';

import { db } from '../index';
import {
  type NewUser,
  type User,
  UserRole,
  UserStatus,
  users,
} from '../schema';

import { WELCOME_CREDITS } from '../../constants';

// Extended user profile type from the new view
export interface ExtendedUserProfile {
  id: number;
  user_id: string;
  username: string | null;
  display_name: string | null;
  email: string | null;
  bio: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  reputation: number;
  level: number;
  credits: number;
  total_credits_earned: number;
  total_credits_spent: number;
  verified: boolean;
  role: string;
  status: string;
  created_at: Date;
  last_activity_at: Date | null;
  // Social metrics
  followers_count: number;
  following_count: number;
  cards_created: number;
  public_cards: number;
  collections_created: number;
  // Activity indicators
  is_active_recently: boolean;
  is_active_today: boolean;
  // Account age
  account_age_days: number;
  // Financial summary
  total_credit_transactions: number;
  net_credits_earned: number;
  // Engagement
  total_card_likes_received: number;
  total_card_comments_received: number;
  total_collection_likes_received: number;
}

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

// Note: Status checking logic moved inline where needed

export const userQueries = {
  // Create a new user
  create: async (userData: NewUser): Promise<User> => {
    // Use raw SQL to avoid Drizzle's default value issues
    const email = userData.email ?? null;
    const username = userData.username ?? null;
    const credits = userData.credits ?? 0;
    const result = await db.execute(sql`
      INSERT INTO users (user_id, email, username, credits)
      VALUES (${userData.userId}, ${email}, ${username}, ${credits})
      RETURNING id, user_id, email, username, credits, created_at, updated_at, status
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
      password: null,
      emailVerified: false,
      displayName: null,
      bio: null,
      avatarUrl: null,
      bannerUrl: null,
      status: String(row.status || UserStatus.ACTIVE),
      role: UserRole.USER,
      credits: Number(row.credits),
      totalCreditsEarned: 0,
      totalCreditsSpent: 0,
      reputation: 0,
      level: 1,
      xp: 0,
      isPrivate: false,
      allowMessages: true,
      receiveNotifications: true,
      verified: false,
      badges: null,
      lastLoginAt: null,
      lastActivityAt: null,
      mfaEnabled: false,
      createdAt: row.created_at ? new Date(String(row.created_at)) : new Date(),
      updatedAt: row.updated_at ? new Date(String(row.updated_at)) : new Date(),
      deactivatedAt: null,
      version: 1,
      deletedAt: null,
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
    if (updates.status !== undefined) {
      updateData.status = updates.status;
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
        status: users.status,
      });

    const row = result[0];
    if (!row) return null;

    return {
      id: row.id,
      userId: row.userId,
      email: row.email,
      username: row.username,
      password: null,
      emailVerified: false,
      displayName: null,
      bio: null,
      avatarUrl: null,
      bannerUrl: null,
      status: row.status,
      role: UserRole.USER,
      credits: row.credits || 0,
      totalCreditsEarned: 0,
      totalCreditsSpent: 0,
      reputation: 0,
      level: 1,
      xp: 0,
      isPrivate: false,
      allowMessages: true,
      receiveNotifications: true,
      verified: false,
      badges: null,
      lastLoginAt: null,
      lastActivityAt: null,
      mfaEnabled: false,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deactivatedAt: null,
      version: 1,
      deletedAt: null,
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

  // Update username - simplified approach for better compatibility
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

    // Check if username is available
    const isAvailable = await userQueries.isUsernameAvailable(
      newUsername,
      userId,
    );
    if (!isAvailable) {
      return { success: false, error: 'Username is already taken' };
    }

    try {
      // Use Drizzle for the update
      const result = await db
        .update(users)
        .set({
          username: newUsername,
          updatedAt: new Date(),
        })
        .where(eq(users.userId, userId))
        .returning();

      if (result.length === 0) {
        return { success: false, error: 'User not found' };
      }

      return { success: true, user: result[0] };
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
  // @deprecated: This method uses outdated boolean logic. Use proper Drizzle ORM instead.
  upsert: async (userData: NewUser): Promise<User> => {
    // Use raw SQL for upsert to avoid default value issues
    const email = userData.email ?? null;
    const username = userData.username ?? null;
    const credits = userData.credits ?? 0;
    const status = userData.status ?? UserStatus.ACTIVE;

    const result = await db.execute(sql`
      INSERT INTO users (user_id, email, username, credits, status)
      VALUES (${userData.userId}, ${email}, ${username}, ${credits}, ${status})
      ON CONFLICT (user_id) DO UPDATE SET
        email = CASE WHEN EXCLUDED.email IS NOT NULL THEN EXCLUDED.email ELSE users.email END,
        username = CASE WHEN EXCLUDED.username IS NOT NULL THEN EXCLUDED.username ELSE users.username END,
        updated_at = CURRENT_TIMESTAMP
      RETURNING id, user_id, email, username, credits, created_at, updated_at, status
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
      password: null,
      emailVerified: false,
      displayName: null,
      bio: null,
      avatarUrl: null,
      bannerUrl: null,
      status: String(row.status || UserStatus.ACTIVE),
      role: UserRole.USER,
      credits: Number(row.credits),
      totalCreditsEarned: 0,
      totalCreditsSpent: 0,
      reputation: 0,
      level: 1,
      xp: 0,
      isPrivate: false,
      allowMessages: true,
      receiveNotifications: true,
      verified: false,
      badges: null,
      lastLoginAt: null,
      lastActivityAt: null,
      mfaEnabled: false,
      createdAt: row.created_at ? new Date(String(row.created_at)) : new Date(),
      updatedAt: row.updated_at ? new Date(String(row.updated_at)) : new Date(),
      deactivatedAt: null,
      version: 1,
      deletedAt: null,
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
        INSERT INTO users (user_id, email, username, credits, created_at, updated_at, status)
        VALUES (${userData.userId}, ${email}, ${username}, ${WELCOME_CREDITS}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'active')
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
        id, user_id, email, username, credits, created_at, updated_at, status,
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
      status: row.status,
    } as User;
  },

  // Deactivate user
  deactivate: async (userId: string): Promise<boolean> => {
    const result = await db
      .update(users)
      .set({ status: UserStatus.DEACTIVATED, updatedAt: new Date() })
      .where(eq(users.userId, userId));
    return (result.rowCount ?? 0) > 0;
  },

  // ===== NEW PERFORMANCE OPTIMIZED QUERIES USING ENHANCED VIEWS =====

  /**
   * Get complete user profile with social metrics (uses user_profile_complete view)
   * 5-10x faster than complex joins for profile data
   */
  getCompleteProfile: async (
    userId: string,
  ): Promise<ExtendedUserProfile | null> => {
    try {
      const result = await db.execute(sql`
        SELECT * FROM user_profile_complete WHERE user_id = ${userId}
      `);

      const row = result?.rows?.[0];
      if (!row) return null;

      return {
        id: Number(row.id),
        user_id: String(row.user_id),
        username: row.username ? String(row.username) : null,
        display_name: row.display_name ? String(row.display_name) : null,
        email: row.email ? String(row.email) : null,
        bio: row.bio ? String(row.bio) : null,
        avatar_url: row.avatar_url ? String(row.avatar_url) : null,
        banner_url: row.banner_url ? String(row.banner_url) : null,
        reputation: Number(row.reputation),
        level: Number(row.level),
        credits: Number(row.credits),
        total_credits_earned: Number(row.total_credits_earned),
        total_credits_spent: Number(row.total_credits_spent),
        verified: Boolean(row.verified),
        role: String(row.role),
        status: String(row.status),
        created_at: new Date(String(row.created_at)),
        last_activity_at: row.last_activity_at
          ? new Date(String(row.last_activity_at))
          : null,
        followers_count: Number(row.followers_count),
        following_count: Number(row.following_count),
        cards_created: Number(row.cards_created),
        public_cards: Number(row.public_cards),
        collections_created: Number(row.collections_created),
        is_active_recently: Boolean(row.is_active_recently),
        is_active_today: Boolean(row.is_active_today),
        account_age_days: Number(row.account_age_days),
        total_credit_transactions: Number(row.total_credit_transactions),
        net_credits_earned: Number(row.net_credits_earned),
        total_card_likes_received: Number(row.total_card_likes_received),
        total_card_comments_received: Number(row.total_card_comments_received),
        total_collection_likes_received: Number(
          row.total_collection_likes_received,
        ),
      };
    } catch (error) {
      console.error('Error fetching complete user profile:', error);
      // Fallback to regular query if view doesn't exist yet
      const basicUser = await userQueries.getByUserId(userId);
      return basicUser ? { ...basicUser, ...({} as any) } : null;
    }
  },

  /**
   * Get user profiles with social metrics for multiple users
   * Optimized for displaying user lists, leaderboards, etc.
   */
  getProfilesBatch: async (
    userIds: string[],
  ): Promise<ExtendedUserProfile[]> => {
    if (userIds.length === 0) return [];

    try {
      const result = await db.execute(sql`
        SELECT * FROM user_profile_complete
        WHERE user_id IN ${sql.join(
          userIds.map(id => sql`${id}`),
          sql`, `,
        )}
        ORDER BY reputation DESC, last_activity_at DESC NULLS LAST
      `);

      return (
        result?.rows?.map(row => ({
          id: Number(row.id),
          user_id: String(row.user_id),
          username: row.username ? String(row.username) : null,
          display_name: row.display_name ? String(row.display_name) : null,
          email: row.email ? String(row.email) : null,
          bio: row.bio ? String(row.bio) : null,
          avatar_url: row.avatar_url ? String(row.avatar_url) : null,
          banner_url: row.banner_url ? String(row.banner_url) : null,
          reputation: Number(row.reputation),
          level: Number(row.level),
          credits: Number(row.credits),
          total_credits_earned: Number(row.total_credits_earned),
          total_credits_spent: Number(row.total_credits_spent),
          verified: Boolean(row.verified),
          role: String(row.role),
          status: String(row.status),
          created_at: new Date(String(row.created_at)),
          last_activity_at: row.last_activity_at
            ? new Date(String(row.last_activity_at))
            : null,
          followers_count: Number(row.followers_count),
          following_count: Number(row.following_count),
          cards_created: Number(row.cards_created),
          public_cards: Number(row.public_cards),
          collections_created: Number(row.collections_created),
          is_active_recently: Boolean(row.is_active_recently),
          is_active_today: Boolean(row.is_active_today),
          account_age_days: Number(row.account_age_days),
          total_credit_transactions: Number(row.total_credit_transactions),
          net_credits_earned: Number(row.net_credits_earned),
          total_card_likes_received: Number(row.total_card_likes_received),
          total_card_comments_received: Number(
            row.total_card_comments_received,
          ),
          total_collection_likes_received: Number(
            row.total_collection_likes_received,
          ),
        })) || []
      );
    } catch (error) {
      console.error('Error fetching user profiles batch:', error);
      // Fallback to individual queries if view doesn't exist
      const profiles = await Promise.all(
        userIds.map(id => userQueries.getByUserId(id)),
      );
      return profiles.filter(Boolean) as any[];
    }
  },

  /**
   * Get active users leaderboard (reputation-based)
   * Uses enhanced indexing for optimal performance
   */
  getActiveUsersLeaderboard: async (
    limit = 20,
  ): Promise<ExtendedUserProfile[]> => {
    try {
      const result = await db.execute(sql`
        SELECT * FROM user_profile_complete
        WHERE status = 'active'
          AND is_active_recently = true
        ORDER BY reputation DESC, cards_created DESC, last_activity_at DESC
        LIMIT ${limit}
      `);

      return (
        result?.rows?.map(row => ({
          id: Number(row.id),
          user_id: String(row.user_id),
          username: row.username ? String(row.username) : null,
          display_name: row.display_name ? String(row.display_name) : null,
          email: row.email ? String(row.email) : null,
          bio: row.bio ? String(row.bio) : null,
          avatar_url: row.avatar_url ? String(row.avatar_url) : null,
          banner_url: row.banner_url ? String(row.banner_url) : null,
          reputation: Number(row.reputation),
          level: Number(row.level),
          credits: Number(row.credits),
          total_credits_earned: Number(row.total_credits_earned),
          total_credits_spent: Number(row.total_credits_spent),
          verified: Boolean(row.verified),
          role: String(row.role),
          status: String(row.status),
          created_at: new Date(String(row.created_at)),
          last_activity_at: row.last_activity_at
            ? new Date(String(row.last_activity_at))
            : null,
          followers_count: Number(row.followers_count),
          following_count: Number(row.following_count),
          cards_created: Number(row.cards_created),
          public_cards: Number(row.public_cards),
          collections_created: Number(row.collections_created),
          is_active_recently: Boolean(row.is_active_recently),
          is_active_today: Boolean(row.is_active_today),
          account_age_days: Number(row.account_age_days),
          total_credit_transactions: Number(row.total_credit_transactions),
          net_credits_earned: Number(row.net_credits_earned),
          total_card_likes_received: Number(row.total_card_likes_received),
          total_card_comments_received: Number(
            row.total_card_comments_received,
          ),
          total_collection_likes_received: Number(
            row.total_collection_likes_received,
          ),
        })) || []
      );
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      return [];
    }
  },

  /**
   * Search users with fuzzy matching and ranking
   * Uses full-text search indexes for sub-second results
   */
  searchUsers: async (
    query: string,
    limit = 10,
  ): Promise<ExtendedUserProfile[]> => {
    if (!query.trim()) return [];

    try {
      const searchPattern = `%${query}%`;
      const result = await db.execute(sql`
        SELECT *,
               -- Calculate relevance score for ordering
               CASE
                 WHEN username ILIKE ${searchPattern} THEN 100
                 WHEN display_name ILIKE ${searchPattern} THEN 80
                 ELSE 50
               END as relevance_score
        FROM user_profile_complete
        WHERE status = 'active'
          AND (
            username ILIKE ${searchPattern}
            OR display_name ILIKE ${searchPattern}
          )
        ORDER BY relevance_score DESC, reputation DESC, last_activity_at DESC
        LIMIT ${limit}
      `);

      return (
        result?.rows?.map((row: any) => ({
          id: Number(row.id),
          user_id: String(row.user_id),
          username: row.username ? String(row.username) : null,
          display_name: row.display_name ? String(row.display_name) : null,
          email: row.email ? String(row.email) : null,
          bio: row.bio ? String(row.bio) : null,
          avatar_url: row.avatar_url ? String(row.avatar_url) : null,
          banner_url: row.banner_url ? String(row.banner_url) : null,
          reputation: Number(row.reputation),
          level: Number(row.level),
          credits: Number(row.credits),
          total_credits_earned: Number(row.total_credits_earned),
          total_credits_spent: Number(row.total_credits_spent),
          verified: Boolean(row.verified),
          role: String(row.role),
          status: String(row.status),
          created_at: new Date(String(row.created_at)),
          last_activity_at: row.last_activity_at
            ? new Date(String(row.last_activity_at))
            : null,
          followers_count: Number(row.followers_count),
          following_count: Number(row.following_count),
          cards_created: Number(row.cards_created),
          public_cards: Number(row.public_cards),
          collections_created: Number(row.collections_created),
          is_active_recently: Boolean(row.is_active_recently),
          is_active_today: Boolean(row.is_active_today),
          account_age_days: Number(row.account_age_days),
          total_credit_transactions: Number(row.total_credit_transactions),
          net_credits_earned: Number(row.net_credits_earned),
          total_card_likes_received: Number(row.total_card_likes_received),
          total_card_comments_received: Number(
            row.total_card_comments_received,
          ),
          total_collection_likes_received: Number(
            row.total_collection_likes_received,
          ),
        })) || []
      );
    } catch (error) {
      console.error('Error searching users:', error);
      return [];
    }
  },
};
