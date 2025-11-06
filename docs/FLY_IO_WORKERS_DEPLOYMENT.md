# Fly.io Deployment with Redis Workers

This document describes how to deploy the application to Fly.io with Redis workers for image processing.

## Architecture Overview

The deployment consists of two separate processes:

1. **App Process**: Main Next.js application (port 3000)
2. **Workers Process**: Redis workers for image processing (port 3001)

## Configuration

### fly.toml Structure

```toml
# Main application process
[[processes]]
  app = "npm start"
  workers = "npm run workers:image"

# App VM configuration
[[vm]]
  memory = '1gb'
  cpu_kind = 'shared'
  cpus = 1
  processes = ['app']

# Workers VM configuration
[[vm]]
  memory = '512mb'
  cpu_kind = 'shared'
  cpus = 1
  processes = ['workers']

# Workers health check service
[[services]]
  protocol = 'tcp'
  internal_port = 3001
  processes = ['workers']

  [[services.ports]]
    port = 3001
    handlers = ['http']
    force_https = false
```

## Deployment Process

### 1. Prerequisites

- Fly.io CLI installed and authenticated
- Upstash Redis database created and attached to your app
- Environment variables configured

#### Setting Up Upstash Redis

If you haven't already created an Upstash Redis database:

```bash
# Create a new Upstash Redis database
flyctl redis create

# Follow the prompts to:
# - Select your organization
# - Choose a database name
# - Select primary region (recommended: same as your app region)
# - Enable eviction if needed

# Attach the database to your app
flyctl redis attach <database-name>
```

The `flyctl redis attach` command will automatically:
- Set the `REDIS_URL` environment variable as a Fly.io secret
- Configure the connection string for your app

To verify the Redis connection:

```bash
# List attached Redis databases
flyctl redis list

# Check Redis status
flyctl redis status <database-name>
```

### 2. Deploy with Workers

```bash
# Use the deployment script (recommended)
npm run deploy:workers

# Or deploy manually
flyctl deploy
```

### 3. Verify Deployment

```bash
# Check application status
flyctl status

# Check machine information
flyctl machines list

# Monitor worker logs
flyctl logs --app pokecardmaker-net --process workers

# Test health check
curl https://pokecardmaker-net.fly.dev:3001/health
```

## Environment Variables

### Required Secrets

```bash
# Redis connection (automatically set when you attach Upstash Redis)
# If you need to set it manually:
flyctl secrets set REDIS_URL="redis://default:<password>@fly-<database-name>.upstash.io"

# Worker configuration
flyctl secrets set WORKER_PORT="3001"

# API keys
flyctl secrets set GEMINI_API_KEY="your-gemini-api-key"
flyctl secrets set GOOGLE_GENAI_API_KEY="your-google-genai-api-key"
```

**Note**: The `REDIS_URL` secret is automatically configured when you attach an Upstash Redis database using `flyctl redis attach`. You typically don't need to set it manually.

### Optional Configuration

```bash
# Worker concurrency (default: 3 for generation, 2 for editing)
flyctl secrets set WORKER_CONCURRENCY="3"

# Health check interval
flyctl secrets set HEALTH_CHECK_INTERVAL="30000"
```

## Monitoring and Health Checks

### Health Check Endpoint

The workers process exposes a health check endpoint:

```
GET https://pokecardmaker-net.fly.dev:3001/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "workers": {
    "imageGeneration": "running",
    "imageEdit": "running"
  }
}
```

### Log Monitoring

```bash
# Monitor all logs
flyctl logs --app pokecardmaker-net

# Monitor worker logs only
flyctl logs --app pokecardmaker-net --process workers

# Monitor app logs only
flyctl logs --app pokecardmaker-net --process app

# Follow logs in real-time
flyctl logs --app pokecardmaker-net --follow
```

### Queue Statistics

Monitor queue performance through the API:

```bash
# Get queue statistics
curl https://pokecardmaker-net.fly.dev/api/queue-stats

# Get job status
curl https://pokecardmaker-net.fly.dev/api/job-status/{jobId}?queue=image-generation
```

## Scaling

### Horizontal Scaling

```bash
# Scale app process
flyctl scale count 2 --process app

# Scale workers process
flyctl scale count 3 --process workers
```

### Vertical Scaling

```bash
# Increase app memory
flyctl scale memory 2048 --process app

# Increase workers memory
flyctl scale memory 1024 --process workers
```

## Troubleshooting

### Common Issues

1. **Workers not starting**
   ```bash
   # Check worker logs
   flyctl logs --app pokecardmaker-net --process workers
   
   # Verify Redis connection
   flyctl secrets list
   ```

2. **Redis connection issues**
   ```bash
   # Check if Redis is attached
   flyctl redis list
   
   # Verify Redis URL is set
   flyctl secrets list | grep REDIS_URL
   
   # Check Redis status
   flyctl redis status <database-name>
   ```

3. **Jobs stuck in queue**
   ```bash
   # Check queue statistics
   curl https://pokecardmaker-net.fly.dev/api/queue-stats
   
   # Restart workers
   flyctl machines restart --process workers
   ```

4. **Health check failing**
   ```bash
   # Test health endpoint
   curl https://pokecardmaker-net.fly.dev:3001/health
   
   # Check worker process status
   flyctl status --process workers
   ```

### Debug Commands

```bash
# SSH into worker machine
flyctl ssh console --process workers

# Check Redis connection from worker
redis-cli -u $REDIS_URL ping

# Or check Redis connection using Upstash status
flyctl redis status <database-name>

# View worker process details
flyctl machines list --process workers
```

## Performance Optimization

### Resource Allocation

- **App Process**: 1GB RAM, 1 CPU (handles web requests)
- **Workers Process**: 512MB RAM, 1 CPU (handles background jobs)

### Queue Configuration

- **Image Generation**: 3 concurrent jobs
- **Image Editing**: 2 concurrent jobs
- **Retry Policy**: 3 attempts with exponential backoff
- **Job Cleanup**: Keep 10 completed, 5 failed jobs

### Monitoring Metrics

- Queue length monitoring
- Job completion rates
- Error rates
- Processing times
- Memory usage

## Security Considerations

### Network Security

- Workers run on internal network
- Health check endpoint is public (port 3001)
- Redis connection uses authentication

### Environment Variables

- All sensitive data stored as Fly.io secrets
- No hardcoded credentials in code
- Redis password protected

## Backup and Recovery

### Redis Data

- Upstash Redis automatically handles persistence and backups
- Monitor Redis memory usage through Fly.io dashboard
- Upstash provides automatic backups and point-in-time recovery

### Worker State

- Workers are stateless
- Job state stored in Redis
- Automatic restart on failure

## Cost Optimization

### Resource Usage

- Workers use minimal resources (512MB RAM)
- Auto-scaling based on queue length
- Efficient job processing

### Monitoring Costs

- Monitor Fly.io usage dashboard
- Set up billing alerts
- Optimize based on actual usage patterns

## Maintenance

### Regular Tasks

1. Monitor queue performance
2. Check worker health
3. Review error logs
4. Update dependencies
5. Scale resources as needed

### Updates

```bash
# Deploy updates
npm run deploy:workers

# Rollback if needed
flyctl releases rollback
```

This deployment configuration ensures reliable, scalable image processing with proper monitoring and health checks.
