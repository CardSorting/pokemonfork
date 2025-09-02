import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../auth';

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
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
};

// In-memory stores for rate limiting and user behavior tracking
// In production, use Redis or similar persistent storage
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();
const userBehaviorStore = new Map<string, { failedAttempts: number; lastAttempt: number; suspicious: boolean }>();

// Clean up old entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of rateLimitStore.entries()) {
    if (now > value.resetTime) {
      rateLimitStore.delete(key);
    }
  }
  for (const [key, value] of userBehaviorStore.entries()) {
    if (now > value.lastAttempt + (24 * 60 * 60 * 1000)) { // 24 hours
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
 * Check rate limits for a user
 */
function checkRateLimit(userId: string, config: SpamPreventionConfig): { allowed: boolean; remaining: number; resetTime: number } {
  const now = Date.now();
  const minuteKey = `${userId}:minute:${Math.floor(now / (60 * 1000))}`;
  const hourKey = `${userId}:hour:${Math.floor(now / (60 * 60 * 1000))}`;
  const dayKey = `${userId}:day:${Math.floor(now / (24 * 60 * 60 * 1000))}`;

  // Check per-minute rate limit
  const minuteLimit = rateLimitStore.get(minuteKey);
  if (!minuteLimit || now > minuteLimit.resetTime) {
    rateLimitStore.set(minuteKey, { count: 1, resetTime: now + (60 * 1000) });
  } else if (minuteLimit.count >= config.maxRequestsPerMinute) {
    return { allowed: false, remaining: 0, resetTime: minuteLimit.resetTime };
  } else {
    minuteLimit.count++;
  }

  // Check per-hour rate limit
  const hourLimit = rateLimitStore.get(hourKey);
  if (!hourLimit || now > hourLimit.resetTime) {
    rateLimitStore.set(hourKey, { count: 1, resetTime: now + (60 * 60 * 1000) });
  } else if (hourLimit.count >= config.maxRequestsPerHour) {
    return { allowed: false, remaining: 0, resetTime: hourLimit.resetTime };
  } else {
    hourLimit.count++;
  }

  // Check per-day rate limit
  const dayLimit = rateLimitStore.get(dayKey);
  if (!dayLimit || now > dayLimit.resetTime) {
    rateLimitStore.set(dayKey, { count: 1, resetTime: now + (24 * 60 * 60 * 1000) });
  } else if (dayLimit.count >= config.maxRequestsPerDay) {
    return { allowed: false, remaining: 0, resetTime: dayLimit.resetTime };
  } else {
    dayLimit.count++;
  }

  // Calculate remaining requests for the current minute
  const currentMinute = rateLimitStore.get(minuteKey);
  const remaining = currentMinute ? config.maxRequestsPerMinute - currentMinute.count : config.maxRequestsPerMinute;

  return { allowed: true, remaining, resetTime: now + (60 * 1000) };
}

/**
 * Analyze user behavior for suspicious activity
 */
function analyzeUserBehavior(userId: string, request: NextRequest, config: SpamPreventionConfig): { suspicious: boolean; reason?: string } {
  const userAgent = request.headers.get('user-agent') || '';
  const clientIP = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
  
  // Check user agent for suspicious patterns
  if (config.suspiciousUserAgentPatterns.some(pattern => pattern.test(userAgent))) {
    return { suspicious: true, reason: 'Suspicious user agent detected' };
  }

  // Check for rapid-fire requests (multiple requests within milliseconds)
  const now = Date.now();
  const userBehavior = userBehaviorStore.get(userId);
  
  if (userBehavior) {
    const timeSinceLastAttempt = now - userBehavior.lastAttempt;
    if (timeSinceLastAttempt < 100) { // Less than 100ms between requests
      userBehavior.suspicious = true;
      userBehaviorStore.set(userId, { ...userBehavior, lastAttempt: now });
      return { suspicious: true, reason: 'Rapid-fire requests detected' };
    }
  }

  // Update user behavior
  userBehaviorStore.set(userId, {
    failedAttempts: userBehavior?.failedAttempts || 0,
    lastAttempt: now,
    suspicious: userBehavior?.suspicious || false
  });

  return { suspicious: false };
}

/**
 * Validate content for spam patterns
 */
function validateContent(content: string, config: SpamPreventionConfig): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!content || typeof content !== 'string') {
    errors.push('Content is required and must be a string');
    return { isValid: false, errors };
  }

  const trimmedContent = content.trim();

  // Check content length
  if (trimmedContent.length < config.minContentLength) {
    errors.push(`Content must be at least ${config.minContentLength} characters long`);
  }

  if (trimmedContent.length > config.maxContentLength) {
    errors.push(`Content must be ${config.maxContentLength} characters or less`);
  }

  // Check for repetitive characters
  if (new RegExp(`(.)\\1{${config.maxRepetitiveCharacters},}`).test(trimmedContent)) {
    errors.push(`Content contains too many repeated characters (max: ${config.maxRepetitiveCharacters})`);
  }

  // Check for suspicious patterns
  config.suspiciousPatterns.forEach((pattern, index) => {
    if (pattern.test(trimmedContent)) {
      errors.push(`Content matches suspicious pattern ${index + 1}`);
    }
  });

  // Check for spam keywords
  const contentLower = trimmedContent.toLowerCase();
  const foundSpamKeywords = config.spamKeywords.filter(keyword => 
    contentLower.includes(keyword.toLowerCase())
  );
  
  if (foundSpamKeywords.length >= config.maxRepetitiveWords) {
    errors.push(`Content contains too many spam keywords: ${foundSpamKeywords.join(', ')}`);
  }

  // Check for repetitive words
  const words = trimmedContent.split(/\s+/);
  const uniqueWords = new Set(words.map(w => w.toLowerCase()));
  if (words.length > 10 && uniqueWords.size < words.length * 0.3) {
    errors.push('Content appears to contain repetitive words');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Main spam prevention middleware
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
  const { requireAuth = true, validateContent = true, contentField = 'description' } = options;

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

      // User behavior analysis
      if (user) {
        const behavior = analyzeUserBehavior(user.id, request, config);
        if (behavior.suspicious) {
          console.warn(`[SpamPrevention] Suspicious behavior detected for user ${user.id}: ${behavior.reason}`);
          
          // Mark user as suspicious
          const userBehavior = userBehaviorStore.get(user.id);
          if (userBehavior) {
            userBehavior.suspicious = true;
            userBehaviorStore.set(user.id, userBehavior);
          }
        }
      }

      // Rate limiting check
      if (user) {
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

      // Content validation
      if (validateContent && request.method === 'POST') {
        try {
          const body = await request.json();
          const content = body[contentField] || body.content || body.text || body.description;
          
          if (content) {
            const contentValidation = validateContent(content, config);
            if (!contentValidation.isValid) {
              return NextResponse.json(
                {
                  error: 'Content validation failed',
                  message: 'Content does not meet quality standards',
                  details: contentValidation.errors,
                },
                { status: 400 }
              );
            }
          }
        } catch (error) {
          // If JSON parsing fails, continue (might be form data)
          console.warn('[SpamPrevention] Failed to parse request body for content validation:', error);
        }
      }

      // Call the actual handler
      return await handler(request, user);

    } catch (error) {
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
  return userBehavior?.suspicious || false;
}

/**
 * Utility function to mark a user as suspicious
 */
export function markUserSuspicious(userId: string, reason?: string): void {
  const userBehavior = userBehaviorStore.get(userId) || { failedAttempts: 0, lastAttempt: Date.now(), suspicious: false };
  userBehavior.suspicious = true;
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
 * Get current rate limit status for a user
 */
export function getUserRateLimitStatus(userId: string): {
  remaining: number;
  resetTime: number;
  suspicious: boolean;
} {
  const now = Date.now();
  const minuteKey = `${userId}:minute:${Math.floor(now / (60 * 1000))}`;
  const minuteLimit = rateLimitStore.get(minuteKey);
  const userBehavior = userBehaviorStore.get(userId);
  
  return {
    remaining: minuteLimit ? defaultSpamConfig.maxRequestsPerMinute - minuteLimit.count : defaultSpamConfig.maxRequestsPerMinute,
    resetTime: minuteLimit ? minuteLimit.resetTime : now + (60 * 1000),
    suspicious: userBehavior?.suspicious || false
  };
}
