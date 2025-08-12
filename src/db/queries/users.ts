import { eq } from 'drizzle-orm';
import { db } from '../index';
import { type NewUser, type User, users } from '../schema';
import { sql } from 'drizzle-orm';

export const userQueries = {
  // Create a new user
  create: async (userData: NewUser): Promise<User> => {
    const [newUser] = await db.insert(users).values(userData).returning();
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

  // Deactivate user
  deactivate: async (userId: string): Promise<boolean> => {
    const result = await db
      .update(users)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(users.userId, userId));
    return result.rowCount > 0;
  },
};
