# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Core Development

- `npm run dev` - Start Next.js development server
- `npm run build` - Build production application
- `npm run start` - Start production server
- `npm run lint` - Lint TypeScript/React code
- `npm run lint:fix` - Auto-fix lint errors
- `npm run typecheck` - Validate TypeScript types

### Database Operations

- `npm run db:generate` - Generate Drizzle migrations
- `npm run db:migrate` - Apply database migrations
- `npm run db:push` - Safely sync schema (uses generate + migrate)
- `npm run db:push:direct` - Direct push (may prompt for table/column naming)
- `npm run db:studio` - Open Drizzle Studio for database management

### Worker Management

- `npm run worker:booster` - Run booster queue worker standalone
- `npm run worker:booster:standalone` - Dev server + separate worker process
- Check worker status at `/api/worker-status`

### Data Management

- `npm run create:data` - Generate card image path arrays (auto-runs before build/start)
- `npm run optimize:images` - Optimize images in assets folder

### Testing & Utilities

- `npm run test:unique-names` - Test Pokemon name uniqueness
- `npm run seed:drop` - Seed single drop data
- `npm run seed:drops:all` - Seed drops for all packs
- `npm run seed:drops:wipe` - Clear all drop data

## Architecture Overview

### Application Structure

This is a **Next.js 15** application with the **App Router** using:

- **TypeScript** with strict configuration
- **Drizzle ORM** with PostgreSQL (Neon database)
- **NextAuth v5** for authentication (Google provider)
- **Material-UI** for core components
- **Tailwind CSS** for styling
- **pg-boss** for persistent job queues

### Key Features

1. **Pokemon Card Creator** - Custom card generation with AI image generation
2. **Booster Pack System** - Queue-based pack opening with persistent jobs
3. **Marketplace** - User-to-user card trading system
4. **Credit System** - Atomic transactions with enhanced security
5. **Gallery & Social** - Card sharing, likes, comments, follows

### Directory Structure

#### Core Application (`app/`)

- App Router pages and API routes
- Authentication and layout components
- Feature-specific page components

#### Source Code (`src/`)

- **`features/`** - Modular feature implementations
  - `cardEditor/` - Extensive card creation system with contexts and form logic
  - `booster-queue/` - Queue management using pg-boss for persistent jobs
  - `booster/` - Pack definitions and opening mechanics
  - `analytics/` - GTM and GoatCounter tracking
  - `generation/` - AI services for images, names, and cards
- **`components/`** - Reusable UI components
- **`db/`** - Database schema, queries, and utilities
- **`services/`** - Business logic services
- **`utils/`** - Helper functions and utilities

#### Database Schema (`src/db/schema/`)

Key tables: `cards`, `users`, `booster-jobs`, `credit-transactions`, `marketplace`, `notifications`

### Important Patterns

#### Context-Based State Management

The card editor uses extensive React Context for state management:

- `cardOptions` - Form data and validation
- `cardLogic` - Business rules and relationships
- `cardStyles` - Visual presentation logic
- Each context has dedicated hooks and components

#### Queue-Based Processing

Booster pack opening uses pg-boss for reliable job processing:

- Jobs persist across restarts
- Automatic retries with exponential backoff
- Worker starts automatically via `instrumentation.ts`

#### TypeScript Path Aliases

```typescript
@cardEditor/* → src/features/cardEditor/*
@features/* → src/features/*
@components/* → src/components/*
@utils/* → src/utils/*
@hooks/* → src/hooks/*
```

### Security Considerations

#### Credit System Security

- Uses atomic SQL transactions to prevent race conditions
- Input validation middleware for all credit operations
- Comprehensive audit logging in `credit-transactions` table
- Never directly modify user credits - always use `CreditService`

#### Authentication

- NextAuth v5 with database sessions
- Google OAuth provider
- User data stored in separate `auth_users` table
- Custom session callbacks for user ID injection

### Development Workflow

#### Adding New Card Assets

1. Add metadata to appropriate data file (e.g., `src/features/cardEditor/cardOptions/setIcon/data.ts`)
2. Place PNG image in correct asset folder (`public/assets/`)
3. Run `npm run create:data` to refresh image path arrays
4. Restart development server

#### Database Changes

1. Modify schema files in `src/db/schema/`
2. Run `npm run db:push` to safely sync schema changes (recommended)
3. Alternative: `npm run db:generate` then `npm run db:migrate` for production
4. Use `npm run db:push:direct` only if you need direct Drizzle push (may prompt)

#### Worker Management

- Worker auto-starts with Next.js app via `instrumentation.ts`
- Set `DISABLE_BOOSTER_WORKER=true` to disable auto-start
- Monitor queue health at `/api/queue-stats`

### Testing & Debugging

#### Available Test Scripts

- `scripts/test-credit-security.ts` - Comprehensive credit system testing
- `scripts/test-pg-boss-*.ts` - Queue system validation
- `scripts/debug-*.ts` - Various debugging utilities

#### Common Debugging

- Database schema issues: Use `npm run db:studio`
- Queue problems: Check `/api/worker-status` and pg-boss tables
- Credit issues: Review `credit-transactions` table audit logs

### Performance Notes

- Image optimization runs automatically before builds
- Bundle analyzer available with `ANALYZE=true npm run build`
- Card image paths pre-generated for faster rendering
- Connection pooling enabled for database operations

### URL Consistency for Cards

Cards maintain stable URLs across ownership transfers:

- **Canonical route**: `/gallery/[id]` (owner-independent)
- **Legacy route**: `/u/[username]/card/[id]` (redirects to canonical)
- Middleware automatically redirects username-based URLs with 301 status
- All share functionality uses canonical URLs
- Marketplace transfers preserve card accessibility
