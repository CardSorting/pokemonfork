// Modern Community Pack Service - Industry-Grade Design
// Purely focused on advanced relational schema without legacy compatibility

import { db } from '../../db';
import { and, desc, eq, sql } from 'drizzle-orm';
import {
  cardCategoryAssociations,
  cardPools,
  packAnalytics,
  packCategories,
  packInstanceCards,
  packInstances,
  packSuggestionVotes,
  packSuggestions,
  packTemplates,
  poolCards,
} from '../../db/schema';
import { users } from '../../db/schema/users';

export interface CardSelectionConfig {
  rarityDistribution: Record<
    string,
    { weight: number; minCount: number; maxCount: number }
  >;
  poolIds?: string[]; // Specific pools to draw from
  categoryWeights?: Record<number, number>; // Category-based weighting
  minQualityScore?: number;
  excludeUsedCards?: boolean; // Don't reuse recently used cards
}

export interface PoolCardWithMetadata {
  id: number;
  cardName: string;
  imageUrl: string;
  rarity: string;
  qualityScore?: number;
  usageCount: number;
  dynamicWeight: number;
  categories: Array<{ id: number; name: string; weight: number }>;
  pool: { id: number; name: string };
  tags: string[];
}

export interface PackCreationRequest {
  templateId: number;
  recipientUserId: string;
  cards: Array<{
    poolCardId: number; // Use pool card ID instead of manual card data
  }>;
  claimType?: 'admin_gift' | 'reward' | 'community_vote';
  creditCost?: number;
}

export interface TemplateCreationRequest {
  name: string;
  description?: string;
  packType:
    | 'manual'
    | 'themed'
    | 'custom'
    | 'community'
    | 'celebration'
    | 'rarity_blind';
  cardCount: number;
  rarityDistribution: RarityDistribution;
  themeConfig?: {
    primaryColor?: string;
    secondaryColor?: string;
    backgroundGradient?: string;
    icon?: string;
    packImage?: string;
    descriptionImage?: string;
  };
  poolConfig?: {
    allowedPools: string[];
    exclusionPools?: string[];
    categoryWeights?: Record<string, number>;
  };
  tags?: string[];
  isSeasonal?: boolean;
  seasonStart?: Date;
  seasonEnd?: Date;
}

export interface CategoryCreationRequest {
  name: string;
  description?: string;
  longDescription?: string;
  color?: string;
  icon?: string;
  bannerImage?: string;
  displayOrder?: number;
  isCommunityCurated?: boolean;
  requiresApproval?: boolean;
  minVoteThreshold?: number;
  tags?: string[];
}

export interface SmartPackRequest {
  templateId: number;
  recipientUserId: string;
  selectionConfig: CardSelectionConfig;
  claimType?: 'admin_gift' | 'reward' | 'community_vote';
  creditCost?: number;
}

export interface ServiceResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  metadata?: unknown;
}

export interface RarityDistribution {
  common: { weight: number; minCount: number; maxCount: number };
  uncommon: { weight: number; minCount: number; maxCount: number };
  rare: { weight: number; minCount: number; maxCount: number };
  epic?: { weight: number; minCount: number; maxCount: number };
  legendary?: { weight: number; minCount: number; maxCount: number };
}

export interface PackTemplateWithStats {
  id: number;
  name: string;
  description: string | null;
  packType: string;
  cardCount: number;
  rarityDistribution: RarityDistribution;
  status: string;
  createdAt: Date;
  packCount: number;
  lastUsedAt?: Date;
  tags: string[];
  seasonal?: {
    isSeasonal: boolean;
    start?: Date;
    end?: Date;
  };
}

export interface PackInstanceWithDetails {
  id: number;
  templateId: number;
  templateName: string;
  recipientUserId: string;
  cardCount: number;
  isClaimed: boolean;
  claimedAt?: Date;
  claimType: string;
  status: string;
  createdAt: Date;
  cards: Array<{
    id: number;
    cardName: string;
    imageUrl: string;
    rarity: string;
    categoryId?: number;
    slotNumber: number;
  }>;
}

export interface PackCategoryWithStats {
  id: number;
  name: string;
  description: string | null;
  longDescription: string | null;
  color: string | null;
  displayOrder: number;
  isCommunityCurated: boolean;
  cardCount: number;
  templateCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export class CommunityPackService {
  /**
   * Core Pack Creation - Uses pool-based card selection with advanced algorithms
   */
  static async createPackFromPool(
    creatorUserId: string,
    request: SmartPackRequest,
  ): Promise<
    ServiceResult<{ packId: number; selectedCards: PoolCardWithMetadata[] }>
  > {
    try {
      // Validate template
      const template = await db
        .select()
        .from(packTemplates)
        .where(
          and(
            eq(packTemplates.id, request.templateId),
            eq(packTemplates.status, 'approved'),
          ),
        )
        .limit(1);

      if (template.length === 0) {
        return { success: false, error: 'Template not found or not approved' };
      }

      // Validate recipient
      const recipient = await db
        .select()
        .from(users)
        .where(eq(users.userId, request.recipientUserId))
        .limit(1);

      if (recipient.length === 0) {
        return { success: false, error: 'Recipient user not found' };
      }

      // Select cards using advanced algorithm
      const selectedCards = await this.selectCardsForPack(
        template[0],
        request.selectionConfig,
        request.recipientUserId,
      );

      if (selectedCards.length !== template[0].cardCount) {
        return {
          success: false,
          error: `Could not select ${template[0].cardCount} cards. Only ${selectedCards.length} available.`,
        };
      }

      // Create pack instance
      const result = await db.transaction(async tx => {
        const [packInstance] = await tx
          .insert(packInstances)
          .values({
            templateId: request.templateId,
            recipientUserId: request.recipientUserId,
            cardCount: selectedCards.length,
            rarityDistribution: request.selectionConfig.rarityDistribution,
            claimType: request.claimType || 'admin_gift',
            creditCost: request.creditCost || 0,
            status: 'completed',
            createdById: creatorUserId,
          })
          .returning({ id: packInstances.id });

        // Create pack instance cards
        const instanceCards = selectedCards.map((card, index) => ({
          packInstanceId: packInstance.id,
          poolCardId: card.id,
          cardName: card.cardName,
          imageUrl: card.imageUrl,
          rarity: card.rarity,
          slotNumber: index + 1,
          categoryId: card.categories?.[0]?.id,
          tags: card.tags,
        }));

        await tx.insert(packInstanceCards).values(instanceCards);

        return { packId: packInstance.id, selectedCards };
      });

      return { success: true, data: result };
    } catch (error) {
      console.error('[CommunityPackService] Failed to create pack:', error);
      return { success: false, error: 'Failed to create pack from pool' };
    }
  }

  /**
   * Advanced Card Selection Algorithm
   * Uses weighted probability, quality filtering, and rotational logic
   */
  static async selectCardsForPack(
    template: typeof packTemplates.$inferSelect,
    config: CardSelectionConfig,
    recipientUserId: string,
  ): Promise<PoolCardWithMetadata[]> {
    const selectedCards: PoolCardWithMetadata[] = [];

    // Build conditions based on config
    const baseConditions: any[] = [
      eq(poolCards.moderationStatus, 'approved'),
      eq(cardPools.isActive, true),
    ];

    if (config.poolIds?.length) {
      baseConditions.push(eq(cardPools.slug, config.poolIds[0]));
    }

    if (config.minQualityScore) {
      // Compare quality score as numeric since it's stored as string in DB
      baseConditions.push(
        sql`${poolCards.qualityScore}::numeric >= ${config.minQualityScore}`,
      );
    }

    if (config.excludeUsedCards) {
      // Exclude cards used by this user in last 7 days
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      baseConditions.push(sql`
        pool_cards.id NOT IN (
          SELECT pic.pool_card_id
          FROM pack_instance_cards pic
          JOIN pack_instances pi ON pic.pack_instance_id = pi.id
          WHERE pi.recipient_user_id = ${recipientUserId}
          AND pi.created_at > ${sevenDaysAgo}
        )
      `);
    }

    const rawCards = await db
      .select({
        id: poolCards.id,
        cardName: poolCards.cardName,
        imageUrl: poolCards.imageUrl,
        rarity: poolCards.rarity,
        qualityScore: poolCards.qualityScore,
        usageCount: poolCards.usageCount,
        dynamicWeight: poolCards.dynamicWeight,
        tags: poolCards.tags,
        poolId: poolCards.poolId,
        poolName: cardPools.name,
        categoryId: poolCards.categoryId,
        categoryName: packCategories.name,
        categoryWeight: cardCategoryAssociations.weight,
      })
      .from(poolCards)
      .leftJoin(cardPools, eq(poolCards.poolId, cardPools.id))
      .leftJoin(
        cardCategoryAssociations,
        eq(poolCards.id, cardCategoryAssociations.poolCardId),
      )
      .leftJoin(
        packCategories,
        eq(cardCategoryAssociations.categoryId, packCategories.id),
      )
      .where(and(...baseConditions));

    // Transform to match PoolCardWithMetadata interface
    const availableCards = rawCards
      .map(card => ({
        ...card,
        qualityScore: card.qualityScore
          ? parseFloat(card.qualityScore)
          : undefined,
        categories:
          card.categoryId && card.categoryName && card.categoryWeight
            ? [
                {
                  id: card.categoryId,
                  name: card.categoryName,
                  weight: card.categoryWeight,
                },
              ]
            : [],
        pool:
          card.poolId && card.poolName
            ? { id: card.poolId, name: card.poolName }
            : null,
      }))
      .filter(card => card.pool !== null) as PoolCardWithMetadata[];

    // Group by rarity
    const cardsByRarity = availableCards.reduce((acc, card) => {
      if (!acc[card.rarity]) acc[card.rarity] = [];
      acc[card.rarity].push(card);
      return acc;
    }, {} as Record<string, typeof availableCards>);

    // Select cards for each rarity based on distribution
    for (const [rarity, distribution] of Object.entries(
      config.rarityDistribution,
    )) {
      const rarityCards = cardsByRarity[rarity] || [];
      const { minCount, maxCount } = distribution;

      const count = Math.min(maxCount, Math.max(minCount, rarityCards.length));

      // Weighted selection
      for (let i = 0; i < count && rarityCards.length > 0; i++) {
        const card = this.weightedRandomSelect(rarityCards);
        selectedCards.push(card);
        // Remove from available pool
        const index = rarityCards.indexOf(card);
        rarityCards.splice(index, 1);
      }
    }

    return selectedCards;
  }

  /**
   * Weighted Random Selection Algorithm
   * Considers quality score, usage count, and dynamic weighting
   */
  static weightedRandomSelect(
    cards: PoolCardWithMetadata[],
  ): PoolCardWithMetadata {
    const totalWeight = cards.reduce((sum, card) => {
      // Calculate effective weight considering multiple factors
      let weight = card.dynamicWeight;

      // Boost based on quality score (if available)
      if (card.qualityScore) {
        weight *= 1 + card.qualityScore / 10;
      }

      // Reduce weight for frequently used cards (rotational logic)
      weight /= 1 + card.usageCount / 10;

      return sum + Math.max(0.1, weight); // Minimum weight
    }, 0);

    let random = Math.random() * totalWeight;

    for (const card of cards) {
      let weight = card.dynamicWeight;
      if (card.qualityScore) {
        weight *= 1 + card.qualityScore / 10;
      }
      weight /= 1 + card.usageCount / 10;
      weight = Math.max(0.1, weight);

      random -= weight;
      if (random <= 0) {
        return card;
      }
    }

    // Fallback (shouldn't happen)
    return cards[0];
  }

  /**
   * Enhanced Template Management
   */
  static async getTemplatesWithStats(): Promise<PackTemplateWithStats[]> {
    try {
      const templates = await db
        .select({
          id: packTemplates.id,
          name: packTemplates.name,
          description: packTemplates.description,
          packType: packTemplates.packType,
          cardCount: packTemplates.cardCount,
          rarityDistribution: packTemplates.rarityDistribution,
          themeConfig: packTemplates.themeConfig,
          status: packTemplates.status,
          isSeasonal: packTemplates.isSeasonal,
          seasonStart: packTemplates.seasonStart,
          seasonEnd: packTemplates.seasonEnd,
          tags: packTemplates.tags,
          createdAt: packTemplates.createdAt,
          lastUsedAt: packTemplates.lastUsedAt,
          packCount: sql<number>`(
            SELECT COUNT(*) FROM pack_instances
            WHERE template_id = pack_templates.id
          )`.as('packCount'),
        })
        .from(packTemplates)
        .where(eq(packTemplates.status, 'approved'))
        .orderBy(desc(packTemplates.createdAt));

      return templates.map(t => ({
        ...t,
        packCount: Number(t.packCount),
        seasonal: {
          isSeasonal: t.isSeasonal,
          start: t.seasonStart || undefined,
          end: t.seasonEnd || undefined,
        },
      })) as PackTemplateWithStats[];
    } catch (error) {
      console.error('[CommunityPackService] Failed to get templates:', error);
      return [];
    }
  }

  /**
   * Create Template with Enhanced Features
   */
  static async createTemplate(
    creatorUserId: string,
    request: TemplateCreationRequest,
  ): Promise<ServiceResult<{ templateId: number }>> {
    try {
      // Validate input
      if (!request.name?.trim()) {
        return { success: false, error: 'Template name is required' };
      }

      // Validate rarity distribution totals
      const totalCards = Object.values(request.rarityDistribution).reduce(
        (sum, dist) => sum + dist.maxCount,
        0,
      );

      if (totalCards < request.cardCount) {
        return {
          success: false,
          error: `Maximum possible cards (${totalCards}) is less than required count (${request.cardCount})`,
        };
      }

      // Check for duplicate name
      const existing = await db
        .select()
        .from(packTemplates)
        .where(eq(packTemplates.name, request.name.trim()))
        .limit(1);

      if (existing.length > 0) {
        return { success: false, error: 'Template name already exists' };
      }

      const slug = request.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');

      const [template] = await db
        .insert(packTemplates)
        .values({
          name: request.name.trim(),
          slug,
          description: request.description?.trim(),
          packType: request.packType,
          cardCount: request.cardCount,
          rarityDistribution: request.rarityDistribution,
          themeConfig: request.themeConfig,
          poolConfig: request.poolConfig,
          isSeasonal: request.isSeasonal || false,
          seasonStart: request.seasonStart,
          seasonEnd: request.seasonEnd,
          tags: request.tags || [],
          status: 'draft', // Start as draft
          createdById: creatorUserId,
        })
        .returning({ id: packTemplates.id });

      return { success: true, data: { templateId: template.id } };
    } catch (error) {
      console.error('[CommunityPackService] Failed to create template:', error);
      return { success: false, error: 'Failed to create template' };
    }
  }

  /**
   * Category Management with Community Features
   */
  static async getCategoriesWithStats(): Promise<PackCategoryWithStats[]> {
    try {
      const categories = await db
        .select({
          id: packCategories.id,
          name: packCategories.name,
          description: packCategories.description,
          longDescription: packCategories.longDescription,
          color: packCategories.color,
          displayOrder: packCategories.displayOrder,
          isCommunityCurated: packCategories.isCommunityCurated,
          isActive: packCategories.isActive,
          isVisible: packCategories.isVisible,
          createdAt: packCategories.createdAt,
          updatedAt: packCategories.updatedAt,
          createdById: packCategories.createdById,
          cardCount: sql<number>`(
            SELECT COUNT(*) FROM pool_cards
            WHERE category_id = pack_categories.id
          )`.as('cardCount'),
          templateCount: sql<number>`(
            SELECT COUNT(*) FROM pack_templates
            WHERE pack_templates.pool_config::jsonb->'categoryWeights' ? pack_categories.id::text
          )`.as('templateCount'),
        })
        .from(packCategories)
        .where(
          and(
            eq(packCategories.isActive, true),
            eq(packCategories.isVisible, true),
          ),
        )
        .orderBy(packCategories.displayOrder, packCategories.name);

      return categories.map(c => ({
        ...c,
        cardCount: Number(c.cardCount),
        templateCount: Number(c.templateCount),
      })) as PackCategoryWithStats[];
    } catch (error) {
      console.error('[CommunityPackService] Failed to get categories:', error);
      return [];
    }
  }

  /**
   * Create Category with Community Governance
   */
  static async createCategory(
    creatorUserId: string,
    request: CategoryCreationRequest,
  ): Promise<ServiceResult<{ categoryId: number }>> {
    try {
      if (!request.name?.trim()) {
        return { success: false, error: 'Category name is required' };
      }

      // Check for duplicate
      const existing = await db
        .select()
        .from(packCategories)
        .where(eq(packCategories.name, request.name.trim()))
        .limit(1);

      if (existing.length > 0) {
        return { success: false, error: 'Category name already exists' };
      }

      const slug = request.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');

      const [category] = await db
        .insert(packCategories)
        .values({
          name: request.name.trim(),
          slug,
          description: request.description?.trim(),
          longDescription: request.longDescription?.trim(),
          color: request.color || '#1976d2',
          icon: request.icon,
          bannerImage: request.bannerImage,
          displayOrder: request.displayOrder || 0,
          isCommunityCurated: request.isCommunityCurated || false,
          requiresApproval: request.requiresApproval || false,
          minVoteThreshold: request.minVoteThreshold || 10,
          tags: request.tags || [],
          createdById: creatorUserId,
        })
        .returning({ id: packCategories.id });

      return { success: true, data: { categoryId: category.id } };
    } catch (error) {
      console.error('[CommunityPackService] Failed to create category:', error);
      return { success: false, error: 'Failed to create category' };
    }
  }

  /**
   * Pool Management - List Available Card Pools
   */
  static async getCardPools(): Promise<
    Array<{
      id: number;
      name: string;
      slug: string;
      description: string | null;
      poolType: string;
      capacity: number | null;
      cardCount: number;
      isActive: boolean;
      allowUserSubmissions: boolean;
    }>
  > {
    try {
      const pools = await db
        .select({
          id: cardPools.id,
          name: cardPools.name,
          slug: cardPools.slug,
          description: cardPools.description,
          poolType: cardPools.poolType,
          capacity: cardPools.capacity,
          isActive: cardPools.isActive,
          allowUserSubmissions: cardPools.allowUserSubmissions,
          cardCount: sql<number>`(
            SELECT COUNT(*) FROM pool_cards
            WHERE pool_id = card_pools.id AND moderation_status = 'approved'
          )`.as('cardCount'),
        })
        .from(cardPools)
        .where(eq(cardPools.isActive, true))
        .orderBy(cardPools.name);

      return pools.map(p => ({
        ...p,
        cardCount: Number(p.cardCount),
      }));
    } catch (error) {
      console.error('[CommunityPackService] Failed to get pools:', error);
      return [];
    }
  }

  /**
   * Analytics and Usage Statistics
   */
  static async getPackAnalytics(
    templateId?: number,
    period: 'daily' | 'weekly' | 'monthly' = 'monthly',
  ): Promise<
    Array<{
      templateId: number;
      templateName: string | null;
      date: Date;
      period: string;
      packsCreated: number;
      packsClaimed: number;
      creditRevenue: number;
      successRate: string;
      avgProcessingTime: number;
    }>
  > {
    try {
      const conditions = [eq(packAnalytics.period, period)];
      if (templateId) {
        conditions.push(eq(packAnalytics.templateId, templateId));
      }

      const analytics = await db
        .select({
          templateId: packAnalytics.templateId,
          templateName: packTemplates.name,
          date: packAnalytics.date,
          period: packAnalytics.period,
          packsCreated: packAnalytics.packsCreated,
          packsClaimed: packAnalytics.packsClaimed,
          creditRevenue: packAnalytics.creditRevenue,
          successRate: packAnalytics.successRate,
          avgProcessingTime: packAnalytics.avgProcessingTime,
        })
        .from(packAnalytics)
        .leftJoin(packTemplates, eq(packAnalytics.templateId, packTemplates.id))
        .where(and(...conditions))
        .orderBy(desc(packAnalytics.date))
        .limit(100);

      return analytics as Array<{
        templateId: number;
        templateName: string | null;
        date: Date;
        period: string;
        packsCreated: number;
        packsClaimed: number;
        creditRevenue: number;
        successRate: string;
        avgProcessingTime: number;
      }>;
    } catch (error) {
      console.error('[CommunityPackService] Failed to get analytics:', error);
      return [];
    }
  }

  /**
   * Community Suggestion System
   */
  static async createPackSuggestion(
    userId: string,
    suggestion: {
      name: string;
      description?: string;
      packType:
        | 'manual'
        | 'themed'
        | 'custom'
        | 'community'
        | 'celebration'
        | 'rarity_blind';
      suggestedCardCount: number;
      suggestedDistribution: RarityDistribution;
    },
  ): Promise<ServiceResult<{ suggestionId: number }>> {
    try {
      const [result] = await db
        .insert(packSuggestions)
        .values({
          suggestedById: userId,
          name: suggestion.name,
          description: suggestion.description,
          packType: suggestion.packType,
          suggestedCardCount: suggestion.suggestedCardCount,
          suggestedDistribution: suggestion.suggestedDistribution,
          status: 'pending',
        })
        .returning({ id: packSuggestions.id });

      return { success: true, data: { suggestionId: result.id } };
    } catch (error) {
      console.error(
        '[CommunityPackService] Failed to create suggestion:',
        error,
      );
      return { success: false, error: 'Failed to create pack suggestion' };
    }
  }

  /**
   * Vote on Community Suggestion
   */
  static async voteOnSuggestion(
    userId: string,
    suggestionId: number,
    voteType: 'up' | 'down',
  ): Promise<ServiceResult<{ voteId: number }>> {
    try {
      // Check if user already voted
      const existingVote = await db
        .select()
        .from(packSuggestionVotes)
        .where(
          and(
            eq(packSuggestionVotes.suggestionId, suggestionId),
            eq(packSuggestionVotes.userId, userId),
          ),
        )
        .limit(1);

      if (existingVote.length > 0) {
        return {
          success: false,
          error: 'User already voted on this suggestion',
        };
      }

      const [vote] = await db
        .insert(packSuggestionVotes)
        .values({
          suggestionId,
          userId,
          voteType,
        })
        .returning({ id: packSuggestionVotes.id });

      return { success: true, data: { voteId: vote.id } };
    } catch (error) {
      console.error('[CommunityPackService] Failed to vote:', error);
      return { success: false, error: 'Failed to vote on suggestion' };
    }
  }
}
