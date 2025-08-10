# Booster Queue Worker Startup Configuration

## Overview

The LavinMQ/RabbitMQ worker for processing booster pack openings is now configured to start automatically when the Next.js application starts up.

## How It Works

### Automatic Startup (Default)

1. **Instrumentation Hook**: When the Next.js server starts, it runs `instrumentation.ts`
2. **Worker Manager**: The instrumentation file imports and starts the worker via `worker-manager.ts`
3. **Singleton Pattern**: The worker manager ensures only one instance runs, even during hot reloads
4. **Graceful Shutdown**: Handles SIGTERM and SIGINT signals for clean shutdown

### Architecture

```
Next.js Start
    ↓
instrumentation.ts (runs once at startup)
    ↓
worker-manager.ts (manages worker lifecycle)
    ↓
LavinMQ Consumer (processes jobs from queue)
```

## Configuration

### Environment Variables

- `AMQP_URL`: LavinMQ/RabbitMQ connection string (defaults to provided CloudAMQP URL)
- `DISABLE_BOOSTER_WORKER`: Set to `true` to disable automatic worker startup
- `NODE_ENV`: Used to determine retry behavior in production

### Running Modes

#### 1. Default Mode (Integrated)
```bash
npm run dev     # Worker starts automatically
npm run build && npm start  # Worker starts automatically in production
```

#### 2. Standalone Worker Mode
If you need to run the worker as a separate process:
```bash
# Terminal 1: Run Next.js without worker
DISABLE_BOOSTER_WORKER=true npm run dev

# Terminal 2: Run worker separately
npm run worker:booster
```

#### 3. Combined Standalone Mode
Run both but as separate processes:
```bash
npm run worker:booster:standalone
```

## Monitoring

### Worker Status API
Check if the worker is running:
```bash
curl http://localhost:3000/api/worker-status
```

Response:
```json
{
  "workerRunning": true,
  "timestamp": "2024-01-10T12:00:00.000Z",
  "environment": "development",
  "amqpUrl": "configured",
  "workerDisabled": false
}
```

### Logs
Worker logs are prefixed with `[Worker]` for easy filtering:
- `[Worker] Starting LavinMQ consumer...`
- `[Worker] Processing job 123.`
- `[Worker] Finished job 123.`

## Production Deployment

### Vercel / Serverless
For serverless deployments, you'll need to run the worker as a separate service:
1. Deploy the Next.js app with `DISABLE_BOOSTER_WORKER=true`
2. Run the worker on a separate server or container service

### Traditional Server / Container
The worker will start automatically with the Next.js app:
1. Build: `npm run build`
2. Start: `npm start`
3. Worker starts automatically via instrumentation

### Docker Example
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build
ENV NODE_ENV=production
CMD ["npm", "start"]
# Worker starts automatically
```

### PM2 Configuration
For PM2 deployments:
```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'pokecardmaker',
    script: 'npm',
    args: 'start',
    env: {
      NODE_ENV: 'production',
      AMQP_URL: 'your-production-url'
      // Worker starts automatically
    }
  }]
}
```

## Troubleshooting

### Worker Not Starting
1. Check logs for `[Instrumentation]` messages
2. Verify `experimental.instrumentationHook` is enabled in `next.config.js`
3. Check environment variables
4. Look for `[Worker]` prefixed error messages

### Multiple Workers Running
The worker manager prevents this, but if issues occur:
1. Check for multiple Node.js processes
2. Restart the application
3. Check LavinMQ management console for active consumers

### Connection Issues
1. Verify AMQP_URL is correct
2. Check network connectivity to LavinMQ
3. Look for connection error logs
4. Worker auto-retries in production mode

## Development Tips

### Hot Reload Behavior
- Worker maintains state during hot reloads
- Only restarts if worker files are modified
- Use `npm run worker:booster:standalone` for isolated development

### Testing
Run the concurrent job test to verify worker functionality:
```bash
npx tsx src/features/booster-queue/test-concurrent-jobs.ts
```

## Security Notes

- Worker runs in the same process as Next.js by default
- Access to `/api/worker-status` can be restricted by authentication
- LavinMQ credentials should be stored securely in environment variables
- Consider running worker in separate container for isolation in production
