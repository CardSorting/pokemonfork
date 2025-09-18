import { WELCOME_CREDITS } from '../constants';
import { notificationQueries } from '../db/queries/notifications';
import type { Notification } from '../db/schema';

export interface WelcomeNotification {
  type: 'welcome';
  title: string;
  message: string;
  credits: number;
  timestamp: Date;
}

export interface NotificationOptions {
  showInUI?: boolean;
  logToConsole?: boolean;
  persistent?: boolean;
}

export type NotificationType =
  | 'welcome'
  | 'follower'
  | 'like'
  | 'sale'
  | 'moderation';

export interface NotificationData {
  type: NotificationType;
  title: string;
  message: string;
  userId: string;
  fromUserId?: string;
  cardId?: number;
  listingId?: number;
}

/**
 * Enhanced notification service for user interactions and system events
 */
export const notificationService = {
  /**
   * Create a welcome notification for new users
   */
  createWelcomeNotification: async (
    userId: string,
    creditsAwarded: number = WELCOME_CREDITS,
    options: NotificationOptions = {},
  ): Promise<WelcomeNotification> => {
    const notification: WelcomeNotification = {
      type: 'welcome',
      title: '🎉 Welcome to PlayMore TCG!',
      message: `Get started with ${creditsAwarded} free credits! Open booster packs, create cards, and explore the marketplace.`,
      credits: creditsAwarded,
      timestamp: new Date(),
    };

    // Store in database if persistent
    if (options.persistent !== false) {
      await notificationQueries.create({
        userId,
        type: 'welcome',
        title: notification.title,
        message: notification.message,
      });
    }

    // Log to console if enabled (default true)
    if (options.logToConsole !== false) {
      console.log(
        `[Notification] Welcome ${userId}! 🎉 Awarded ${creditsAwarded} credits`,
      );
    }

    return notification;
  },

  /**
   * Create and store a notification in the database
   */
  createNotification: async (
    data: NotificationData,
  ): Promise<Notification | null> => {
    try {
      return await notificationQueries.create({
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        fromUserId: data.fromUserId,
        cardId: data.cardId,
        listingId: data.listingId,
      });
    } catch (error) {
      console.error('Failed to create notification:', error);
      return null;
    }
  },

  /**
   * Get notifications for a user
   */
  getUserNotifications: async (
    userId: string,
    options: { limit?: number; offset?: number; unreadOnly?: boolean } = {},
  ): Promise<Notification[]> => {
    return notificationQueries.list(userId, options);
  },

  /**
   * Get unread notification count for a user
   */
  getUnreadCount: async (userId: string): Promise<number> => {
    return notificationQueries.getUnreadCount(userId);
  },

  /**
   * Mark notifications as read
   */
  markAsRead: async (
    userId: string,
    notificationIds?: number[],
  ): Promise<boolean> => {
    return notificationQueries.markAsRead(userId, notificationIds);
  },

  /**
   * Create a follower notification
   */
  notifyNewFollower: async (
    followingUserId: string,
    followerUserId: string,
    followerUsername?: string,
  ): Promise<Notification | null> => {
    return notificationQueries.createFollowerNotification(
      followingUserId,
      followerUserId,
      followerUsername,
    );
  },

  /**
   * Create a like notification
   */
  notifyCardLiked: async (
    cardOwnerId: string,
    likerUserId: string,
    cardId: number,
    cardName?: string,
    likerUsername?: string,
  ): Promise<Notification | null> => {
    return notificationQueries.createLikeNotification(
      cardOwnerId,
      likerUserId,
      cardId,
      cardName,
      likerUsername,
    );
  },

  /**
   * Create a sale notification
   */
  notifyCardSold: async (
    sellerUserId: string,
    buyerUserId: string,
    listingId: number,
    cardName?: string,
    buyerUsername?: string,
    amount?: number,
  ): Promise<Notification | null> => {
    return notificationQueries.createSaleNotification(
      sellerUserId,
      buyerUserId,
      listingId,
      cardName,
      buyerUsername,
      amount,
    );
  },

  /**
   * Create a marketplace moderation notification
   */
  notifyMarketplaceModeration: async (
    sellerUserId: string,
    listingId: number,
    action: 'approved' | 'rejected',
    cardName?: string,
    reason?: string,
  ): Promise<Notification | null> => {
    const title =
      action === 'approved' ? '✅ Listing Approved!' : '❌ Listing Rejected';

    const message =
      action === 'approved'
        ? `Your ATC card "${
            cardName || 'listing'
          }" has been approved and is now live on the marketplace!`
        : `Your ATC card "${cardName || 'listing'}" was rejected. ${
            reason
              ? `Reason: ${reason}`
              : 'Please review the content and try again.'
          }`;

    return notificationService.createNotification({
      type: 'moderation',
      title,
      message,
      userId: sellerUserId,
      listingId,
    });
  },

  /**
   * Format credits for display
   */
  formatCredits: (amount: number): string => {
    return `${amount.toLocaleString()} credit${amount !== 1 ? 's' : ''}`;
  },

  /**
   * Get welcome message for API responses
   */
  getWelcomeMessage: (creditsAwarded: number): string => {
    return `🎉 Welcome to PlayMore TCG! You received ${notificationService.formatCredits(
      creditsAwarded,
    )} to get started!`;
  },

  /**
   * Get booster unlock message for new users
   */
  getBoosterUnlockMessage: (creditsAwarded: number): string => {
    const boosterCost = 25;
    const boostersAvailable = Math.floor(creditsAwarded / boosterCost);

    if (boostersAvailable > 0) {
      return `🎁 With your ${notificationService.formatCredits(
        creditsAwarded,
      )}, you can open ${boostersAvailable} booster pack${
        boostersAvailable !== 1 ? 's' : ''
      } right away!`;
    }

    return `You can purchase more credits to open booster packs and collect cards!`;
  },

  /**
   * Create onboarding tips for new users
   */
  getOnboardingTips: (): string[] => {
    return [
      '🃏 Open booster packs to discover new cards',
      '🎨 Create custom cards with our card editor',
      '🏪 Trade cards in the marketplace',
      '💰 Earn credits by selling your creations',
      '👥 Follow other players and see their collections',
    ];
  },
};
