# Pokemon Backend - Sanic API

High-performance backend service built with Sanic for handling complex API orchestrations that were bottlenecking the Next.js application.

## Architecture

This Sanic backend handles the most resource-intensive operations:

- **Booster Pack Opening** - Complex atomic transactions with queue management
- **Marketplace Operations** - Heavy database queries with joins and filtering  
- **PayPal Payment Processing** - Multi-table atomic operations
- **Card Queries** - Database-intensive operations with caching
- **AI Generation** - Credit management with external API integration

## Setup

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Configure environment**:
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Run the server**:
   ```bash
   # Development
   python app.py
   
   # Production with Docker
   docker-compose up -d
   ```

## Environment Variables

See `.env.example` for all required configuration variables.

Key variables:
- `DATABASE_URL` - PostgreSQL connection string
- `NEXTJS_URL` - Next.js application URL for callbacks
- `REDIS_URL` - Redis for caching and queues
- API keys for external services (Replicate, Google AI, PayPal)

## API Endpoints

All endpoints are prefixed with `/api`:

- `POST /api/booster/open` - Open booster packs
- `GET|POST /api/marketplace` - Marketplace operations
- `GET|POST /api/cards` - Card queries and creation  
- `POST /api/generation/simple-card` - AI card generation
- `POST /api/generation/images` - AI image generation
- `POST /api/paypal/capture-order` - PayPal payment capture

## Performance Features

- **Connection Pooling** - Efficient database connection management
- **Async Operations** - Non-blocking I/O throughout
- **Atomic Transactions** - Complex multi-table operations
- **Caching Headers** - Optimized response caching
- **Error Handling** - Comprehensive error responses with fallbacks

## Integration

Next.js routes automatically proxy to Sanic for performance-critical endpoints using the `proxyToSanic` utility. Authentication is handled via session forwarding.

## Development

- Set `DEBUG=true` and `AUTO_RELOAD=true` for development
- Use `ENABLE_QUERY_LOGGING=true` to debug database queries
- Monitor performance with built-in response time headers

## Production

Deploy using Docker Compose:

```bash
docker-compose up -d
```

The service includes:
- Health checks
- Automatic restarts  
- Log volume mounting
- Redis for caching
- Connection pooling
- Performance monitoring