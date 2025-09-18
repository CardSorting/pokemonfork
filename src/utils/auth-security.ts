import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../auth';

export interface SecurityContext {
  user: {
    id: string;
    email?: string;
    name?: string;
  };
  clientInfo: {
    ip: string;
    userAgent: string;
    country?: string;
  };
  timestamp: number;
}

/**
 * Enhanced authentication middleware with security logging
 */
export async function withSecureAuth(
  handler: (
    request: NextRequest,
    context: SecurityContext,
  ) => Promise<NextResponse>,
  options: {
    requireAuth?: boolean;
    logAccess?: boolean;
    checkSuspicious?: boolean;
  } = {},
) {
  const {
    requireAuth = true,
    logAccess = true,
    checkSuspicious = true,
  } = options;

  return async (request: NextRequest): Promise<NextResponse> => {
    try {
      // Get authentication session
      const session = await auth();
      const currentUser = session?.user;

      if (requireAuth && !currentUser) {
        return NextResponse.json(
          { error: 'Authentication required' },
          { status: 401 },
        );
      }

      // Gather client information for security context
      const clientInfo = {
        ip: getClientIP(request),
        userAgent: request.headers.get('user-agent') || 'Unknown',
        country:
          request.headers.get('cf-ipcountry') ||
          request.headers.get('x-vercel-ip-country') ||
          undefined,
      };

      // Check for suspicious patterns
      if (checkSuspicious && currentUser?.id) {
        const suspiciousCheck = checkSuspiciousActivity(
          request,
          currentUser.id,
        );
        if (suspiciousCheck.isSuspicious) {
          console.warn(
            `[AuthSecurity] Suspicious activity detected for user ${currentUser.id}:`,
            suspiciousCheck.reason,
          );

          // For now, log but don't block - can be enhanced later
          if (suspiciousCheck.severity === 'high') {
            return NextResponse.json(
              { error: 'Security validation failed' },
              { status: 403 },
            );
          }
        }
      }

      // Create security context
      const context: SecurityContext = {
        user: currentUser
          ? {
              id: currentUser.id!,
              email: currentUser.email || undefined,
              name: currentUser.name || undefined,
            }
          : (null as any),
        clientInfo,
        timestamp: Date.now(),
      };

      // Log access if enabled
      if (logAccess && currentUser?.id) {
        logUserAccess(request, currentUser.id, clientInfo);
      }

      return await handler(request, context);
    } catch (error) {
      console.error('[AuthSecurity] Authentication error:', error);
      return NextResponse.json(
        { error: 'Authentication failed' },
        { status: 500 },
      );
    }
  };
}

/**
 * Get client IP address from various headers
 */
function getClientIP(request: NextRequest): string {
  const xForwardedFor = request.headers.get('x-forwarded-for');
  if (xForwardedFor) {
    return xForwardedFor.split(',')[0].trim();
  }

  return (
    request.headers.get('x-real-ip') ||
    request.headers.get('x-client-ip') ||
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-vercel-forwarded-for') ||
    'unknown'
  );
}

/**
 * Check for suspicious activity patterns
 */
function checkSuspiciousActivity(request: NextRequest, _userId: string) {
  const userAgent = request.headers.get('user-agent') || '';
  const ip = getClientIP(request);

  // Check for bot/automated traffic
  const suspiciousBots = [
    /curl/i,
    /wget/i,
    /python/i,
    /node/i,
    /postman/i,
    /insomnia/i,
    /httpie/i,
    /axios/i,
    /fetch/i,
  ];

  if (suspiciousBots.some(pattern => pattern.test(userAgent))) {
    return {
      isSuspicious: true,
      severity: 'high' as const,
      reason: 'Automated client detected',
    };
  }

  // Check for missing user agent
  if (!userAgent || userAgent.length < 10) {
    return {
      isSuspicious: true,
      severity: 'medium' as const,
      reason: 'Missing or invalid user agent',
    };
  }

  // Check for suspicious IPs (basic implementation)
  if (ip === 'unknown' || ip.startsWith('127.') || ip.startsWith('10.')) {
    return {
      isSuspicious: true,
      severity: 'low' as const,
      reason: 'Suspicious IP address',
    };
  }

  return { isSuspicious: false, severity: 'none' as const, reason: null };
}

/**
 * Log user access for security monitoring
 */
function logUserAccess(request: NextRequest, userId: string, clientInfo: any) {
  const { pathname } = request.nextUrl;
  const method = request.method;

  // Only log sensitive endpoints to reduce noise
  const sensitiveEndpoints = [
    '/api/credits',
    '/api/admin',
    '/api/paypal',
    '/api/marketplace',
    '/api/booster-open',
    '/api/generate-image',
  ];

  const isSensitive = sensitiveEndpoints.some(endpoint =>
    pathname.startsWith(endpoint),
  );

  if (isSensitive || method !== 'GET') {
    console.log(
      `[AuthSecurity] ${method} ${pathname} - User: ${userId}, IP: ${
        clientInfo.ip
      }, UA: ${clientInfo.userAgent.substring(0, 100)}`,
    );
  }
}

/**
 * Validate admin access with enhanced security
 */
export async function requireAdminAccess(request: NextRequest) {
  const session = await auth();
  const currentUser = session?.user;

  if (!currentUser) {
    throw new Error('Authentication required');
  }

  // Check if user is admin
  const adminUserId = process.env.ADMIN_USER_ID;
  const adminEmail = process.env.ADMIN_EMAIL;

  let isAdmin = false;

  if (adminUserId && currentUser.id === adminUserId) {
    isAdmin = true;
  } else if (
    adminEmail &&
    currentUser.email?.toLowerCase() === adminEmail.toLowerCase()
  ) {
    isAdmin = true;
  }

  if (!isAdmin) {
    console.warn(
      `[AuthSecurity] Admin access denied for user ${
        currentUser.id
      } from IP ${getClientIP(request)}`,
    );
    throw new Error('Admin access required');
  }

  // Log admin access
  console.log(
    `[AuthSecurity] Admin access granted to ${currentUser.id} for ${request.method} ${request.nextUrl.pathname}`,
  );

  return currentUser;
}
