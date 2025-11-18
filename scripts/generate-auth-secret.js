#!/usr/bin/env node

const crypto = require('crypto');

// Generate a secure random string for NextAuth secret
const secret = crypto.randomBytes(32).toString('base64');

console.log('Generated NextAuth Secret:');
console.log(secret);
console.log('\nAdd this to your .env.local file as:');
console.log(`AUTH_SECRET=${secret}`);
console.log(`NEXTAUTH_SECRET=${secret}`);
console.log(
  '\nMake sure to keep this secret secure and never commit it to version control!',
);
