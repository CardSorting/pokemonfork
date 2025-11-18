// Enhanced Admin Pack Service - Industry-Grade Business Logic
// Handles manual pack creation with advanced validation and distribution algorithms

import { db } from '../../db';
import { and, eq } from 'drizzle-orm';
import {
  adminCreatedCards,
  adminPackCategories,
  adminPackCreations,
  adminPackTemplates,
} from '../../db/schema/admin-packs';
import { users } from '../../db/schema/users';

export interface PackCreationRequest {
  templateId: number;
  recipientUserId: string;
  cards: Array<{
    name: string;
    imageUrl: string;
    rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
    categoryId?: number;
  }>;
}

export interface ThemeConfig {
  primaryColor?: string;
  secondaryColor?: string;
  backgroundGradient?: string;
  icon?: string;
  packImage?: string;
  descriptionImage?: string;
}

export interface PackTemplateCreationRequest {
  name: string;
  description?: string;
  cardCount: number;
  rarityDistribution: Record<string, number>;
  packType?: string;
  themeConfig?: ThemeConfig;
}

export interface CategoryCreationRequest {
  name: string;
  description?: string;
  color?: string;
}

export interface ServiceResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface PackTemplateWithStats {
  id: number;
  name: string;
  description: string | null;
  cardCount: number;
  rarityDistribution: Record<string, number>;
  packType: string | null;
  createdAt: Date;
  packCount: number;
}

export interface PackHistoryEntry {
  id: number;
  templateId: number;
  templateName: string | null;
  recipientUserId: string;
  status: string;
  cardsGenerated: number;
  totalCards: number;
  createdAt: Date;
}

export interface PackCategory {
  id: number;
  name: string;
  description: string | null;
  color: string | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

export class AdminPackService {
  /**
   * Get all pack templates with usage statistics
   */
  static async getTemplates(): Promise<PackTemplateWithStats[]> {
    try {
      const templates = await db
        .select({
          id: adminPackTemplates.id,
          name: adminPackTemplates.name,
          description: adminPackTemplates.description,
          cardCount: adminPackTemplates.cardCount,
          rarityDistribution: adminPackTemplates.rarityDistribution,
          packType: adminPackTemplates.packType,
          createdAt: adminPackTemplates.createdAt,
          // Include usage stats
          packCount: db.$count(
            adminPackCreations,
            eq(adminPackCreations.templateId, adminPackTemplates.id),
          ),
        })
        .from(adminPackTemplates)
        .leftJoin(
          adminPackCreations,
          eq(adminPackCreations.templateId, adminPackTemplates.id),
        )
        .where(eq(adminPackTemplates.isActive, true))
        .groupBy(adminPackTemplates.id)
        .orderBy(adminPackTemplates.createdAt);

      return templates as PackTemplateWithStats[];
    } catch (error) {
      console.error('[AdminPackService] Failed to get templates:', error);
      return [];
    }
  }

  /**
   * Create a new pack template with validation
   */
  static async createTemplate(
    creatorUserId: string,
    templateData: PackTemplateCreationRequest,
  ): Promise<ServiceResult<{ templateId: number }>> {
    try {
      // Validate input
      if (!templateData.name?.trim()) {
        return {
          success: false,
          error: 'Template name is required',
        };
      }

      if (templateData.cardCount < 1 || templateData.cardCount > 10) {
        return {
          success: false,
          error: 'Card count must be between 1 and 10',
        };
      }

      // Validate rarity distribution sums to card count
      const distribution = templateData.rarityDistribution as Record<
        string,
        number
      >;
      const totalDistribution = Object.values(distribution).reduce(
        (sum, count) => sum + count,
        0,
      );

      if (totalDistribution !== templateData.cardCount) {
        return {
          success: false,
          error: `Rarity distribution total (${totalDistribution}) must equal card count (${templateData.cardCount})`,
        };
      }

      // Check for existing template with same name
      const existingTemplate = await db
        .select()
        .from(adminPackTemplates)
        .where(eq(adminPackTemplates.name, templateData.name.trim()))
        .limit(1);

      if (existingTemplate.length > 0) {
        return {
          success: false,
          error: 'Template with this name already exists',
        };
      }

      // Create template
      const [template] = await db
        .insert(adminPackTemplates)
        .values({
          name: templateData.name.trim(),
          description: templateData.description?.trim(),
          cardCount: templateData.cardCount,
          rarityDistribution: templateData.rarityDistribution,
          packType: templateData.packType || 'manual',
          themeConfig: templateData.themeConfig,
          createdById: creatorUserId,
          isActive: true,
        })
        .returning({ id: adminPackTemplates.id });

      return {
        success: true,
        data: { templateId: template.id },
      };
    } catch (error) {
      console.error('[AdminPackService] Failed to create template:', error);
      return { success: false, error: 'Failed to create template' };
    }
  }

  /**
   * Create a manual pack with advanced validation and distribution
   */
  static async createPack(
    creatorUserId: string,
    packData: PackCreationRequest,
  ): Promise<
    ServiceResult<{
      packId: number;
      cardsCreated: number;
      recipientUserId: string;
    }>
  > {
    try {
      // Validate template exists and is active
      const template = await db
        .select()
        .from(adminPackTemplates)
        .where(
          and(
            eq(adminPackTemplates.id, packData.templateId),
            eq(adminPackTemplates.isActive, true),
          ),
        )
        .limit(1);

      if (template.length === 0) {
        return { success: false, error: 'Template not found or inactive' };
      }

      const packTemplate = template[0];

      // Validate recipient user exists
      const recipient = await db
        .select()
        .from(users)
        .where(eq(users.userId, packData.recipientUserId))
        .limit(1);

      if (recipient.length === 0) {
        return { success: false, error: 'Recipient user not found' };
      }

      // Validate cards match template requirements
      if (packData.cards.length !== packTemplate.cardCount) {
        return {
          success: false,
          error: `Card count mismatch: template requires ${packTemplate.cardCount} cards, received ${packData.cards.length}`,
        };
      }

      // Validate card rarities match distribution
      const rarityCounts: Record<string, number> = {};
      for (const card of packData.cards) {
        if (!card.name?.trim() || !card.imageUrl?.trim()) {
          return {
            success: false,
            error: 'All cards must have name and image URL',
          };
        }
        rarityCounts[card.rarity] = (rarityCounts[card.rarity] || 0) + 1;
      }

      // Check against template distribution
      const distribution = packTemplate.rarityDistribution as Record<
        string,
        number
      >;
      for (const [rarity, required] of Object.entries(distribution)) {
        const provided = rarityCounts[rarity] || 0;
        if (provided !== required) {
          return {
            success: false,
            error: `Rarity distribution mismatch for ${rarity}: template requires ${required}, provided ${provided}`,
          };
        }
      }

      // Begin transaction
      const result = await db.transaction(async tx => {
        // Create pack creation record
        const [packCreation] = await tx
          .insert(adminPackCreations)
          .values({
            templateId: packData.templateId,
            recipientUserId: packData.recipientUserId,
            createdById: creatorUserId,
            status: 'completed',
            cardsGenerated: packData.cards.length,
            totalCards: packData.cards.length,
            creditCost: 38, // Standard cost
          })
          .returning({ id: adminPackCreations.id });

        // Create admin created cards
        const cardInserts = packData.cards.map((card, index) => ({
          packCreationId: packCreation.id,
          cardName: card.name.trim(),
          imageUrl: card.imageUrl.trim(),
          rarity: card.rarity,
          categoryId: card.categoryId,
          ownerId: packData.recipientUserId,
          slotNumber: index + 1,
        }));

        await tx.insert(adminCreatedCards).values(cardInserts);

        return {
          packId: packCreation.id,
          cardsCreated: cardInserts.length,
          recipientUserId: packData.recipientUserId,
        };
      });

      return { success: true, data: result };
    } catch (error) {
      console.error('[AdminPackService] Failed to create pack:', error);
      return { success: false, error: 'Failed to create pack' };
    }
  }

  /**
   * Get pack creation history with pagination
   */
  static async getPackHistory(
    page = 1,
    limit = 50,
  ): Promise<PackHistoryEntry[]> {
    try {
      const offset = (page - 1) * limit;

      const history = await db
        .select({
          id: adminPackCreations.id,
          templateId: adminPackCreations.templateId,
          templateName: adminPackTemplates.name,
          recipientUserId: adminPackCreations.recipientUserId,
          status: adminPackCreations.status,
          cardsGenerated: adminPackCreations.cardsGenerated,
          totalCards: adminPackCreations.totalCards,
          createdAt: adminPackCreations.createdAt,
        })
        .from(adminPackCreations)
        .leftJoin(
          adminPackTemplates,
          eq(adminPackCreations.templateId, adminPackTemplates.id),
        )
        .orderBy(adminPackCreations.createdAt)
        .limit(limit)
        .offset(offset);

      return history;
    } catch (error) {
      console.error('[AdminPackService] Failed to get pack history:', error);
      return [];
    }
  }

  /**
   * Get all pack categories
   */
  static async getCategories(): Promise<PackCategory[]> {
    try {
      const categories = await db
        .select()
        .from(adminPackCategories)
        .where(eq(adminPackCategories.isActive, true))
        .orderBy(adminPackCategories.name);

      return categories;
    } catch (error) {
      console.error('[AdminPackService] Failed to get categories:', error);
      return [];
    }
  }

  /**
   * Create a new pack category
   */
  static async createCategory(
    creatorUserId: string,
    categoryData: CategoryCreationRequest,
  ): Promise<ServiceResult<{ categoryId: number }>> {
    try {
      if (!categoryData.name?.trim()) {
        return { success: false, error: 'Category name is required' };
      }

      // Check for existing category
      const existing = await db
        .select()
        .from(adminPackCategories)
        .where(eq(adminPackCategories.name, categoryData.name.trim()))
        .limit(1);

      if (existing.length > 0) {
        return {
          success: false,
          error: 'Category with this name already exists',
        };
      }

      const [category] = await db
        .insert(adminPackCategories)
        .values({
          name: categoryData.name.trim(),
          description: categoryData.description?.trim(),
          color: categoryData.color || '#1976d2',
          createdById: creatorUserId,
          isActive: true,
        })
        .returning({ id: adminPackCategories.id });

      return {
        success: true,
        data: { categoryId: category.id },
      };
    } catch (error) {
      console.error('[AdminPackService] Failed to create category:', error);
      return { success: false, error: 'Failed to create category' };
    }
  }

  /**
   * Validate pack data comprehensively
   */
  static async validatePackData(
    templateId: number,
    cards: Array<{ name: string; imageUrl: string; rarity: string }>,
  ): Promise<ServiceResult<{ isValid: boolean; issues: string[] }>> {
    try {
      const issues: string[] = [];

      // Template validation
      const template = await db
        .select()
        .from(adminPackTemplates)
        .where(eq(adminPackTemplates.id, templateId))
        .limit(1);

      if (template.length === 0) {
        issues.push('Template not found');
        return { success: true, data: { isValid: false, issues } };
      }

      const packTemplate = template[0];

      // Card count validation
      if (cards.length !== packTemplate.cardCount) {
        issues.push(
          `Expected ${packTemplate.cardCount} cards, got ${cards.length}`,
        );
      }

      // Individual card validation
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        if (!card.name?.trim()) {
          issues.push(`Card ${i + 1}: Name is required`);
        }
        if (!card.imageUrl?.trim()) {
          issues.push(`Card ${i + 1}: Image URL is required`);
        }
        if (
          !['common', 'uncommon', 'rare', 'epic', 'legendary'].includes(
            card.rarity,
          )
        ) {
          issues.push(`Card ${i + 1}: Invalid rarity '${card.rarity}'`);
        }
      }

      // Rarity distribution validation
      const rarityCounts: Record<string, number> = {};
      cards.forEach(card => {
        rarityCounts[card.rarity] = (rarityCounts[card.rarity] || 0) + 1;
      });

      const distribution = packTemplate.rarityDistribution as Record<
        string,
        number
      >;
      for (const [rarity, required] of Object.entries(distribution)) {
        const actual = rarityCounts[rarity] || 0;
        if (actual !== required) {
          issues.push(`Rarity ${rarity}: Expected ${required}, got ${actual}`);
        }
      }

      return {
        success: true,
        data: { isValid: issues.length === 0, issues },
      };
    } catch (error) {
      console.error('[AdminPackService] Failed to validate pack data:', error);
      return { success: false, error: 'Failed to validate pack data' };
    }
  }
}
