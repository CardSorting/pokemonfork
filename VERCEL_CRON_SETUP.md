# Vercel Cron Setup for Automated Job Processing

This guide walks you through setting up automated job processing for your booster queue using Vercel's built-in cron functionality.

## 🚀 Quick Setup

### 1. Generate CRON_SECRET
```bash
node scripts/setup-vercel-cron.js
```
This generates a secure random secret and displays setup instructions.

### 2. Configure Vercel Environment Variables
In your Vercel Dashboard:
1. Go to Project Settings → Environment Variables
2. Add: `CRON_SECRET` = `[generated-secret-from-step-1]`
3. Apply to: Production, Preview, Development

### 3. Deploy to Vercel
```bash
vercel --prod
```

### 4. Verify Cron is Working
Check Vercel Functions dashboard for cron execution logs.

## 📁 Files Created

### `vercel.json` - Cron Configuration
```json
{
  "functions": {
    "src/app/api/cron/process-jobs/route.ts": {
      "maxDuration": 30
    }
  },
  "crons": [
    {
      "path": "/api/cron/process-jobs",
      "schedule": "*/2 * * * *"
    }
  ]
}
```

### `/api/cron/process-jobs` - Cron Endpoint
- **Authentication**: Secure CRON_SECRET validation
- **Smart Processing**: Only runs when jobs are pending
- **Adaptive Limits**: Processes up to 5 jobs per queue
- **Error Handling**: Comprehensive logging and error responses
- **Development Mode**: Auth bypass for local testing

## 🔄 How It Works

### Automated Processing Flow
1. **Cron Trigger**: Vercel calls `/api/cron/process-jobs` every 2 minutes
2. **Health Check**: Endpoint checks for pending jobs
3. **Smart Processing**: Only processes if jobs are found
4. **Job Processing**: Calls `/api/workers/trigger` to process jobs
5. **Adaptive Limits**: Processes based on queue load
6. **Logging**: Comprehensive execution logs

### Processing Logic
```typescript
// Check for pending jobs first
const pendingJobs = await healthCheck();

if (pendingJobs === 0) {
  return "No jobs to process"; // Skip execution
}

// Process with adaptive limits
const jobsPerQueue = Math.min(5, Math.ceil(pendingJobs / 4));
await processJobs(jobsPerQueue);
```

## 📊 Monitoring & Testing

### Test Cron Endpoint Locally
```bash
npm run dev
node scripts/test-cron-endpoint.js
```

### Manual Cron Execution
```bash
# With authentication (production)
curl -H "Authorization: Bearer YOUR_CRON_SECRET" \
     https://your-app.vercel.app/api/cron/process-jobs

# Development mode (local)
curl http://localhost:3000/api/cron/process-jobs
```

### Monitor Queue Status
```bash
# Check pending jobs
curl https://your-app.vercel.app/api/workers/trigger

# Manual trigger
curl -X POST https://your-app.vercel.app/api/workers/trigger \
     -H "Content-Type: application/json" \
     -d '{"queues": "all", "maxJobsPerQueue": 5}'
```

### Vercel Dashboard Monitoring
1. **Functions Tab**: View cron execution logs
2. **Analytics**: Monitor function invocations
3. **Logs**: Real-time cron execution details

## ⚙️ Configuration Options

### Cron Schedule
Edit `vercel.json` to change frequency:

```json
{
  "crons": [
    {
      "path": "/api/cron/process-jobs",
      "schedule": "*/1 * * * *"  // Every minute
    }
  ]
}
```

**Common Schedules:**
- `*/1 * * * *` - Every minute
- `*/5 * * * *` - Every 5 minutes  
- `0 */1 * * *` - Every hour
- `0 9 * * *` - Daily at 9 AM

### Processing Limits
Modify in `/api/cron/process-jobs/route.ts`:

```typescript
body: JSON.stringify({ 
  queues: 'all',
  maxJobsPerQueue: 10  // Increase processing limit
})
```

### Timeout Settings
Adjust in `vercel.json`:

```json
{
  "functions": {
    "src/app/api/cron/process-jobs/route.ts": {
      "maxDuration": 60  // Increase to 60 seconds (Pro plan)
    }
  }
}
```

## 🛡️ Security Features

### Authentication
- **CRON_SECRET**: 64-character random hex string
- **Development Bypass**: Auth disabled in development mode
- **Error Logging**: Failed auth attempts are logged

### Request Validation
```typescript
function isValidCronRequest(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  
  // Development mode bypass
  if (process.env.NODE_ENV === 'development') {
    return true;
  }
  
  // Production validation
  const token = authHeader?.startsWith('Bearer ') 
    ? authHeader.slice(7) 
    : authHeader;
    
  return token === cronSecret;
}
```

## 📈 Performance Optimization

### Smart Processing
- **Queue Health Check**: Only processes when jobs exist
- **Adaptive Limits**: Adjusts processing based on queue load
- **Efficient Batching**: Processes multiple queues in parallel

### Error Handling
- **Graceful Failures**: Continues processing other queues if one fails
- **Timeout Protection**: 30-second function timeout prevents hanging
- **Retry Logic**: Manual retries available via API

### Resource Management
- **Connection Pooling**: Reuses RabbitMQ connections
- **Memory Efficiency**: Processes jobs in batches
- **Function Optimization**: Minimal cold start overhead

## 🔧 Troubleshooting

### Common Issues

#### Cron Not Executing
- ✅ Check `vercel.json` syntax
- ✅ Verify deployment succeeded
- ✅ Check Vercel Functions dashboard
- ✅ Ensure `CRON_SECRET` is set

#### Authentication Failures
- ✅ Verify `CRON_SECRET` environment variable
- ✅ Check secret format (64-char hex)
- ✅ Test with manual curl request

#### Jobs Not Processing
- ✅ Check RabbitMQ connection (`AMQP_URL`)
- ✅ Verify queue bindings
- ✅ Test manual trigger endpoint
- ✅ Check function timeout limits

#### Function Timeouts
- ✅ Reduce `maxJobsPerQueue` in cron endpoint
- ✅ Increase `maxDuration` in `vercel.json`
- ✅ Optimize job processing logic

### Debug Commands

```bash
# Test local development
npm run dev
curl http://localhost:3000/api/cron/process-jobs

# Test production endpoint  
curl -H "Authorization: Bearer $CRON_SECRET" \
     https://your-app.vercel.app/api/cron/process-jobs

# Check queue status
curl https://your-app.vercel.app/api/workers/trigger

# Manual processing
curl -X POST https://your-app.vercel.app/api/workers/trigger \
     -H "Content-Type: application/json" \
     -d '{"queues": "all", "maxJobsPerQueue": 1}'
```

### Log Analysis
Check Vercel function logs for:
- `[Cron] Starting automated job processing cycle...`
- `[Cron] Found X pending jobs across all queues`
- `[Cron] ✅ Processing completed in Xms`
- `[Cron] ❌ Job processing failed:`

## 📋 Deployment Checklist

### Pre-Deployment
- [ ] `vercel.json` configured with cron schedule
- [ ] `CRON_SECRET` generated and saved securely
- [ ] TypeScript compilation passes (`npm run typecheck`)
- [ ] Local testing completed (`node scripts/test-cron-endpoint.js`)

### Vercel Configuration
- [ ] `CRON_SECRET` environment variable set
- [ ] `AMQP_URL` environment variable set
- [ ] Other required environment variables configured

### Post-Deployment
- [ ] Cron executions visible in Vercel dashboard
- [ ] Function logs show successful processing
- [ ] Queue status endpoint responds correctly
- [ ] Manual trigger works for testing

### Monitoring Setup
- [ ] Bookmark Vercel Functions dashboard
- [ ] Set up alerts for function failures (optional)
- [ ] Document manual intervention procedures
- [ ] Test emergency manual processing

## 🎉 Success Indicators

Your Vercel Cron setup is working correctly when you see:

1. **Regular Executions**: Cron runs every 2 minutes in Vercel dashboard
2. **Smart Processing**: Logs show "No pending jobs" when queues are empty
3. **Job Processing**: When jobs exist, they are processed successfully
4. **Error Handling**: Failed jobs are acknowledged and don't get stuck
5. **Performance**: Processing completes within 30-second timeout

## 🚀 Advanced Features

### Multiple Environments
```json
// vercel.json - Different schedules per environment
{
  "crons": [
    {
      "path": "/api/cron/process-jobs",
      "schedule": "*/2 * * * *"  // Production: every 2 minutes
    }
  ]
}
```

### Custom Processing Logic
Modify cron endpoint for specific use cases:
- Priority-based processing
- Time-based processing limits
- Environment-specific behavior
- Integration with external monitoring

### Backup Processing
Set up redundant processing options:
- External cron service as backup
- Manual processing workflows
- Queue monitoring alerts
- Emergency processing procedures

---

🎉 **Your booster queue now has fully automated processing with Vercel Cron!**

Jobs will be processed every 2 minutes automatically, with manual triggers available for immediate processing when needed.