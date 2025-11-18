# Fly.io Deployment Setup for AuthJS Migration

## Required Fly Secrets

The following environment variables must be set as Fly secrets before deploying:

### Authentication (AuthJS)

```bash
fly secrets set NEXTAUTH_SECRET="BFD0M64qDlj+X2Okv5rZQGqfPG2mRuU36mDGYJ+eCqY="
fly secrets set GOOGLE_CLIENT_ID="REDACTED_GOOGLE_OAUTH_CLIENT_ID"
fly secrets set GOOGLE_CLIENT_SECRET="REDACTED_GOOGLE_OAUTH_CLIENT_SECRET"
```

### Database

```bash
fly secrets set DATABASE_URL="REDACTED_SECRET"
```

### Message Queue

```bash
fly secrets set AMQP_URL="amqps://qradmozb:RojwBNhASyHu604DNmwpZbO8Pk2NcB5J@chimpanzee.rmq.cloudamqp.com/qradmozb"
```

### External APIs

```bash
fly secrets set REPLICATE_API_TOKEN="REDACTED_SECRET"
fly secrets set GEMINI_API_KEY="REDACTED_SECRET"
```

### PayPal Configuration

```bash
fly secrets set PAYPAL_CLIENT_SECRET="EAFQVxui0cUs1_UcK9FHm1vLYC8ctITCDaQycsidIC0q9Xs_qSicPBSPoyTFu2P-T1kRZ-mQHWkMH6yz"
fly secrets set PAYPAL_WEBHOOK_ID="59Y7375539060113F"
```

### Backblaze B2 Storage

```bash
fly secrets set B2_KEY_ID="005b2784557c8a40000000036"
fly secrets set B2_APP_KEY="REDACTED_SECRET"
```

### Admin & System Configuration

```bash
fly secrets set ADMIN_EMAIL="willcruzdesigner@gmail.com"
fly secrets set ADMIN_USER_ID="eba02976-5458-4ca9-843d-8a5d4a9ad8d0"
fly secrets set CRON_SECRET="6758e4ba608a1ae57c7d3053cbc609624f53d1bb38e5ea8f3f0607cfc2cd9c36"
```

### System Settings

```bash
fly secrets set ENABLE_PARALLEL_SUBTASKS="true"
fly secrets set DISABLE_BOOSTER_WORKER="false"
fly secrets set RABBITMQ_CHANNEL_POOL_SIZE="5"
fly secrets set RABBITMQ_MAX_RETRIES="3"
fly secrets set RABBITMQ_STREAM_RETENTION="7D"
fly secrets set RABBITMQ_PREFETCH_COUNT="2"
fly secrets set RABBITMQ_MEMORY_LIMIT="10485760"
fly secrets set ENABLE_METRICS_QUEUE="false"
```

### File Storage & CDN

```bash
fly secrets set B2_ENDPOINT="https://s3.us-east-005.backblazeb2.com"
fly secrets set B2_REGION="us-east-005"
fly secrets set B2_BUCKET="printeregg"
fly secrets set B2_PUBLIC_URL="https://f005.backblazeb2.com/file/printeregg"
```

### Pokedex API

```bash
fly secrets set POKEDEX_UPSTREAM_URL="https://pokeapi.co/api/v2/pokemon-species?limit=2000"
fly secrets set POKEDEX_SPECIES_URL="/api/pokedex-cache"
fly secrets set POKEDEX_CACHE_PATH=".cache/pokedex-species.json"
```

## Changes Made

### fly.toml Updates

- Removed Stack Auth environment variables (NEXT_PUBLIC_STACK_PROJECT_ID, NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY)
- Added NEXTAUTH_URL for production deployment
- Kept existing public environment variables for PayPal and admin configuration

### Dockerfile Updates

- Removed Stack Auth build arguments and environment variables
- Added NEXTAUTH_URL as a build argument for proper Next.js configuration
- Streamlined build process for AuthJS

## Deployment Commands

1. Set all secrets using the commands above
2. Deploy the application:
   ```bash
   fly deploy
   ```

## Notes

- The application now uses AuthJS (NextAuth.js v5) instead of Stack Auth
- Google OAuth is configured as the authentication provider
- Database adapter uses Drizzle ORM with the existing auth schema
- All sensitive data is properly configured as Fly secrets rather than environment variables
