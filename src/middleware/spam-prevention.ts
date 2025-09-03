import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../auth';
import { check } from 'leo-profanity';

// Spam prevention configuration
export interface SpamPreventionConfig {
  // Rate limiting
  maxRequestsPerMinute: number;
  maxRequestsPerHour: number;
  maxRequestsPerDay: number;
  
  // Content validation
  minContentLength: number;
  maxContentLength: number;
  maxRepetitiveCharacters: number;
  maxRepetitiveWords: number;
  
  // Suspicious pattern detection
  suspiciousPatterns: RegExp[];
  spamKeywords: string[];
  
  // User behavior analysis
  maxFailedAttempts: number;
  suspiciousUserAgentPatterns: RegExp[];
  
  // Image validation
  maxImageSize: number; // in bytes
  allowedImageTypes: string[];
  
  // Intelligent features
  enableAdaptiveThresholds: boolean;
  enableUserReputation: boolean;
  enableContentQualityScoring: boolean;
  enableBehavioralAnalysis: boolean;
  enableAnomalyDetection: boolean;
  
  // Profanity detection
  enableProfanityFilter: boolean;
  profanityAction: 'block' | 'flag' | 'warn'; // What to do when profanity is detected
  profanityThreshold: number; // How many profane words before action (0 = any profanity)
}

// Default configuration
export const defaultSpamConfig: SpamPreventionConfig = {
  maxRequestsPerMinute: 10,
  maxRequestsPerHour: 100,
  maxRequestsPerDay: 1000,
  minContentLength: 10,
  maxContentLength: 10000,
  maxRepetitiveCharacters: 5,
  maxRepetitiveWords: 3,
  suspiciousPatterns: [
    /(.)\1{5,}/, // 6+ repeated characters
    /(test|spam|fake|dummy|temp|tmp|asdf|qwerty|123|abc){3,}/i, // Repeated spam words
    /^[a-z]+$/i, // All letters (too generic)
    /^[0-9]+$/, // All numbers
  ],
  spamKeywords: [
    'test', 'spam', 'fake', 'dummy', 'temp', 'tmp', 'asdf', 'qwerty', '123', 'abc',
    'word', 'text', 'description', 'sample', 'example', 'placeholder'
  ],
  maxFailedAttempts: 5,
  suspiciousUserAgentPatterns: [
    /bot/i, /crawler/i, /spider/i, /scraper/i, /curl/i, /wget/i, /python/i, /node/i,
    /postman/i, /insomnia/i, /httpie/i, /httpx/i, /requests/i
  ],
  maxImageSize: 10 * 1024 * 1024, // 10MB
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  enableAdaptiveThresholds: true,
  enableUserReputation: true,
  enableContentQualityScoring: true,
  enableBehavioralAnalysis: true,
  enableAnomalyDetection: true,
  enableProfanityFilter: true,
  profanityAction: 'block',
  profanityThreshold: 0,
};

// Enhanced user behavior tracking with reputation scoring
interface UserBehaviorProfile {
  userId: string;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  suspiciousFlags: number;
  lastActivity: number;
  reputationScore: number; // 0-100, higher is better
  contentQualityScores: number[]; // Rolling average of content quality
  behavioralPatterns: {
    requestTiming: number[]; // Time between requests
    contentVariety: number; // Diversity of content
    errorPatterns: string[]; // Types of errors encountered
    suspiciousActions: string[]; // Suspicious behaviors detected
  };
  adaptiveThresholds: {
    rateLimitMultiplier: number; // Adjusts rate limits based on reputation
    contentQualityThreshold: number; // Minimum quality score required
    suspiciousFlagThreshold: number; // How many flags before action
  };
}

// Content quality scoring interface
interface ContentQualityMetrics {
  readability: number; // 0-100
  uniqueness: number; // 0-100
  complexity: number; // 0-100
  relevance: number; // 0-100
  overallScore: number; // 0-100
}

// Anomaly detection interface
interface AnomalyScore {
  timingAnomaly: number; // 0-100, higher = more anomalous
  contentAnomaly: number; // 0-100, higher = more anomalous
  behaviorAnomaly: number; // 0-100, higher = more anomalous
  overallAnomaly: number; // 0-100, higher = more anomalous
}

// In-memory stores for rate limiting and user behavior tracking
// In production, use Redis or similar persistent storage
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();
const userBehaviorStore = new Map<string, UserBehaviorProfile>();

// Clean up old entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of rateLimitStore.entries()) {
    if (now > value.resetTime) {
      rateLimitStore.delete(key);
    }
  }
  for (const [key, value] of userBehaviorStore.entries()) {
    if (now > value.lastActivity + (24 * 60 * 60 * 1000)) { // 24 hours
      userBehaviorStore.delete(key);
    }
  }
}, 5 * 60 * 1000); // Clean up every 5 minutes

export class SpamPreventionError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 429,
    public retryAfter?: number
  ) {
    super(message);
    this.name = 'SpamPreventionError';
  }
}

/**
 * Detect profanity in content using leo-profanity
 */
function detectProfanity(content: string, config: SpamPreventionConfig): { hasProfanity: boolean; profaneWords: string[]; action: 'block' | 'flag' | 'warn' } {
  if (!config.enableProfanityFilter) {
    return { hasProfanity: false, profaneWords: [], action: 'warn' };
  }

  // Check for profanity using leo-profanity
  const profaneWords: string[] = [];
  const words = content.toLowerCase().split(/\s+/);
  
  words.forEach(word => {
    // Clean the word (remove punctuation)
    const cleanWord = word.replace(/[^\w]/g, '');
    if (cleanWord && check(cleanWord)) {
      profaneWords.push(cleanWord);
    }
  });

  const hasProfanity = profaneWords.length > config.profanityThreshold;
  
  return {
    hasProfanity,
    profaneWords: [...new Set(profaneWords)], // Remove duplicates
    action: config.profanityAction
  };
}

/**
 * Calculate content quality score using multiple metrics
 */
function calculateContentQuality(content: string): ContentQualityMetrics {
  const words = content.trim().split(/\s+/);
  const uniqueWords = new Set(words.map(w => w.toLowerCase()));
  
  // Readability score (Flesch Reading Ease approximation)
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const syllables = content.toLowerCase().replace(/[^a-z]/g, '').length * 0.4; // Approximation
  const readability = Math.max(0, Math.min(100, 206.835 - (1.015 * words.length / sentences.length) - (84.6 * syllables / words.length)));
  
  // Uniqueness score (vocabulary diversity)
  const uniqueness = words.length > 0 ? (uniqueWords.size / words.length) * 100 : 0;
  
  // Complexity score (word length and variety)
  const avgWordLength = words.reduce((sum, word) => sum + word.length, 0) / words.length;
  const complexity = Math.min(100, (avgWordLength - 3) * 20 + (uniqueWords.size / words.length) * 50);
  
  // Relevance score (based on content length and structure)
  const relevance = Math.min(100, Math.max(0, (content.length / 100) * 30 + (sentences.length / 5) * 20 + (uniqueWords.size / 10) * 50));
  
  // Overall score (weighted average)
  const overallScore = (readability * 0.25 + uniqueness * 0.25 + complexity * 0.25 + relevance * 0.25);
  
  return {
    readability: Math.round(readability),
    uniqueness: Math.round(uniqueness),
    complexity: Math.round(complexity),
    relevance: Math.round(relevance),
    overallScore: Math.round(overallScore)
  };
}

/**
 * Detect anomalies in user behavior and content
 */
function detectAnomalies(
  userProfile: UserBehaviorProfile,
  request: NextRequest,
  content?: string
): AnomalyScore {
  const now = Date.now();
  
  // Timing anomaly detection
  const recentRequests = userProfile.behavioralPatterns.requestTiming.slice(-10);
  const avgTiming = recentRequests.length > 0 ? recentRequests.reduce((a, b) => a + b, 0) / recentRequests.length : 1000;
  const currentTiming = userProfile.lastActivity > 0 ? now - userProfile.lastActivity : 1000;
  const timingAnomaly = Math.min(100, Math.abs(currentTiming - avgTiming) / avgTiming * 100);
  
  // Content anomaly detection
  let contentAnomaly = 0;
  if (content && userProfile.contentQualityScores.length > 0) {
    const avgQuality = userProfile.contentQualityScores.reduce((a, b) => a + b, 0) / userProfile.contentQualityScores.length;
    const currentQuality = calculateContentQuality(content).overallScore;
    contentAnomaly = Math.min(100, Math.abs(currentQuality - avgQuality) / avgQuality * 100);
  }
  
  // Behavioral anomaly detection
  const behaviorAnomaly = Math.min(100, 
    (userProfile.suspiciousFlags / 10) * 50 + 
    (userProfile.failedRequests / Math.max(userProfile.totalRequests, 1)) * 100
  );
  
  // Overall anomaly score
  const overallAnomaly = (timingAnomaly * 0.3 + contentAnomaly * 0.4 + behaviorAnomaly * 0.3);
  
  return {
    timingAnomaly: Math.round(timingAnomaly),
    contentAnomaly: Math.round(contentAnomaly),
    behaviorAnomaly: Math.round(behaviorAnomaly),
    overallAnomaly: Math.round(overallAnomaly)
  };
}

/**
 * Calculate user reputation score based on behavior
 */
function calculateUserReputation(profile: UserBehaviorProfile): number {
  const successRate = profile.totalRequests > 0 ? profile.successfulRequests / profile.totalRequests : 0;
  const suspiciousPenalty = profile.suspiciousFlags * 10;
  const qualityBonus = profile.contentQualityScores.length > 0 ? 
    profile.contentQualityScores.reduce((a, b) => a + b, 0) / profile.contentQualityScores.length / 2 : 0;
  
  let reputation = 50; // Base score
  
  // Success rate impact
  reputation += successRate * 30;
  
  // Suspicious behavior penalty
  reputation -= suspiciousPenalty;
  
  // Content quality bonus
  reputation += qualityBonus;
  
  // Activity bonus (active users get slight bonus)
  const daysSinceLastActivity = (Date.now() - profile.lastActivity) / (24 * 60 * 60 * 1000);
  if (daysSinceLastActivity < 7) reputation += 5;
  
  return Math.max(0, Math.min(100, reputation));
}

/**
 * Get or create user behavior profile
 */
function getUserProfile(userId: string): UserBehaviorProfile {
  let profile = userBehaviorStore.get(userId);
  
  if (!profile) {
    profile = {
      userId,
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      suspiciousFlags: 0,
      lastActivity: Date.now(),
      reputationScore: 50, // Default neutral reputation
      contentQualityScores: [],
      behavioralPatterns: {
        requestTiming: [],
        contentVariety: 0,
        errorPatterns: [],
        suspiciousActions: []
      },
      adaptiveThresholds: {
        rateLimitMultiplier: 1.0,
        contentQualityThreshold: 30,
        suspiciousFlagThreshold: 5
      }
    };
    userBehaviorStore.set(userId, profile);
  }
  
  return profile;
}

/**
 * Update user profile with new activity
 */
function updateUserProfile(
  userId: string, 
  success: boolean, 
  contentQuality?: number,
  suspiciousAction?: string
): void {
  const profile = getUserProfile(userId);
  const now = Date.now();
  
  profile.totalRequests++;
  profile.lastActivity = now;
  
  if (success) {
    profile.successfulRequests++;
  } else {
    profile.failedRequests++;
  }
  
  if (contentQuality !== undefined) {
    profile.contentQualityScores.push(contentQuality);
    // Keep only last 20 scores for rolling average
    if (profile.contentQualityScores.length > 20) {
      profile.contentQualityScores.shift();
    }
  }
  
  if (suspiciousAction) {
    profile.suspiciousFlags++;
    profile.behavioralPatterns.suspiciousActions.push(suspiciousAction);
  }
  
  // Update reputation score
  profile.reputationScore = calculateUserReputation(profile);
  
  // Update adaptive thresholds based on reputation
  if (profile.reputationScore > 80) {
    profile.adaptiveThresholds.rateLimitMultiplier = 1.5; // Trusted users get higher limits
    profile.adaptiveThresholds.contentQualityThreshold = 20; // Lower quality threshold for trusted users
  } else if (profile.reputationScore < 30) {
    profile.adaptiveThresholds.rateLimitMultiplier = 0.5; // Suspicious users get lower limits
    profile.adaptiveThresholds.contentQualityThreshold = 50; // Higher quality threshold for suspicious users
  } else {
    profile.adaptiveThresholds.rateLimitMultiplier = 1.0; // Default for average users
    profile.adaptiveThresholds.contentQualityThreshold = 30;
  }
  
  userBehaviorStore.set(userId, profile);
}

/**
 * Check rate limits with adaptive thresholds
 */
function checkRateLimit(userId: string, config: SpamPreventionConfig): { allowed: boolean; remaining: number; resetTime: number } {
  const now = Date.now();
  const profile = getUserProfile(userId);
  const multiplier = profile.adaptiveThresholds.rateLimitMultiplier;
  
  const minuteKey = `${userId}:minute:${Math.floor(now / (60 * 1000))}`;
  const hourKey = `${userId}:hour:${Math.floor(now / (60 * 60 * 1000))}`;
  const dayKey = `${userId}:day:${Math.floor(now / (24 * 60 * 60 * 1000))}`;

  // Apply adaptive thresholds
  const adjustedMinuteLimit = Math.round(config.maxRequestsPerMinute * multiplier);
  const adjustedHourLimit = Math.round(config.maxRequestsPerHour * multiplier);
  const adjustedDayLimit = Math.round(config.maxRequestsPerDay * multiplier);

  // Check per-minute rate limit
  const minuteLimit = rateLimitStore.get(minuteKey);
  if (!minuteLimit || now > minuteLimit.resetTime) {
    rateLimitStore.set(minuteKey, { count: 1, resetTime: now + (60 * 1000) });
  } else if (minuteLimit.count >= adjustedMinuteLimit) {
    return { allowed: false, remaining: 0, resetTime: minuteLimit.resetTime };
  } else {
    minuteLimit.count++;
  }

  // Check per-hour rate limit
  const hourLimit = rateLimitStore.get(hourKey);
  if (!hourLimit || now > hourLimit.resetTime) {
    rateLimitStore.set(hourKey, { count: 1, resetTime: now + (60 * 60 * 1000) });
  } else if (hourLimit.count >= adjustedHourLimit) {
    return { allowed: false, remaining: 0, resetTime: hourLimit.resetTime };
  } else {
    hourLimit.count++;
  }

  // Check per-day rate limit
  const dayLimit = rateLimitStore.get(dayKey);
  if (!dayLimit || now > dayLimit.resetTime) {
    rateLimitStore.set(dayKey, { count: 1, resetTime: now + (24 * 60 * 60 * 1000) });
  } else if (dayLimit.count >= adjustedDayLimit) {
    return { allowed: false, remaining: 0, resetTime: dayLimit.resetTime };
  } else {
    dayLimit.count++;
  }

  // Calculate remaining requests for the current minute
  const currentMinute = rateLimitStore.get(minuteKey);
  const remaining = currentMinute ? adjustedMinuteLimit - currentMinute.count : adjustedMinuteLimit;

  return { allowed: true, remaining, resetTime: now + (60 * 1000) };
}

/**
 * Analyze user behavior for suspicious activity with enhanced intelligence
 */
function analyzeUserBehavior(userId: string, request: NextRequest, config: SpamPreventionConfig): { suspicious: boolean; reason?: string; anomalyScore?: number } {
  const userAgent = request.headers.get('user-agent') || '';
  const clientIP = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
  const profile = getUserProfile(userId);
  
  // Check user agent for suspicious patterns
  if (config.suspiciousUserAgentPatterns.some(pattern => pattern.test(userAgent))) {
    updateUserProfile(userId, false, undefined, 'suspicious_user_agent');
    return { suspicious: true, reason: 'Suspicious user agent detected' };
  }

  // Check for rapid-fire requests with adaptive thresholds
  const now = Date.now();
  const timeSinceLastAttempt = profile.lastActivity > 0 ? now - profile.lastActivity : 1000;
  const rapidFireThreshold = profile.reputationScore > 80 ? 50 : 100; // Trusted users get more lenient threshold
  
  if (timeSinceLastAttempt < rapidFireThreshold) {
    updateUserProfile(userId, false, undefined, 'rapid_fire_requests');
    return { suspicious: true, reason: 'Rapid-fire requests detected' };
  }

  // Anomaly detection
  const anomalyScore = detectAnomalies(profile, request);
  if (anomalyScore.overallAnomaly > 80) {
    updateUserProfile(userId, false, undefined, 'high_anomaly_score');
    return { 
      suspicious: true, 
      reason: 'Unusual behavior pattern detected',
      anomalyScore: anomalyScore.overallAnomaly
    };
  }

  // Update user behavior tracking
  profile.behavioralPatterns.requestTiming.push(timeSinceLastAttempt);
  if (profile.behavioralPatterns.requestTiming.length > 20) {
    profile.behavioralPatterns.requestTiming.shift();
  }

  return { suspicious: false };
}

/**
 * Validate content with intelligent quality scoring and profanity detection
 */
function validateContent(content: string, config: SpamPreventionConfig, userId?: string): { isValid: boolean; errors: string[]; qualityScore?: number; profanityCheck?: { hasProfanity: boolean; profaneWords: string[]; action: 'block' | 'flag' | 'warn' } } {
  const errors: string[] = [];

  if (!content || typeof content !== 'string') {
    errors.push('Content is required and must be a string');
    return { isValid: false, errors };
  }

  const trimmedContent = content.trim();

  // Basic validation
  if (trimmedContent.length < config.minContentLength) {
    errors.push(`Content must be at least ${config.minContentLength} characters long`);
  }

  if (trimmedContent.length > config.maxContentLength) {
    errors.push(`Content must be ${config.maxContentLength} characters or less`);
  }

  // Intelligent content quality scoring
  let qualityScore: number | undefined;
  if (config.enableContentQualityScoring) {
    const qualityMetrics = calculateContentQuality(trimmedContent);
    qualityScore = qualityMetrics.overallScore;
    
    // Adaptive quality threshold based on user reputation
    if (userId) {
      const profile = getUserProfile(userId);
      const requiredQuality = profile.adaptiveThresholds.contentQualityThreshold;
      
      if (qualityScore < requiredQuality) {
        errors.push(`Content quality score (${qualityScore}) is below the required threshold (${requiredQuality})`);
      }
    }
  }

  // Enhanced pattern detection with machine learning concepts
  if (config.enableAnomalyDetection) {
    // Check for repetitive characters with adaptive thresholds
    const repetitiveCharThreshold = content.length > 100 ? 6 : 4; // Longer content gets more lenient
    if (new RegExp(`(.)\\1{${repetitiveCharThreshold},}`).test(trimmedContent)) {
      errors.push(`Content contains too many repeated characters (max: ${repetitiveCharThreshold})`);
    }

    // Check for suspicious patterns with weighted scoring
    let patternScore = 0;
    config.suspiciousPatterns.forEach((pattern, index) => {
      if (pattern.test(trimmedContent)) {
        patternScore += (index + 1) * 10; // Weight patterns by importance
      }
    });
    
    if (patternScore > 50) {
      errors.push('Content matches multiple suspicious patterns');
    }
  }

  // Spam keyword detection with context awareness
  const contentLower = trimmedContent.toLowerCase();
  const foundSpamKeywords = config.spamKeywords.filter(keyword => 
    contentLower.includes(keyword.toLowerCase())
  );
  
  // Adaptive keyword threshold based on content length
  const keywordThreshold = Math.max(1, Math.floor(content.length / 100));
  if (foundSpamKeywords.length >= keywordThreshold) {
    errors.push(`Content contains too many spam keywords: ${foundSpamKeywords.join(', ')}`);
  }

  // Intelligent repetitive word detection
  const words = trimmedContent.split(/\s+/);
  const uniqueWords = new Set(words.map(w => w.toLowerCase()));
  const uniqueRatio = words.length > 0 ? uniqueWords.size / words.length : 1;
  
  // Adaptive threshold based on content length
  const minUniqueRatio = words.length > 20 ? 0.4 : words.length > 10 ? 0.5 : 0.6;
  if (uniqueRatio < minUniqueRatio) {
    errors.push('Content appears to contain repetitive words');
  }

  // Profanity detection
  const profanityCheck = detectProfanity(trimmedContent, config);
  
  if (profanityCheck.hasProfanity) {
    if (profanityCheck.action === 'block') {
      errors.push(`Content contains inappropriate language: ${profanityCheck.profaneWords.join(', ')}`);
    } else if (profanityCheck.action === 'warn') {
      errors.push(`Content contains inappropriate language. Please review your submission.`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    qualityScore,
    profanityCheck
  };
}

/**
 * Main spam prevention middleware with enhanced intelligence
 */
export async function withSpamPrevention(
  handler: (request: NextRequest, user: any) => Promise<NextResponse>,
  config: SpamPreventionConfig = defaultSpamConfig,
  options: {
    requireAuth?: boolean;
    validateContent?: boolean;
    contentField?: string;
  } = {}
) {
  const { requireAuth = true, validateContent: shouldValidateContent = true, contentField = 'description' } = options;

  return async (request: NextRequest): Promise<NextResponse> => {
    try {
      // Authentication check
      let user = null;
      if (requireAuth) {
        const session = await auth();
        if (!session?.user?.id) {
          return NextResponse.json(
            { error: 'Authentication required' },
            { status: 401 }
          );
        }
        user = session.user;
      }

      // Enhanced user behavior analysis
      if (user && user.id) {
        const behavior = analyzeUserBehavior(user.id, request, config);
        if (behavior.suspicious) {
          console.warn(`[SpamPrevention] Suspicious behavior detected for user ${user.id}: ${behavior.reason || 'Unknown reason'}${behavior.anomalyScore ? ` (Anomaly: ${behavior.anomalyScore})` : ''}`);
          
          // Update user profile with suspicious action
          if (user.id) {
            updateUserProfile(user.id, false, undefined, behavior.reason || 'suspicious_behavior');
          }
          
          // Return appropriate error response
          return NextResponse.json(
            {
              error: 'Suspicious activity detected',
              message: 'Your request has been flagged for review. Please try again later.',
              reason: behavior.reason || 'Unknown reason',
              anomalyScore: behavior.anomalyScore,
            },
            { status: 403 }
          );
        }
      }

      // Intelligent rate limiting with adaptive thresholds
      if (user && user.id) {
        const rateLimit = checkRateLimit(user.id, config);
        if (!rateLimit.allowed) {
          const retryAfter = Math.ceil((rateLimit.resetTime - Date.now()) / 1000);
          
          return NextResponse.json(
            {
              error: 'Rate limit exceeded',
              message: 'Too many requests. Please wait before making more requests.',
              retryAfter,
              resetTime: rateLimit.resetTime,
            },
            {
              status: 429,
              headers: {
                'X-RateLimit-Reset': rateLimit.resetTime.toString(),
                'Retry-After': retryAfter.toString(),
              }
            }
          );
        }
      }

      // Intelligent content validation with quality scoring and profanity detection
      if (shouldValidateContent && request.method === 'POST') {
        try {
          const body = await request.json();
          const content = body[contentField || 'content'] || body.content || body.text || body.description;
          
          if (content) {
            const contentValidation = validateContent(content, config, user?.id);
            if (!contentValidation.isValid) {
              // Update user profile with failed validation
              if (user && user.id) {
                updateUserProfile(user.id, false, contentValidation.qualityScore, 'content_validation_failed');
              }
              
              // Check if profanity was detected
              let errorMessage = 'Content validation failed';
              let errorDetails = contentValidation.errors;
              
              if (contentValidation.profanityCheck?.hasProfanity) {
                if (contentValidation.profanityCheck.action === 'block') {
                  errorMessage = 'Content contains inappropriate language';
                  errorDetails = contentValidation.errors.filter((error: string) => error.includes('inappropriate language'));
                } else if (contentValidation.profanityCheck.action === 'warn') {
                  errorMessage = 'Content validation failed - please review for inappropriate language';
                }
              }
              
              return NextResponse.json(
                {
                  error: errorMessage,
                  message: 'Content does not meet quality standards',
                  details: errorDetails,
                  qualityScore: contentValidation.qualityScore,
                  profanityDetected: contentValidation.profanityCheck?.hasProfanity || false,
                  profaneWords: contentValidation.profanityCheck?.profaneWords || [],
                },
                { status: 400 }
              );
            }
            
            // Update user profile with successful validation
            if (user && user.id && contentValidation.qualityScore !== undefined) {
              updateUserProfile(user.id, true, contentValidation.qualityScore);
            }
            
            // Log profanity detection for monitoring (even if not blocked)
            if (contentValidation.profanityCheck?.hasProfanity && contentValidation.profanityCheck.action === 'flag') {
              console.warn(`[SpamPrevention] Profanity flagged for user ${user?.id}: ${contentValidation.profanityCheck.profaneWords.join(', ')}`);
            }
          }
        } catch (error: any) {
          // If JSON parsing fails, continue (might be form data)
          console.warn('[SpamPrevention] Failed to parse request body for content validation:', error);
        }
      }

      // Call the actual handler
      const response = await handler(request, user);
      
      // Update user profile with successful request
      if (user && user.id) {
        updateUserProfile(user.id, true);
      }
      
      return response;

    } catch (error: any) {
      console.error('[SpamPrevention] Error in spam prevention middleware:', error);
      
      if (error instanceof SpamPreventionError) {
        return NextResponse.json(
          {
            error: error.message,
            code: error.code,
            retryAfter: error.retryAfter,
          },
          { 
            status: error.statusCode,
            headers: error.retryAfter ? { 'Retry-After': error.retryAfter.toString() } : {}
          }
        );
      }

      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  };
}

/**
 * Utility function to check if a user is marked as suspicious
 */
export function isUserSuspicious(userId: string): boolean {
  const userBehavior = userBehaviorStore.get(userId);
  return (userBehavior?.suspiciousFlags || 0) > (userBehavior?.adaptiveThresholds.suspiciousFlagThreshold || 5);
}

/**
 * Utility function to mark a user as suspicious
 */
export function markUserSuspicious(userId: string, reason?: string): void {
  const userBehavior = userBehaviorStore.get(userId) || getUserProfile(userId);
  userBehavior.suspiciousFlags++;
  if (reason) {
    userBehavior.behavioralPatterns.suspiciousActions.push(reason);
  }
  userBehaviorStore.set(userId, userBehavior);
  
  if (reason) {
    console.warn(`[SpamPrevention] User ${userId} marked as suspicious: ${reason}`);
  }
}

/**
 * Utility function to reset user behavior tracking
 */
export function resetUserBehavior(userId: string): void {
  userBehaviorStore.delete(userId);
}

/**
 * Get current rate limit status for a user with reputation info
 */
export function getUserRateLimitStatus(userId: string): {
  remaining: number;
  resetTime: number;
  suspicious: boolean;
  reputationScore: number;
  contentQualityThreshold: number;
  rateLimitMultiplier: number;
} {
  const now = Date.now();
  const minuteKey = `${userId}:minute:${Math.floor(now / (60 * 1000))}`;
  const minuteLimit = rateLimitStore.get(minuteKey);
  const userBehavior = getUserProfile(userId);
  
  return {
    remaining: minuteLimit ? Math.round(defaultSpamConfig.maxRequestsPerMinute * userBehavior.adaptiveThresholds.rateLimitMultiplier) - minuteLimit.count : Math.round(defaultSpamConfig.maxRequestsPerMinute * userBehavior.adaptiveThresholds.rateLimitMultiplier),
    resetTime: minuteLimit ? minuteLimit.resetTime : now + (60 * 1000),
    suspicious: userBehavior.suspiciousFlags > userBehavior.adaptiveThresholds.suspiciousFlagThreshold,
    reputationScore: userBehavior.reputationScore,
    contentQualityThreshold: userBehavior.adaptiveThresholds.contentQualityThreshold,
    rateLimitMultiplier: userBehavior.adaptiveThresholds.rateLimitMultiplier
  };
}

/**
 * Get comprehensive user behavior analytics
 */
export function getUserBehaviorAnalytics(userId: string): {
  profile: UserBehaviorProfile;
  contentQualityTrend: number[];
  behavioralPatterns: any;
  anomalyScore?: AnomalyScore;
} {
  const profile = getUserProfile(userId);
  const anomalyScore = detectAnomalies(profile, {} as NextRequest);
  
  return {
    profile,
    contentQualityTrend: profile.contentQualityScores,
    behavioralPatterns: profile.behavioralPatterns,
    anomalyScore
  };
}
