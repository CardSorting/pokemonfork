import NextAuth from 'next-auth';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { db } from './src/db';
import {
  accounts,
  authUsers,
  sessions,
  verificationTokens,
} from './src/db/schema/auth';
import Credentials from 'next-auth/providers/credentials';
import { eq } from 'drizzle-orm';
import * as bcrypt from 'bcrypt';
import {
  getLockoutDuration,
  logSecurityEvent,
} from './src/utils/security-logging';
import { sanitizeEmail, validateEmail } from './src/utils/password-validation';

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  basePath: '/api/auth',
  adapter: DrizzleAdapter(db, {
    usersTable: authUsers,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  providers: [
    Credentials({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        // Sanitize and validate email
        const sanitizedEmail = sanitizeEmail(credentials.email as string);
        if (!validateEmail(sanitizedEmail)) {
          logSecurityEvent('login_attempt', {
            email: sanitizedEmail,
            success: false,
            reason: 'Invalid email format',
          });
          return null;
        }

        // Find user
        const user = await db
          .select()
          .from(authUsers)
          .where(eq(authUsers.email, sanitizedEmail))
          .limit(1);

        if (!user[0] || !user[0].password) {
          // Don't reveal if user exists (security best practice)
          // Use constant-time delay to prevent timing attacks
          await new Promise(resolve => setTimeout(resolve, 100));
          logSecurityEvent('login_attempt', {
            email: sanitizedEmail,
            success: false,
            reason: 'Invalid credentials',
          });
          return null;
        }

        // Check if account is locked
        if (user[0].lockedUntil && user[0].lockedUntil > new Date()) {
          logSecurityEvent('login_attempt', {
            userId: user[0].id,
            email: sanitizedEmail,
            success: false,
            reason: 'Account locked',
          });
          return null;
        }

        // Verify password with constant-time comparison (bcrypt handles this)
        const isValid = await bcrypt.compare(
          credentials.password as string,
          user[0].password as string,
        );

        if (!isValid) {
          // Increment failed login attempts
          const failedAttempts = (user[0].failedLoginAttempts || 0) + 1;
          const shouldLock = failedAttempts >= 5;
          const lockedUntil = shouldLock
            ? new Date(Date.now() + getLockoutDuration(failedAttempts))
            : null;

          await db
            .update(authUsers)
            .set({
              failedLoginAttempts: failedAttempts,
              lockedUntil,
            })
            .where(eq(authUsers.id, user[0].id));

          logSecurityEvent('login_attempt', {
            userId: user[0].id,
            email: sanitizedEmail,
            success: false,
            reason: shouldLock
              ? 'Account locked after multiple failures'
              : 'Invalid password',
          });

          return null;
        }

        // Successful login - reset failed attempts and update last login
        await db
          .update(authUsers)
          .set({
            failedLoginAttempts: 0,
            lockedUntil: null,
            lastLoginAt: new Date(),
          })
          .where(eq(authUsers.id, user[0].id));

        logSecurityEvent('login_attempt', {
          userId: user[0].id,
          email: sanitizedEmail,
          success: true,
        });

        return {
          id: user[0].id,
          email: user[0].email,
          name: user[0].name,
          image: user[0].image,
        };
      },
    }),
  ],
  session: {
    strategy: 'database',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    updateAge: 24 * 60 * 60, // 24 hours
    generateSessionToken: () => {
      // Generate cryptographically secure session token
      return crypto.randomUUID();
    },
  },
  callbacks: {
    session({ session, user }) {
      if (session?.user && user) {
        session.user.id = user.id;
      }
      return session;
    },
    signIn({ account }) {
      // Allow credentials provider
      if (account?.provider === 'credentials') {
        return true;
      }
      return false;
    },
  },
  pages: {
    signIn: '/signin',
    error: '/auth/error',
  },
  events: {
    async signIn({ user }) {
      logSecurityEvent('user_signin', {
        userId: user.id,
        success: true,
      });
    },
    async signOut(message) {
      if ('session' in message && message.session) {
        logSecurityEvent('user_signout', {
          userId: message.session.userId,
          success: true,
        });
      } else if ('token' in message && message.token) {
        logSecurityEvent('user_signout', {
          userId: message.token.sub,
          success: true,
        });
      }
    },
  },
  debug: process.env.NODE_ENV === 'development',
  trustHost: true,
  useSecureCookies: process.env.NODE_ENV === 'production',
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === 'production'
          ? '__Secure-next-auth.session-token'
          : 'next-auth.session-token',
      options: {
        httpOnly: true,
        sameSite: 'strict',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        domain:
          process.env.NODE_ENV === 'production'
            ? process.env.AUTH_COOKIE_DOMAIN
            : undefined,
      },
    },
    callbackUrl: {
      name:
        process.env.NODE_ENV === 'production'
          ? '__Secure-next-auth.callback-url'
          : 'next-auth.callback-url',
      options: {
        sameSite: 'strict',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        domain:
          process.env.NODE_ENV === 'production'
            ? process.env.AUTH_COOKIE_DOMAIN
            : undefined,
      },
    },
    csrfToken: {
      name:
        process.env.NODE_ENV === 'production'
          ? '__Host-next-auth.csrf-token'
          : 'next-auth.csrf-token',
      options: {
        httpOnly: true,
        sameSite: 'strict',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },
});
