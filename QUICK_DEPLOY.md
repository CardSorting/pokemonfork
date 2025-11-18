# Quick Deploy Guide

## 🚀 Deploy to Vercel with Cron (3 steps)

### Option A: Automated Script

```bash
npm run deploy:cron
```

This script will:

1. Generate CRON_SECRET automatically
2. Add it to Vercel environment variables
3. Deploy to production

### Option B: Manual Setup

#### Step 1: Generate CRON_SECRET

```bash
npm run cron:setup
```

Copy the generated secret (long hex string).

#### Step 2: Add Environment Variable

```bash
vercel env add CRON_SECRET
```

- Paste the secret when prompted
- Select: Production (y), Preview (y), Development (y)

#### Step 3: Deploy

```bash
vercel --prod
```

## ✅ Verify Deployment

### Check Cron is Working

1. Go to Vercel Dashboard → Functions
2. Look for daily cron executions (starts at noon)

### Test Endpoints

```bash
# Auto-trigger (immediate processing)
curl -X POST https://your-app.vercel.app/api/workers/auto-trigger

# Check queue status
curl https://your-app.vercel.app/api/workers/trigger

# Manual processing
curl -X POST https://your-app.vercel.app/api/workers/trigger
```

## 🎯 How It Works

1. **Job Submission** → Auto-trigger processes immediately
2. **Daily Cron** (noon) → Cleans up any stuck jobs
3. **Manual Trigger** → Available for emergencies

## 🔧 Troubleshooting

### Environment Variable Issues

```bash
# List current environment variables
vercel env ls

# Remove and re-add if needed
vercel env rm CRON_SECRET
vercel env add CRON_SECRET
```

### Test Locally

```bash
npm run dev
npm run workers:trigger
```

### Check Logs

```bash
vercel logs your-app.vercel.app
```

## 🎉 Success!

Your booster queue is now live with:

- ✅ Immediate job processing after submission
- ✅ Daily cleanup of stuck jobs
- ✅ Manual triggers for emergencies
- ✅ No unacked message issues

Jobs will process within seconds of submission!
