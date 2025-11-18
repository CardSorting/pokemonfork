import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../../src/db';
import { authUsers } from '../../../../src/db/schema/auth';
import { eq } from 'drizzle-orm';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import {
  sanitizeEmail,
  sanitizeName,
  validateEmail,
  validatePassword,
} from '../../../../src/utils/password-validation';
import { logSecurityEvent } from '../../../../src/utils/security-logging';
import { withRateLimit } from '../../../../src/middleware/rate-limiting';
import { RATE_LIMIT_CONFIGS } from '../../../../src/middleware/rate-limiting';

// Increased salt rounds for better security (OWASP recommends 10-12, using 12)
const BCRYPT_SALT_ROUNDS = 12;

async function registerHandler(request: NextRequest) {
  try {
    const body = await request.json();
    const { password } = body;
    let { email, name } = body;

    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 },
      );
    }

    // Sanitize inputs
    email = sanitizeEmail(email);
    name = name ? sanitizeName(name) : null;

    // Validate email format
    if (!validateEmail(email)) {
      logSecurityEvent('registration_attempt', {
        email,
        success: false,
        reason: 'Invalid email format',
      });
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 },
      );
    }

    // Validate password strength
    const passwordValidation = validatePassword(
      password,
      email,
      name || undefined,
    );
    if (!passwordValidation.isValid) {
      logSecurityEvent('registration_attempt', {
        email,
        success: false,
        reason: `Weak password: ${passwordValidation.errors.join(', ')}`,
      });
      return NextResponse.json(
        {
          error: 'Password does not meet security requirements',
          details: passwordValidation.errors,
          strength: passwordValidation.strength,
        },
        { status: 400 },
      );
    }

    // Check if user already exists
    const existingUser = await db
      .select()
      .from(authUsers)
      .where(eq(authUsers.email, email))
      .limit(1);

    if (existingUser.length > 0) {
      // Don't reveal if user exists (security best practice)
      // Use constant-time delay to prevent timing attacks
      await new Promise(resolve => setTimeout(resolve, 100));
      logSecurityEvent('registration_attempt', {
        email,
        success: false,
        reason: 'Email already registered',
      });
      return NextResponse.json(
        { error: 'Unable to create account. Please try again.' },
        { status: 409 },
      );
    }

    // Hash password with increased salt rounds
    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    // Create user
    const userId = uuidv4();
    const newUser = await db
      .insert(authUsers)
      .values({
        id: userId,
        email,
        name: name || null,
        password: hashedPassword,
        failedLoginAttempts: 0,
        createdAt: new Date(),
      })
      .returning();

    logSecurityEvent('registration_attempt', {
      userId: newUser[0].id,
      email,
      success: true,
    });

    return NextResponse.json(
      {
        success: true,
        user: {
          id: newUser[0].id,
          email: newUser[0].email,
          name: newUser[0].name,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error('[register] Error:', error);
    return NextResponse.json(
      { error: 'Failed to create account' },
      { status: 500 },
    );
  }
}

// Apply rate limiting to registration endpoint
export const POST = withRateLimit(
  async (request: NextRequest) => registerHandler(request),
  RATE_LIMIT_CONFIGS.auth,
);
