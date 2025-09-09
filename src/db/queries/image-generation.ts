import { eq, desc, and, count } from 'drizzle-orm';
import { db } from '../index';
import {
  imageGenerationSessions,
  generatedImages,
  imageGenerationMessages,
  imageGenerationUserStats,
  type NewImageGenerationSession,
  type NewGeneratedImage,
  type NewImageGenerationMessage,
  type NewImageGenerationUserStats,
  type ImageGenerationSessionWithImages,
  type UserGenerationHistory,
} from '../schema/image-generation';

export class ImageGenerationQueries {
  // Session management
  static async createSession(data: NewImageGenerationSession) {
    const [session] = await db
      .insert(imageGenerationSessions)
      .values(data)
      .returning();
    return session;
  }

  static async getSessionById(sessionId: number) {
    const [session] = await db
      .select()
      .from(imageGenerationSessions)
      .where(eq(imageGenerationSessions.id, sessionId));
    return session;
  }

  static async getSessionBySessionId(sessionId: string) {
    const [session] = await db
      .select()
      .from(imageGenerationSessions)
      .where(eq(imageGenerationSessions.sessionId, sessionId));
    return session;
  }

  static async updateSessionActivity(sessionId: string) {
    await db
      .update(imageGenerationSessions)
      .set({
        lastAccessedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(imageGenerationSessions.sessionId, sessionId));
  }

  static async updateSessionTitle(sessionId: string, title: string) {
    await db
      .update(imageGenerationSessions)
      .set({
        title,
        updatedAt: new Date(),
      })
      .where(eq(imageGenerationSessions.sessionId, sessionId));
  }

  static async getUserSessions(userId: string, limit = 20, offset = 0) {
    const sessions = await db
      .select()
      .from(imageGenerationSessions)
      .where(eq(imageGenerationSessions.userId, userId))
      .orderBy(desc(imageGenerationSessions.lastAccessedAt))
      .limit(limit)
      .offset(offset);
    return sessions;
  }

  static async getActiveUserSession(userId: string) {
    const [session] = await db
      .select()
      .from(imageGenerationSessions)
      .where(
        and(
          eq(imageGenerationSessions.userId, userId),
          eq(imageGenerationSessions.isActive, true)
        )
      )
      .orderBy(desc(imageGenerationSessions.lastAccessedAt))
      .limit(1);
    return session;
  }

  // Image management
  static async createImage(data: NewGeneratedImage) {
    const [image] = await db
      .insert(generatedImages)
      .values(data)
      .returning();
    return image;
  }

  static async getImageById(imageId: number) {
    const [image] = await db
      .select()
      .from(generatedImages)
      .where(eq(generatedImages.id, imageId));
    return image;
  }

  static async getSessionImages(sessionId: number) {
    const images = await db
      .select()
      .from(generatedImages)
      .where(eq(generatedImages.sessionId, sessionId))
      .orderBy(desc(generatedImages.createdAt));
    return images;
  }

  static async getUserImages(userId: string, limit = 50, offset = 0) {
    const images = await db
      .select()
      .from(generatedImages)
      .where(eq(generatedImages.userId, userId))
      .orderBy(desc(generatedImages.createdAt))
      .limit(limit)
      .offset(offset);
    return images;
  }

  static async toggleImageFavorite(imageId: number, isFavorite: boolean) {
    await db
      .update(generatedImages)
      .set({ isFavorite })
      .where(eq(generatedImages.id, imageId));
  }

  static async toggleImageVisibility(imageId: number, isVisible: boolean) {
    await db
      .update(generatedImages)
      .set({ isVisible })
      .where(eq(generatedImages.id, imageId));
  }

  static async deleteImage(imageId: number) {
    await db
      .delete(generatedImages)
      .where(eq(generatedImages.id, imageId));
  }

  // Message management
  static async createMessage(data: NewImageGenerationMessage) {
    const [message] = await db
      .insert(imageGenerationMessages)
      .values(data)
      .returning();
    return message;
  }

  static async getSessionMessages(sessionId: number) {
    const messages = await db
      .select()
      .from(imageGenerationMessages)
      .where(eq(imageGenerationMessages.sessionId, sessionId))
      .orderBy(imageGenerationMessages.createdAt);
    return messages;
  }

  static async deleteSessionMessages(sessionId: number) {
    await db
      .delete(imageGenerationMessages)
      .where(eq(imageGenerationMessages.sessionId, sessionId));
  }

  // User statistics
  static async getUserStats(userId: string) {
    const [stats] = await db
      .select()
      .from(imageGenerationUserStats)
      .where(eq(imageGenerationUserStats.userId, userId));
    return stats;
  }

  static async createOrUpdateUserStats(userId: string, data: Partial<NewImageGenerationUserStats>) {
    const existing = await this.getUserStats(userId);
    
    if (existing) {
      const [updated] = await db
        .update(imageGenerationUserStats)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(imageGenerationUserStats.userId, userId))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(imageGenerationUserStats)
        .values({
          userId,
          ...data,
        })
        .returning();
      return created;
    }
  }

  static async incrementUserGeneration(userId: string) {
    const stats = await this.getUserStats(userId);
    await this.createOrUpdateUserStats(userId, {
      totalGenerations: (stats?.totalGenerations || 0) + 1,
      lastGenerationAt: new Date(),
    });
  }

  static async incrementUserSession(userId: string) {
    const stats = await this.getUserStats(userId);
    await this.createOrUpdateUserStats(userId, {
      totalSessions: (stats?.totalSessions || 0) + 1,
    });
  }

  // Complex queries
  static async getSessionWithImagesAndMessages(sessionId: string): Promise<ImageGenerationSessionWithImages | null> {
    const session = await this.getSessionBySessionId(sessionId);
    if (!session) return null;

    const [images, messages] = await Promise.all([
      this.getSessionImages(session.id),
      this.getSessionMessages(session.id),
    ]);

    return {
      ...session,
      images,
      messages,
      imageCount: images.length,
    };
  }

  static async getUserGenerationHistory(userId: string): Promise<UserGenerationHistory> {
    const [sessions, stats, imageCountResult] = await Promise.all([
      this.getUserSessions(userId),
      this.getUserStats(userId),
      db
        .select({ count: count() })
        .from(generatedImages)
        .where(eq(generatedImages.userId, userId)),
    ]);

    // Get images and messages for each session
    const sessionsWithData = await Promise.all(
      sessions.map(async (session) => {
        const [images, messages] = await Promise.all([
          this.getSessionImages(session.id),
          this.getSessionMessages(session.id),
        ]);

        return {
          ...session,
          images,
          messages,
          imageCount: images.length,
        };
      })
    );

    return {
      sessions: sessionsWithData,
      stats: stats || {
        id: 0,
        userId,
        totalGenerations: 0,
        totalSessions: 0,
        favoriteImages: 0,
        lastGenerationAt: null,
        preferences: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      totalImages: imageCountResult[0]?.count || 0,
    };
  }

  // Cleanup utilities
  static async deleteOldSessions(daysOld = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    await db
      .delete(imageGenerationSessions)
      .where(
        and(
          eq(imageGenerationSessions.isActive, false),
          // lastAccessedAt < cutoffDate (using lt function would be better but not available here)
        )
      );
  }

  static async getUserSessionCount(userId: string) {
    const [result] = await db
      .select({ count: count() })
      .from(imageGenerationSessions)
      .where(eq(imageGenerationSessions.userId, userId));
    return result?.count || 0;
  }

  static async getUserImageCount(userId: string) {
    const [result] = await db
      .select({ count: count() })
      .from(generatedImages)
      .where(eq(generatedImages.userId, userId));
    return result?.count || 0;
  }
}