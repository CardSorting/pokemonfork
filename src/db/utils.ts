import { db } from './index';
import { sql as drizzleSql } from 'drizzle-orm';
import type { DbStatus, PaginatedResponse } from './types';

// Database connection utilities
export const dbUtils = {
  // Test database connection
  testConnection: async (): Promise<DbStatus> => {
    try {
      // Simple query to test connection (use Drizzle SQL for Neon HTTP driver)
      await db.execute(drizzleSql`select 1`);
      return {
        connected: true,
        timestamp: new Date(),
      };
    } catch (error) {
      return {
        connected: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date(),
      };
    }
  },

  // Create paginated response helper
  createPaginatedResponse: <T>(
    data: T[],
    total: number,
    page: number,
    limit: number,
  ): PaginatedResponse<T> => {
    const totalPages = Math.ceil(total / limit);

    return {
      data,
      total,
      page,
      limit,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  },

  // Validate required environment variables
  validateEnv: () => {
    const requiredEnvVars = ['DATABASE_URL'];
    const missing = requiredEnvVars.filter(envVar => !process.env[envVar]);

    if (missing.length > 0) {
      throw new Error(
        `Missing required environment variables: ${missing.join(', ')}`,
      );
    }
  },

  // Sanitize user input for database queries
  sanitizeString: (input: string, maxLength = 255): string => {
    return input.trim().substring(0, maxLength);
  },

  // Generate unique card number
  generateCardNumber: (setNumber: number, totalInSet: number): string => {
    return `${setNumber.toString().padStart(3, '0')}/${totalInSet
      .toString()
      .padStart(3, '0')}`;
  },
};
