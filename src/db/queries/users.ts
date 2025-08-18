import { eq } from 'drizzle-orm';
import { db } from '../index';
import { type NewUser, type User, users } from '../schema';
import { creditTransactions } from '../schema/credit-transactions';
import { sql } from 'drizzle-orm';
import { WELCOME_CREDITS } from '../../constants';

export const userQueries = {
  // Create a new user
  create: async (userData: NewUser): Promise<User> => {
    // Only include fields that are provided, let database handle defaults
    const insertData: Partial<NewUser> = {};
    
    if (userData.userId !== undefined) insertData.userId = userData.userId;
    if (userData.email !== undefined) insertData.email = userData.email;
    if (userData.username !== undefined) insertData.username = userData.username;
    if (userData.credits !== undefined) insertData.credits = userData.credits;
    if (userData.isActive !== undefined) insertData.isActive = userData.isActive;
    
    const [newUser] = await db.insert(users).values(insertData as NewUser).returning();
    return newUser;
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
    const [updatedUser] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.userId, userId))
      .returning();
    return updatedUser || null;
  },

  // Create or update user (upsert)
  upsert: async (userData: NewUser): Promise<User> => {
    // Use native Postgres upsert; update only provided fields to avoid unnecessary writes
    const set: Partial<NewUser & { updatedAt: Date }> = { updatedAt: new Date() } as any;
    if (userData.email !== undefined) set.email = userData.email;
    if (userData.username !== undefined) set.username = userData.username;

    const [row] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.userId,
        set: set as any,
      })
      .returning();
    return row as User;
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
      console.log(`[userQueries.upsertWithWelcomeCredits] New user ${userData.userId} created with ${WELCOME_CREDITS} welcome credits`);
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
    return result.rowCount > 0;
  },
};
