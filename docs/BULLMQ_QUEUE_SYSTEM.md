# BullMQ Queue System for Image Processing

This document describes the implementation of BullMQ and Redis for queue-based image generation and editing.

## Overview

The system now uses BullMQ with Redis for background processing of image generation and editing tasks. This provides:

- **Scalability**: Handle multiple requests concurrently
- **Reliability**: Job retry mechanisms and error handling
- **Performance**: Non-blocking API responses
- **Monitoring**: Job status tracking and progress updates

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   API Routes    │    │   Redis Queue   │
│                 │    │                 │    │                 │
│ - Polls status  │───▶│ - Queues jobs   │───▶│ - Stores jobs   │
│ - Shows progress│    │ - Returns jobId │    │ - Manages state │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │   Workers       │
                       │                 │
                       │ - Process jobs  │
                       │ - Update status │
                       │ - Handle errors │
                       └─────────────────┘
```

## Components

### 1. Redis Configuration (`src/lib/redis.ts`)

- Connection to Redis instance
- Error handling and connection monitoring
- Lazy connection for better performance

### 2. Queue Management (`src/lib/queues.ts`)

- Queue definitions for image generation and editing
- Job data types and result types
- Queue management functions
- Job status tracking

### 3. Workers

- **Image Generation Worker** (`src/workers/imageGenerationWorker.ts`)
- **Image Edit Worker** (`src/workers/imageEditWorker.ts`)
- Background processing with progress updates
- Error handling and retry logic

### 4. API Endpoints

- **Image Generation** (`/api/generate-image`) - Queues generation jobs
- **Image Editing** (`/api/edit-image`) - Queues editing jobs
- **Job Status** (`/api/job-status/[jobId]`) - Returns job status

### 5. Frontend Integration

- Polling mechanism for job completion
- Progress updates in chat interface
- Real-time status updates

## Queue Configuration

### Image Generation Queue

- **Name**: `image-generation`
- **Concurrency**: 3 jobs
- **Retry**: 3 attempts with exponential backoff
- **Cleanup**: Keep 10 completed, 5 failed jobs

### Image Editing Queue

- **Name**: `image-editing`
- **Concurrency**: 2 jobs
- **Retry**: 3 attempts with exponential backoff
- **Cleanup**: Keep 10 completed, 5 failed jobs

## Job Data Types

### Image Generation Job

```typescript
interface ImageGenerationJobData {
  prompt: string;
  userId?: string;
  sessionId?: string;
  jobId: string;
}
```

### Image Edit Job

```typescript
interface ImageEditJobData {
  imageUrl: string;
  editPrompt: string;
  userId?: string;
  jobId: string;
}
```

## API Response Changes

### Before (Synchronous)

```json
{
  "success": true,
  "imageUrl": "data:image/png;base64,...",
  "prompt": "A beautiful sunset",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

### After (Asynchronous)

```json
{
  "success": true,
  "jobId": "uuid-here",
  "status": "queued",
  "message": "Image generation queued successfully",
  "prompt": "A beautiful sunset",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

## Frontend Workflow

1. **User submits request** → API queues job → Returns jobId
2. **Frontend polls status** → Shows progress updates
3. **Job completes** → Frontend receives result → Updates UI
4. **Error handling** → Shows error message if job fails

## Environment Variables

Add to your `.env.local`:

```bash
# Redis connection
# For local development:
REDIS_URL=redis://localhost:6379

# For production on Fly.io with Upstash Redis:
# REDIS_URL is automatically set when you attach Upstash Redis
# Create Upstash Redis: flyctl redis create
# Attach to app: flyctl redis attach <database-name>
# Format: redis://default:<password>@fly-<database-name>.upstash.io

# Google AI API keys
GEMINI_API_KEY=your-gemini-api-key
GOOGLE_GENAI_API_KEY=your-google-genai-api-key
```

## Running the System

### 1. Start Redis

- **Local Development**: Make sure your local Redis instance is running and accessible
- **Production (Fly.io)**: Use Upstash Redis (automatically managed by Fly.io)

### 2. Start the Application

```bash
npm run dev
```

### 3. Start Workers (in separate terminal)

```bash
# Development with auto-reload
npm run workers:image:dev

# Production
npm run workers:image
```

### 4. Monitor Queues

You can monitor queue status through the API:

```bash
curl http://localhost:3000/api/job-status/{jobId}?queue=image-generation
```

## Job Status States

- **waiting**: Job is queued but not yet started
- **active**: Job is currently being processed
- **completed**: Job finished successfully
- **failed**: Job failed after all retry attempts
- **delayed**: Job is scheduled for later execution
- **paused**: Job is paused

## Error Handling

### Worker Level

- Automatic retries with exponential backoff
- Detailed error logging
- Graceful failure handling

### API Level

- Input validation
- Authentication checks
- Queue availability checks

### Frontend Level

- Polling timeout handling
- Progress update failures
- Network error recovery

## Performance Considerations

### Concurrency Limits

- Image generation: 3 concurrent jobs
- Image editing: 2 concurrent jobs
- Adjust based on your Redis instance capacity

### Memory Management

- Jobs are automatically cleaned up after completion
- Failed jobs are kept for debugging
- Progress updates are stored in Redis

### Scaling

- Add more worker processes for higher throughput
- Use Redis Cluster for high availability
- Monitor queue lengths and processing times

## Monitoring and Debugging

### Queue Statistics

```typescript
import { getQueueStats } from '@lib/queues';

const stats = await getQueueStats();
console.log(stats);
```

### Job Details

```typescript
import { getJobStatus } from '@lib/queues';

const jobStatus = await getJobStatus('job-id', 'image-generation');
console.log(jobStatus);
```

### Worker Logs

Workers log important events:

- Job completion
- Job failures
- Worker errors
- Connection issues

## Migration from Synchronous to Asynchronous

The system maintains backward compatibility while providing the new queue-based functionality:

1. **API Changes**: Minimal - just returns jobId instead of immediate result
2. **Frontend Changes**: Added polling mechanism
3. **Database**: No changes required
4. **User Experience**: Better with progress updates

## Troubleshooting

### Common Issues

1. **Redis Connection Failed**

   - Check REDIS_URL format
   - Verify Redis instance is running
   - Check network connectivity

2. **Workers Not Processing Jobs**

   - Ensure workers are running
   - Check worker logs for errors
   - Verify API keys are configured

3. **Jobs Stuck in Queue**

   - Check worker concurrency limits
   - Monitor Redis memory usage
   - Restart workers if needed

4. **Frontend Polling Issues**
   - Check job status API endpoint
   - Verify jobId format
   - Check network connectivity

### Debug Commands

```bash
# Check Redis connection
redis-cli -u $REDIS_URL ping

# Monitor queue activity
redis-cli -u $REDIS_URL monitor

# Check queue lengths
redis-cli -u $REDIS_URL llen bull:image-generation:waiting
```

## Future Enhancements

1. **WebSocket Integration**: Real-time updates instead of polling
2. **Queue Dashboard**: Web interface for monitoring queues
3. **Priority Queues**: Different priority levels for jobs
4. **Batch Processing**: Process multiple images in one job
5. **Job Scheduling**: Schedule jobs for later execution
6. **Metrics Collection**: Detailed performance metrics
