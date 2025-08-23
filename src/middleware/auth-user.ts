import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../auth';
import { userService } from '../services/user-service';

interface AuthenticatedUser {
  id: string;
  email?: string;
  username?: string;
  name?: string | null;
  image?: string | null;
}

export interface UserContext {
  user: AuthenticatedUser;
  localUser: unknown; // The database user record
  isNewUser: boolean;
  creditsAwarded?: number;
}

/**
 * Middleware to handle user authentication and automatic local user creation
 * This gracefully handles user creation with welcome credits
 */
export async function withAuthenticatedUser<T = unknown>(
  handler: (
    request: NextRequest,
    context: UserContext & T,
  ) => Promise<NextResponse>,
  options: {
    required?: boolean;
    ensureLocalUser?: boolean;
  } = {},
) {
  const { required = true, ensureLocalUser = true } = options;

  return async (request: NextRequest, context?: T): Promise<NextResponse> => {
    try {
      // Get authenticated user from Auth.js
      const session = await auth();
      const currentUser = session?.user;

      if (!currentUser) {
        if (required) {
          return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        // If user not required, continue without user context
        return handler(request, context as UserContext & T);
      }

      let localUser = null;
      let isNewUser = false;
      let creditsAwarded: number | undefined;

      // Ensure local user exists if requested
      if (ensureLocalUser) {
        try {
          const email = currentUser.email ?? undefined;
          const username = currentUser.name ?? undefined;

          const result = await userService.ensureUserExists({
            userId: currentUser.id!,
            email,
            username,
          });

          localUser = result.user;
          isNewUser = result.isNewUser;
          creditsAwarded = result.creditsAwarded;

          // Log new user welcome (optional notification hook)
          if (isNewUser && creditsAwarded) {
            console.log(
              `[Auth Middleware] 🎉 Welcome ${currentUser.id}! Awarded ${creditsAwarded} credits`,
            );
          }
        } catch (error) {
          console.error(
            '[Auth Middleware] Failed to ensure local user exists:',
            error,
          );
          // Continue anyway - don't break the request
        }
      }

      const userContext: UserContext = {
        user: currentUser as AuthenticatedUser,
        localUser,
        isNewUser,
        creditsAwarded,
      };

      return handler(request, { ...context, ...userContext } as UserContext &
        T);
    } catch (error) {
      console.error('[Auth Middleware] Unexpected error:', error);
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 },
      );
    }
  };
}

/**
 * Simplified helper for common use case: require authenticated user with local DB record
 */
export function requireAuthenticatedUser<T = unknown>(
  handler: (
    request: NextRequest,
    context: UserContext & T,
  ) => Promise<NextResponse>,
) {
  return withAuthenticatedUser(handler, {
    required: true,
    ensureLocalUser: true,
  });
}

/**
 * Helper for optional authentication with local user creation
 */
export function optionalAuthenticatedUser<T = any>(
  handler: (
    request: NextRequest,
    context: UserContext & T,
  ) => Promise<NextResponse>,
) {
  return withAuthenticatedUser(handler, {
    required: false,
    ensureLocalUser: true,
  });
}
