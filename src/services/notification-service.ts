import { WELCOME_CREDITS } from '../constants';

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

/**
 * Simple notification service for user onboarding and welcome messages
 */
export const notificationService = {
  /**
   * Create a welcome notification for new users
   */
  createWelcomeNotification: (
    userId: string,
    creditsAwarded: number = WELCOME_CREDITS,
    options: NotificationOptions = {}
  ): WelcomeNotification => {
    const notification: WelcomeNotification = {
      type: 'welcome',
      title: '🎉 Welcome to PlayMore TCG!',
      message: `Get started with ${creditsAwarded} free credits! Open booster packs, create cards, and explore the marketplace.`,
      credits: creditsAwarded,
      timestamp: new Date(),
    };

    // Log to console if enabled (default true)
    if (options.logToConsole !== false) {
      console.log(`[Notification] Welcome ${userId}! 🎉 Awarded ${creditsAwarded} credits`);
    }

    return notification;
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
    return `🎉 Welcome to PlayMore TCG! You received ${notificationService.formatCredits(creditsAwarded)} to get started!`;
  },

  /**
   * Get booster unlock message for new users
   */
  getBoosterUnlockMessage: (creditsAwarded: number): string => {
    const boosterCost = 25;
    const boostersAvailable = Math.floor(creditsAwarded / boosterCost);
    
    if (boostersAvailable > 0) {
      return `🎁 With your ${notificationService.formatCredits(creditsAwarded)}, you can open ${boostersAvailable} booster pack${boostersAvailable !== 1 ? 's' : ''} right away!`;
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
