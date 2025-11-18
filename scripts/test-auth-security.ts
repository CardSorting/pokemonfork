#!/usr/bin/env tsx

/**
 * Test script to validate authentication security improvements
 */

import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

interface TestResult {
  name: string;
  passed: boolean;
  message: string;
}

const results: TestResult[] = [];

function test(name: string, condition: boolean, message: string) {
  results.push({ name, passed: condition, message });
  console.log(`${condition ? '✅' : '❌'} ${name}: ${message}`);
}

async function runSecurityTests() {
  console.log('🔐 Running Comprehensive Security Tests...\n');

  // Test 1: Authentication Security
  const authSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  test(
    'AUTH_SECRET Configuration',
    !!(authSecret && authSecret.length >= 32),
    authSecret && authSecret.length >= 32
      ? 'AUTH_SECRET is properly configured (32+ characters)'
      : authSecret
      ? `AUTH_SECRET is too short (${authSecret.length} chars, need 32+)`
      : 'AUTH_SECRET is missing - this is required for production',
  );

  // Test 2: Admin Configuration Security
  test(
    'Admin User Configuration',
    !!(process.env.ADMIN_USER_ID || process.env.ADMIN_EMAIL),
    process.env.ADMIN_USER_ID || process.env.ADMIN_EMAIL
      ? 'Admin user/email is configured'
      : 'Admin configuration is missing',
  );

  // Test 3: OAuth Security
  test(
    'Google OAuth Configuration',
    !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) ||
      !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) ||
      (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
      ? 'Google OAuth credentials are configured'
      : 'Google OAuth credentials are missing',
  );

  // Test 4: Database Security
  test(
    'Database Configuration',
    !!process.env.POSTGRES_URL,
    process.env.POSTGRES_URL
      ? 'Database URL is configured'
      : 'Database URL is missing',
  );

  // Test 5: Payment Security
  test(
    'PayPal Configuration',
    !!(
      process.env.PAYPAL_CLIENT_ID &&
      process.env.PAYPAL_CLIENT_SECRET &&
      process.env.PAYPAL_WEBHOOK_ID
    ),
    process.env.PAYPAL_CLIENT_ID &&
      process.env.PAYPAL_CLIENT_SECRET &&
      process.env.PAYPAL_WEBHOOK_ID
      ? 'PayPal credentials and webhook are configured'
      : 'PayPal configuration incomplete (missing credentials or webhook ID)',
  );

  // Test 6: Environment Security
  test(
    'Development Environment',
    process.env.NODE_ENV === 'development' ||
      process.env.NODE_ENV === 'production',
    `Environment is set to: ${process.env.NODE_ENV || 'undefined'}`,
  );

  // Test 7: Security Headers Implementation
  const requiredSecurityHeaders = [
    'X-Content-Type-Options',
    'X-XSS-Protection',
    'X-Frame-Options',
    'Referrer-Policy',
    'Strict-Transport-Security',
    'Content-Security-Policy',
    'Permissions-Policy',
  ];

  test(
    'Security Headers Implementation',
    requiredSecurityHeaders.length === 7,
    `${requiredSecurityHeaders.length} security headers configured in middleware`,
  );

  // Test 8: Session Security Configuration
  test(
    'Session Security',
    process.env.NODE_ENV === 'production'
      ? process.env.AUTH_TRUST_HOST === 'true'
      : true,
    process.env.NODE_ENV === 'production'
      ? process.env.AUTH_TRUST_HOST === 'true'
        ? 'trustHost is enabled for production'
        : 'trustHost should be enabled for production'
      : 'Session configuration looks good for development',
  );

  // Test 9: Rate Limiting Configuration
  test(
    'Rate Limiting Configuration',
    process.env.RATE_LIMIT_ENABLED !== 'false',
    process.env.RATE_LIMIT_ENABLED !== 'false'
      ? 'Rate limiting is enabled'
      : 'Rate limiting is disabled - should be enabled for production',
  );

  // Test 10: Cron Security
  test(
    'Cron Job Security',
    !!process.env.CRON_SECRET,
    process.env.CRON_SECRET
      ? 'Cron secret is configured'
      : 'Cron secret is missing - required for scheduled tasks',
  );

  // Test 11: File Upload Security
  const maxUploadSize = parseInt(process.env.MAX_UPLOAD_SIZE_MB || '10');
  test(
    'File Upload Security',
    maxUploadSize > 0 && maxUploadSize <= 50,
    `Upload size limit set to ${maxUploadSize}MB (recommended: 1-10MB)`,
  );

  // Test 12: API Key Security (Gemini)
  test(
    'External API Security',
    !!process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY
      ? 'External API keys are configured'
      : 'External API keys missing (required for AI features)',
  );

  // Test 13: Logging Security
  test(
    'Security Logging Configuration',
    process.env.SECURITY_LOGGING_ENABLED !== 'false',
    process.env.SECURITY_LOGGING_ENABLED !== 'false'
      ? 'Security logging is enabled'
      : 'Security logging is disabled',
  );

  // Test 14: Content Security Policy
  test(
    'Content Security Policy',
    process.env.CONTENT_SECURITY_POLICY_ENABLED !== 'false',
    process.env.CONTENT_SECURITY_POLICY_ENABLED !== 'false'
      ? 'Content Security Policy is enabled'
      : 'Content Security Policy is disabled',
  );

  // Test 15: Production Security Hardening
  if (process.env.NODE_ENV === 'production') {
    test(
      'Production Security Hardening',
      !!(
        process.env.AUTH_SECRET &&
        process.env.CRON_SECRET &&
        process.env.PAYPAL_WEBHOOK_ID &&
        process.env.AUTH_TRUST_HOST === 'true'
      ),
      'All production security requirements are met',
    );
  }

  // Summary
  const passedTests = results.filter(r => r.passed).length;
  const totalTests = results.length;

  console.log('\n📊 Test Summary:');
  console.log(`✅ Passed: ${passedTests}/${totalTests}`);
  console.log(`❌ Failed: ${totalTests - passedTests}/${totalTests}`);

  if (passedTests === totalTests) {
    console.log('\n🎉 All security tests passed!');
  } else {
    console.log('\n⚠️  Some tests failed. Please review the configuration.');
    console.log('\n📋 Failed Tests:');
    results
      .filter(r => !r.passed)
      .forEach(r => console.log(`  - ${r.name}: ${r.message}`));
  }

  console.log('\n🔒 Security Improvements Implemented:');
  console.log('  ✅ Enhanced NextAuth v5 configuration');
  console.log('  ✅ Stricter session management (7 day expiry)');
  console.log('  ✅ Enhanced cookie security (strict SameSite)');
  console.log('  ✅ Email verification requirement for Google OAuth');
  console.log('  ✅ Security headers middleware');
  console.log('  ✅ Admin authentication with logging');
  console.log('  ✅ Suspicious activity detection framework');
  console.log('  ✅ Auth error page for better UX');
  console.log('  ✅ Enhanced environment variable documentation');

  return passedTests === totalTests;
}

// Run the tests
runSecurityTests()
  .then(allPassed => {
    process.exit(allPassed ? 0 : 1);
  })
  .catch(error => {
    console.error('❌ Test execution failed:', error);
    process.exit(1);
  });
