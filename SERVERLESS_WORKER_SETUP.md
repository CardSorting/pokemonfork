# Serverless Worker Setup for Vercel

This document explains how the booster queue system has been adapted for Vercel's serverless environment.

## 🔄 Problem & Solution

**Problem**: Vercel serverless functions are stateless and ephemeral - they cannot maintain persistent worker processes like traditional servers.

**Solution**: Replaced persistent workers with on-demand job processing via API endpoints.

## 🏗️ Architecture

### Traditional (Non-Serverless)
```
Next.js App → Instrumentation → Persistent Workers → RabbitMQ → Job Processing
```

### Serverless (Vercel)
```
Next.js App → Job Submission → RabbitMQ → API Trigger → Serverless Function → Job Processing
```

## 📡 API Endpoints

### 1. `/api/workers/process-jobs` (POST)
Processes jobs from a specific queue.

**Request:**
```json
{
  "queue": "booster.subtask.names",
  "maxJobs": 5
}
```

**Response:**
```json
{
  "success": true,
  "queue": "booster.subtask.names",
  "processed": 3,
  "errors": 0,
  "jobs": [
    {"id": 123, "status": "success"},
    {"id": 124, "status": "success"},
    {"id": 125, "status": "error", "error": "API timeout"}
  ],
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### 2. `/api/workers/trigger` (POST)
Triggers processing of all queues.

**Request:**
```json
{
  "queues": "all",
  "maxJobsPerQueue": 3
}
```

**Response:**
```json
{
  "success": true,
  "summary": {
    "totalProcessed": 8,
    "totalErrors": 1,
    "queuesProcessed": 4
  },
  "results": [
    {"queue": "booster.jobs", "processed": 2, "errors": 0, "status": "success"},
    {"queue": "booster.subtask.names", "processed": 3, "errors": 0, "status": "success"},
    {"queue": "booster.subtask.cards", "processed": 2, "errors": 1, "status": "success"},
    {"queue": "booster.subtask.images", "processed": 1, "errors": 0, "status": "success"}
  ]
}
```

### 3. `/api/workers/trigger` (GET)
Health check - shows queue status.

**Response:**
```json
{
  "status": "ready",
  "queues": [
    {"queue": "booster.jobs", "messages": 0, "consumers": 0, "status": "healthy"},
    {"queue": "booster.subtask.names", "messages": 2, "consumers": 0, "status": "healthy"}
  ],
  "totalPendingJobs": 2
}
```

### 4. `/api/cron/process-jobs` (GET/POST)
Cron endpoint for automated processing.

**Authentication:** Requires `CRON_SECRET` in Authorization header or `?token=` query param.

```bash
curl -H "Authorization: Bearer your-cron-secret" https://yourapp.vercel.app/api/cron/process-jobs
```

## 🚀 Deployment Setup

### 1. Environment Variables
Add to your Vercel environment variables:

```bash
# Required
AMQP_URL=amqps://user:pass@your-rabbitmq-host/vhost
VERCEL=true  # Auto-set by Vercel

# Optional
CRON_SECRET=your-secure-random-string
DISABLE_PERSISTENT_WORKERS=true
```

### 2. Automatic Triggering
Jobs are automatically triggered after submission:

```typescript
// In your job submission code
await rabbitMQManager.submitJob(job);
// → Automatically triggers processing in serverless environments
```

### 3. Manual Triggering
Process jobs manually via API:

```typescript
// Trigger all queues
await fetch('/api/workers/trigger', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ queues: 'all', maxJobsPerQueue: 5 })
});

// Trigger specific queue
await fetch('/api/workers/process-jobs', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ queue: 'booster.subtask.names', maxJobs: 3 })
});
```

## ⏰ Automated Processing Options

### Option 1: Vercel Cron Jobs (Recommended)
Add to `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/cron/process-jobs?token=your-cron-secret",
      "schedule": "*/2 * * * *"
    }
  ]
}
```

### Option 2: External Cron Service
Use services like:
- **Uptime Robot**: Monitor + HTTP request every 2 minutes
- **GitHub Actions**: Scheduled workflow
- **cron-job.org**: Free cron service

```bash
# Example external cron call
curl -X POST "https://yourapp.vercel.app/api/cron/process-jobs?token=your-secret"
```

### Option 3: Application-Level Triggers
Trigger processing after user actions:

```typescript
// After user submits a job
const result = await submitBoosterJob(userId, packType);
if (result.success) {
  // Trigger immediate processing
  fetch('/api/workers/trigger', { method: 'POST', body: '{"maxJobsPerQueue": 1}' });
}
```

## 🔧 Configuration

### Serverless Detection
The system automatically detects serverless environments:

```typescript
const isServerless = process.env.VERCEL || 
                    process.env.AWS_LAMBDA_FUNCTION_NAME || 
                    process.env.DISABLE_PERSISTENT_WORKERS;
```

### Queue Processing Limits
- **Per Function**: Max 30 seconds (Vercel Pro limit)
- **Per Queue**: Max 5 jobs per execution
- **Total Queues**: 4 queues processed in parallel

### Error Handling
- **Graceful Fallbacks**: Mock data when APIs fail
- **Message Acknowledgment**: Always ack messages to prevent buildup
- **Timeout Protection**: 30-second function timeout prevents hanging

## 📊 Monitoring

### Check Queue Status
```bash
curl https://yourapp.vercel.app/api/workers/trigger
```

### Process Jobs Manually
```bash
curl -X POST https://yourapp.vercel.app/api/workers/trigger \
  -H "Content-Type: application/json" \
  -d '{"queues": "all", "maxJobsPerQueue": 5}'
```

### Health Check
```bash
curl https://yourapp.vercel.app/api/workers/process-jobs
```

## 🐛 Troubleshooting

### No Jobs Processing
1. Check if cron is configured
2. Verify `CRON_SECRET` is set
3. Check RabbitMQ connection (`AMQP_URL`)
4. Monitor Vercel function logs

### Messages Stuck in Queue
1. Call `/api/workers/trigger` manually
2. Check for function timeouts in logs
3. Verify queue bindings in RabbitMQ

### Performance Issues
1. Reduce `maxJobsPerQueue` (default: 3)
2. Increase cron frequency
3. Add more manual triggers in user flows

## 📈 Benefits

✅ **Serverless Compatible**: Works with Vercel, Netlify, AWS Lambda
✅ **No Infrastructure**: No need for separate worker servers
✅ **Auto-scaling**: Functions scale with demand
✅ **Cost Efficient**: Pay only for execution time
✅ **Zero Maintenance**: No persistent processes to monitor

## 🔄 Migration Guide

### From Persistent Workers
1. Deploy with serverless endpoints
2. Set `DISABLE_PERSISTENT_WORKERS=true`
3. Configure cron jobs
4. Test manual triggers
5. Monitor for stuck messages

### Rollback Plan
1. Remove `DISABLE_PERSISTENT_WORKERS`
2. Redeploy to traditional server
3. Persistent workers will auto-start

---

🎉 **Your booster queue is now fully serverless-compatible!**