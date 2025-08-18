#!/usr/bin/env node

/**
 * Setup script for Vercel Cron configuration
 * Generates secure CRON_SECRET and provides setup instructions
 */

const crypto = require('crypto');

function generateCronSecret() {
  return crypto.randomBytes(32).toString('hex');
}

function main() {
  console.log('🚀 Vercel Cron Setup for Booster Queue\n');
  
  const cronSecret = generateCronSecret();
  
  console.log('📋 Steps to configure Vercel Cron:\n');
  
  console.log('1. Add environment variable in Vercel Dashboard:');
  console.log('   CRON_SECRET=' + cronSecret);
  console.log('   (Save this secret - you won\'t see it again!)\n');
  
  console.log('2. Verify vercel.json configuration:');
  console.log('   ✅ Cron job: /api/cron/process-jobs (every 2 minutes)');
  console.log('   ✅ Max duration: 30 seconds');
  console.log('   ✅ Functions configured\n');
  
  console.log('3. Deploy to Vercel:');
  console.log('   vercel --prod\n');
  
  console.log('4. Test the cron endpoint:');
  console.log('   curl -H "Authorization: Bearer ' + cronSecret + '" \\');
  console.log('        https://your-app.vercel.app/api/cron/process-jobs\n');
  
  console.log('5. Monitor cron executions:');
  console.log('   - Check Vercel Function logs');
  console.log('   - View cron execution history in Vercel Dashboard');
  console.log('   - Monitor RabbitMQ queue status\n');
  
  console.log('🔄 Cron Schedule:');
  console.log('   - Frequency: Every 2 minutes');
  console.log('   - Pattern: */2 * * * *');
  console.log('   - Smart processing: Only runs when jobs are pending');
  console.log('   - Adaptive limits: Processes up to 5 jobs per queue\n');
  
  console.log('🛡️  Security Features:');
  console.log('   - Secure CRON_SECRET authentication');
  console.log('   - Development mode bypass for local testing');
  console.log('   - Request validation and logging');
  console.log('   - Error handling with proper status codes\n');
  
  console.log('📊 Monitoring URLs:');
  console.log('   - Queue status: https://your-app.vercel.app/api/workers/trigger');
  console.log('   - Manual trigger: https://your-app.vercel.app/api/workers/trigger (POST)');
  console.log('   - Health check: https://your-app.vercel.app/api/workers/process-jobs');
  console.log('   - Cron endpoint: https://your-app.vercel.app/api/cron/process-jobs\n');
  
  console.log('✅ Your serverless booster queue is ready for automated processing!');
  console.log('   Jobs will be processed every 2 minutes automatically.');
  console.log('   Manual triggers are also available for immediate processing.\n');
  
  console.log('💡 Pro Tips:');
  console.log('   - Test locally: npm run dev (auth is bypassed in development)');
  console.log('   - Monitor logs: vercel logs your-app.vercel.app');
  console.log('   - Adjust frequency: Edit vercel.json cron schedule if needed');
  console.log('   - Emergency stop: Remove cron from vercel.json and redeploy\n');
}

if (require.main === module) {
  main();
}

module.exports = { generateCronSecret };