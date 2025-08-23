// Modern engagement tracking system for feed optimization
interface EngagementEvent {
  userId?: string;
  cardId: number;
  eventType:
    | 'view'
    | 'like'
    | 'unlike'
    | 'follow'
    | 'unfollow'
    | 'share'
    | 'click';
  timestamp: number;
  sessionId?: string;
  metadata?: {
    source: string;
    position: number;
    timeSpent?: number;
    deviceType?: string;
  };
}

interface UserEngagementProfile {
  userId: string;
  preferredTypes: Map<string, number>;
  activeHours: Map<number, number>;
  engagementVelocity: number;
  lastActivity: number;
  totalEngagements: number;
}

class EngagementTracker {
  private events: EngagementEvent[] = [];
  private userProfiles = new Map<string, UserEngagementProfile>();
  private maxEvents = 10000; // Keep last 10k events in memory

  // Track engagement event
  track(event: Omit<EngagementEvent, 'timestamp'>): void {
    const fullEvent: EngagementEvent = {
      ...event,
      timestamp: Date.now(),
    };

    this.events.push(fullEvent);

    // Maintain event limit
    if (this.events.length > this.maxEvents) {
      this.events = this.events.slice(-this.maxEvents);
    }

    // Update user profile
    if (event.userId) {
      this.updateUserProfile(fullEvent);
    }

    // Log for analytics (using structured logging)
    // eslint-disable-next-line no-console
    console.log(
      `📊 Engagement: ${event.eventType} on card ${event.cardId}${
        event.userId ? ` by user ${event.userId}` : ''
      }`,
    );
  }

  // Update user engagement profile
  private updateUserProfile(event: EngagementEvent): void {
    const userId = event.userId!;
    let profile = this.userProfiles.get(userId);

    if (!profile) {
      profile = {
        userId,
        preferredTypes: new Map(),
        activeHours: new Map(),
        engagementVelocity: 0,
        lastActivity: Date.now(),
        totalEngagements: 0,
      };
      this.userProfiles.set(userId, profile);
    }

    // Update engagement count
    profile.totalEngagements++;
    profile.lastActivity = event.timestamp;

    // Track preferred content types (if we have card type info)
    if (event.metadata?.source) {
      const currentCount =
        profile.preferredTypes.get(event.metadata.source) || 0;
      profile.preferredTypes.set(event.metadata.source, currentCount + 1);
    }

    // Track active hours
    const hour = new Date(event.timestamp).getHours();
    const currentHourCount = profile.activeHours.get(hour) || 0;
    profile.activeHours.set(hour, currentHourCount + 1);

    // Calculate engagement velocity (engagements per hour)
    const hoursSinceFirstActivity =
      (event.timestamp - profile.lastActivity) / (1000 * 60 * 60);
    if (hoursSinceFirstActivity > 0) {
      profile.engagementVelocity =
        profile.totalEngagements / hoursSinceFirstActivity;
    }
  }

  // Get user engagement profile
  getUserProfile(userId: string): UserEngagementProfile | null {
    return this.userProfiles.get(userId) || null;
  }

  // Get engagement statistics for a card
  getCardEngagement(cardId: number): {
    totalViews: number;
    totalLikes: number;
    totalShares: number;
    engagementRate: number;
    recentActivity: number;
  } {
    const cardEvents = this.events.filter(e => e.cardId === cardId);
    const now = Date.now();
    const oneDayAgo = now - 24 * 60 * 60 * 1000;

    const totalViews = cardEvents.filter(e => e.eventType === 'view').length;
    const totalLikes = cardEvents.filter(e => e.eventType === 'like').length;
    const totalShares = cardEvents.filter(e => e.eventType === 'share').length;
    const recentActivity = cardEvents.filter(
      e => e.timestamp > oneDayAgo,
    ).length;

    const engagementRate = totalViews > 0 ? (totalLikes / totalViews) * 100 : 0;

    return {
      totalViews,
      totalLikes,
      totalShares,
      engagementRate,
      recentActivity,
    };
  }

  // Get trending cards based on recent engagement
  getTrendingCards(hours = 24): Array<{ cardId: number; engagement: number }> {
    const cutoff = Date.now() - hours * 60 * 60 * 1000;
    const recentEvents = this.events.filter(e => e.timestamp > cutoff);

    const cardEngagement = new Map<number, number>();

    recentEvents.forEach(event => {
      const current = cardEngagement.get(event.cardId) || 0;
      const weight = this.getEventWeight(event.eventType);
      cardEngagement.set(event.cardId, current + weight);
    });

    return Array.from(cardEngagement.entries())
      .map(([cardId, engagement]) => ({ cardId, engagement }))
      .sort((a, b) => b.engagement - a.engagement)
      .slice(0, 50);
  }

  // Get event weight for trending calculation
  private getEventWeight(eventType: string): number {
    switch (eventType) {
      case 'like':
        return 10;
      case 'share':
        return 15;
      case 'follow':
        return 20;
      case 'view':
        return 1;
      case 'click':
        return 5;
      default:
        return 1;
    }
  }

  // Get user's preferred content types
  getUserPreferences(userId: string): Map<string, number> {
    const profile = this.getUserProfile(userId);
    return profile?.preferredTypes || new Map();
  }

  // Get user's active hours
  getUserActiveHours(userId: string): Map<number, number> {
    const profile = this.getUserProfile(userId);
    return profile?.activeHours || new Map();
  }

  // Get engagement statistics
  getStats(): {
    totalEvents: number;
    activeUsers: number;
    totalEngagements: number;
    averageEngagementVelocity: number;
  } {
    const totalEvents = this.events.length;
    const activeUsers = this.userProfiles.size;
    const totalEngagements = Array.from(this.userProfiles.values()).reduce(
      (sum, profile) => sum + profile.totalEngagements,
      0,
    );

    const averageEngagementVelocity =
      Array.from(this.userProfiles.values()).reduce(
        (sum, profile) => sum + profile.engagementVelocity,
        0,
      ) / activeUsers || 0;

    return {
      totalEvents,
      activeUsers,
      totalEngagements,
      averageEngagementVelocity,
    };
  }

  // Clear old events (cleanup)
  cleanup(maxAgeHours = 168): void {
    // 1 week default
    const cutoff = Date.now() - maxAgeHours * 60 * 60 * 1000;
    this.events = this.events.filter(e => e.timestamp > cutoff);
  }
}

// Global engagement tracker instance
export const engagementTracker = new EngagementTracker();

// Helper functions for tracking
export function trackEngagement(
  event: Omit<EngagementEvent, 'timestamp'>,
): void {
  engagementTracker.track(event);
}

export function trackCardView(
  cardId: number,
  userId?: string,
  metadata?: EngagementEvent['metadata'],
): void {
  trackEngagement({
    cardId,
    userId,
    eventType: 'view',
    metadata,
  });
}

export function trackCardLike(
  cardId: number,
  userId?: string,
  metadata?: EngagementEvent['metadata'],
): void {
  trackEngagement({
    cardId,
    userId,
    eventType: 'like',
    metadata,
  });
}

export function trackCardShare(
  cardId: number,
  userId?: string,
  metadata?: EngagementEvent['metadata'],
): void {
  trackEngagement({
    cardId,
    userId,
    eventType: 'share',
    metadata,
  });
}

// Get engagement insights for feed optimization
export function getEngagementInsights(userId?: string) {
  if (!userId) {
    return {
      trendingCards: engagementTracker.getTrendingCards(),
      stats: engagementTracker.getStats(),
    };
  }

  return {
    userProfile: engagementTracker.getUserProfile(userId),
    userPreferences: engagementTracker.getUserPreferences(userId),
    userActiveHours: engagementTracker.getUserActiveHours(userId),
    trendingCards: engagementTracker.getTrendingCards(),
  };
}
