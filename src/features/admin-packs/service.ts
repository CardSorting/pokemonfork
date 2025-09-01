import { db } from '../../db';
import {
  adminCreatedCards,
  adminPackCategories,
  adminPackCreations,
  adminPackTemplates,
} from '../../db/schema/admin-packs';
import { eq } from 'drizzle-orm';

export interface AdminPackTemplate {
  id: number;
  name: string;
  description?: string | null;
  cardCount: number;
  rarityDistribution: unknown;
  packType: string;
  themeConfig?: unknown;
  isActive: boolean;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePackRequest {
  templateId: number;
  recipientUserId: string;
  cards: Array<{
    name: string;
    imageUrl: string;
    rarity: string;
    categoryId?: number;
  }>;
}

export interface AdminPackCategory {
  id: number;
  name: string;
  description?: string | null;
  color: string | null;
  isActive: boolean;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCategoryRequest {
  name: string;
  description?: string;
  color?: string;
}

export interface CreatePackTemplateRequest {
  name: string;
  description?: string;
  cardCount: number;
  rarityDistribution: Record<string, number>;
  packType?: string;
  themeConfig?: any;
}

export class AdminPackService {
  static async createTemplate(
    adminUserId: string,
    templateData: CreatePackTemplateRequest,
  ): Promise<{ success: boolean; templateId?: number; error?: string }> {
    try {
      // Validate card count
      if (templateData.cardCount < 1 || templateData.cardCount > 6) {
        return {
          success: false,
          error: 'Card count must be between 1 and 6',
        };
      }

      const [created] = await db
        .insert(adminPackTemplates)
        .values({
          name: templateData.name,
          description: templateData.description,
          cardCount: templateData.cardCount,
          rarityDistribution: templateData.rarityDistribution,
          packType: templateData.packType || 'manual',
          themeConfig: templateData.themeConfig,
          createdById: adminUserId,
        })
        .returning();

      return { success: true, templateId: created.id };
    } catch (error) {
      console.error('[AdminPackService] Failed to create template:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  static async getTemplates(activeOnly = true): Promise<AdminPackTemplate[]> {
    try {
      const templates = await db
        .select()
        .from(adminPackTemplates)
        .where(activeOnly ? eq(adminPackTemplates.isActive, true) : undefined)
        .orderBy(adminPackTemplates.createdAt);

      return templates;
    } catch (error) {
      console.error('[AdminPackService] Failed to fetch templates:', error);
      return [];
    }
  }

  static async createPack(
    adminUserId: string,
    packData: CreatePackRequest,
  ): Promise<{ success: boolean; packId?: number; error?: string }> {
    try {
      // Validate template exists
      const template = await db
        .select()
        .from(adminPackTemplates)
        .where(eq(adminPackTemplates.id, packData.templateId))
        .limit(1);

      if (!template[0]) {
        return { success: false, error: 'Template not found' };
      }

      if (!template[0].isActive) {
        return { success: false, error: 'Template is inactive' };
      }

      // Validate card count matches template
      if (packData.cards.length !== template[0].cardCount) {
        return {
          success: false,
          error: `Expected ${template[0].cardCount} cards, got ${packData.cards.length}`,
        };
      }

      // Create pack creation record
      const [packCreation] = await db
        .insert(adminPackCreations)
        .values({
          templateId: packData.templateId,
          recipientUserId: packData.recipientUserId,
          createdById: adminUserId,
          status: 'processing',
          cardsGenerated: 0,
          totalCards: packData.cards.length,
          packData: {
            templateName: template[0].name,
            cards: packData.cards,
          },
        })
        .returning();

      // Create individual card records
      const cardRecords = packData.cards.map((card, index) => ({
        packCreationId: packCreation.id,
        cardName: card.name,
        imageUrl: card.imageUrl,
        rarity: card.rarity,
        categoryId: card.categoryId || null,
        slotNumber: index + 1,
        ownerId: packData.recipientUserId,
      }));

      await db.insert(adminCreatedCards).values(cardRecords);

      // Update pack creation to completed
      await db
        .update(adminPackCreations)
        .set({
          status: 'completed',
          cardsGenerated: packData.cards.length,
          completedAt: new Date(),
          result: {
            cards: packData.cards,
            recipientUserId: packData.recipientUserId,
            totalCards: packData.cards.length,
          },
        })
        .where(eq(adminPackCreations.id, packCreation.id));

      console.log(
        `[AdminPackService] Successfully created pack ${packCreation.id} for user ${packData.recipientUserId}`,
      );

      return { success: true, packId: packCreation.id };
    } catch (error) {
      console.error('[AdminPackService] Failed to create pack:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  static async getPackHistory(
    adminUserId?: string,
    recipientUserId?: string,
    limit = 50,
  ): Promise<any[]> {
    try {
      const whereConditions = [];

      if (adminUserId) {
        whereConditions.push(eq(adminPackCreations.createdById, adminUserId));
      }

      if (recipientUserId) {
        whereConditions.push(
          eq(adminPackCreations.recipientUserId, recipientUserId),
        );
      }

      const query = db
        .select({
          id: adminPackCreations.id,
          templateId: adminPackCreations.templateId,
          recipientUserId: adminPackCreations.recipientUserId,
          createdById: adminPackCreations.createdById,
          status: adminPackCreations.status,
          cardsGenerated: adminPackCreations.cardsGenerated,
          totalCards: adminPackCreations.totalCards,
          createdAt: adminPackCreations.createdAt,
          completedAt: adminPackCreations.completedAt,
        })
        .from(adminPackCreations)
        .orderBy(adminPackCreations.createdAt)
        .limit(limit);

      return await query;
    } catch (error) {
      console.error('[AdminPackService] Failed to fetch pack history:', error);
      return [];
    }
  }

  static async getUserCards(userId: string): Promise<any[]> {
    try {
      return await db
        .select()
        .from(adminCreatedCards)
        .where(eq(adminCreatedCards.ownerId, userId))
        .orderBy(adminCreatedCards.createdAt);
    } catch (error) {
      console.error('[AdminPackService] Failed to fetch user cards:', error);
      return [];
    }
  }

  // Category Management Methods
  static async createCategory(
    adminUserId: string,
    categoryData: CreateCategoryRequest,
  ): Promise<{ success: boolean; categoryId?: number; error?: string }> {
    try {
      const [created] = await db
        .insert(adminPackCategories)
        .values({
          name: categoryData.name,
          description: categoryData.description,
          color: categoryData.color || '#1976d2',
          createdById: adminUserId,
        })
        .returning();

      return { success: true, categoryId: created.id };
    } catch (error) {
      console.error('[AdminPackService] Failed to create category:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  static async getCategories(activeOnly = true): Promise<AdminPackCategory[]> {
    try {
      const categories = await db
        .select()
        .from(adminPackCategories)
        .where(activeOnly ? eq(adminPackCategories.isActive, true) : undefined)
        .orderBy(adminPackCategories.name);

      return categories;
    } catch (error) {
      console.error('[AdminPackService] Failed to fetch categories:', error);
      return [];
    }
  }

  static async updateCategory(
    categoryId: number,
    updates: Partial<CreateCategoryRequest>,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await db
        .update(adminPackCategories)
        .set({
          ...updates,
          updatedAt: new Date(),
        })
        .where(eq(adminPackCategories.id, categoryId));

      return { success: true };
    } catch (error) {
      console.error('[AdminPackService] Failed to update category:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  static async deactivateCategory(
    categoryId: number,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await db
        .update(adminPackCategories)
        .set({
          isActive: false,
          updatedAt: new Date(),
        })
        .where(eq(adminPackCategories.id, categoryId));

      return { success: true };
    } catch (error) {
      console.error('[AdminPackService] Failed to deactivate category:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
