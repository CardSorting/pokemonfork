import {
  boolean,
  integer,
  json,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import { authUsers } from './auth';

// Image generation sessions - tracks each user's generation session
export const imageGenerationSessions = pgTable('image_generation_sessions', {
  id: serial('id').primaryKey(),
  userId: text('user_id')
    .references(() => authUsers.id, { onDelete: 'cascade' })
    .notNull(),
  sessionId: varchar('session_id', { length: 255 }).notNull().unique(), // UUID for frontend tracking
  title: varchar('title', { length: 255 }), // Optional user-defined title
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  lastAccessedAt: timestamp('last_accessed_at').defaultNow(),
});

// Generated images - stores individual images with metadata
export const generatedImages = pgTable('generated_images', {
  id: serial('id').primaryKey(),
  sessionId: integer('session_id')
    .references(() => imageGenerationSessions.id, { onDelete: 'cascade' })
    .notNull(),
  userId: text('user_id')
    .references(() => authUsers.id, { onDelete: 'cascade' })
    .notNull(),
  prompt: text('prompt').notNull(),
  imageUrl: text('image_url').notNull(), // Base64 data URL or storage URL
  imageData: text('image_data'), // Optional: store raw base64 data
  mimeType: varchar('mime_type', { length: 100 }).default('image/png'),
  fileSize: integer('file_size'), // Size in bytes
  model: varchar('model', { length: 100 }).default(
    'gemini-2.5-flash-image-preview',
  ),
  metadata: json('metadata'), // Additional generation metadata
  isVisible: boolean('is_visible').default(true), // User can hide images
  isFavorite: boolean('is_favorite').default(false), // User can favorite images
  createdAt: timestamp('created_at').defaultNow(),
});

// Chat messages - stores the conversation history
export const imageGenerationMessages = pgTable('image_generation_messages', {
  id: serial('id').primaryKey(),
  sessionId: integer('session_id')
    .references(() => imageGenerationSessions.id, { onDelete: 'cascade' })
    .notNull(),
  userId: text('user_id')
    .references(() => authUsers.id, { onDelete: 'cascade' })
    .notNull(),
  type: varchar('type', { length: 20 }).notNull(), // 'user' or 'assistant'
  content: text('content').notNull(),
  relatedImageId: integer('related_image_id').references(
    () => generatedImages.id,
    { onDelete: 'set null' },
  ),
  createdAt: timestamp('created_at').defaultNow(),
});

// User generation statistics and preferences
export const imageGenerationUserStats = pgTable('image_generation_user_stats', {
  id: serial('id').primaryKey(),
  userId: text('user_id')
    .references(() => authUsers.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  totalGenerations: integer('total_generations').default(0),
  totalSessions: integer('total_sessions').default(0),
  favoriteImages: integer('favorite_images').default(0),
  lastGenerationAt: timestamp('last_generation_at'),
  preferences: json('preferences'), // User preferences for generation
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Type exports for TypeScript
export type ImageGenerationSession =
  typeof imageGenerationSessions.$inferSelect;
export type NewImageGenerationSession =
  typeof imageGenerationSessions.$inferInsert;

export type GeneratedImage = typeof generatedImages.$inferSelect;
export type NewGeneratedImage = typeof generatedImages.$inferInsert;

export type ImageGenerationMessage =
  typeof imageGenerationMessages.$inferSelect;
export type NewImageGenerationMessage =
  typeof imageGenerationMessages.$inferInsert;

export type ImageGenerationUserStats =
  typeof imageGenerationUserStats.$inferSelect;
export type NewImageGenerationUserStats =
  typeof imageGenerationUserStats.$inferInsert;

// Utility types for API responses
export interface ImageGenerationResponse {
  success: boolean;
  imageUrl: string;
  prompt: string;
  timestamp: string;
  imageId?: number;
  sessionId?: string;
  metadata?: {
    model: string;
    size: number;
    mimeType?: string;
  };
}

export interface ImageGenerationSessionWithImages
  extends ImageGenerationSession {
  images: GeneratedImage[];
  messages: ImageGenerationMessage[];
  imageCount: number;
}

export interface UserGenerationHistory {
  sessions: ImageGenerationSessionWithImages[];
  stats: ImageGenerationUserStats;
  totalImages: number;
}
