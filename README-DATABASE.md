# Database Setup with Drizzle ORM and Neon

This project uses Drizzle ORM with Neon PostgreSQL for database management.

## 🚨 Schema Synchronization Issues

### Recent Fixes Applied

The database schema had synchronization issues where:

- Collections and collection_cards tables were missing from generated schema.ts
- Migrations would get "stuck" on interactive prompts
- Foreign key constraints weren't properly handled in schema files
- Circular dependencies prevented proper relationship definitions

### ✅ What's Been Fixed

1. **Schema Sync**: Added proper exports and relationships for collections tables
2. **Migration Strategy**: Replaced direct push with proper migration workflow
3. **Foreign Key Handling**: Implemented relations.ts for complex relationships
4. **Non-Interactive Migrations**: Created automated migration scripts

### 🔧 New Migration Commands

- `npm run db:migrate:schema` - Complete migration process (generate + migrate + introspect)
- `npm run db:push:auto` - Automated push with timeout and conflict resolution

* **Use `db:migrate:schema` instead of `db:push` to avoid getting stuck on prompts.**

## 🚀 Quick Start

1. **Set up your database URL**:

   ```bash
   cp .env.example .env.local
   # Add your Neon database URL to .env.local
   ```

2. **Push the schema to your database**:

   ```bash
   npm run db:push
   ```

3. **Test the setup**:
   ```bash
   npx tsx scripts/test-db.ts
   ```

## 📊 Database Schema

### Cards Table

- `id` - Primary key
- `name` - Card name
- `description` - Card description
- `type` - Pokemon type (Fire, Water, etc.)
- `subtype` - Card subtype (Basic, Stage 1, etc.)
- `supertype` - Card supertype (Pokémon, Trainer, Energy)
- `rarity` - Card rarity
- `hitpoints` - HP value
- `cardNumber` - Card number in set
- `totalInSet` - Total cards in set
- `illustrator` - Artist name
- `dexEntry` - Pokedex entry
- `dexStats` - Height, weight, category (JSON)
- `moves` - Attack moves (JSON array)
- `ability` - Pokemon ability (JSON)
- `weakness` - Type weakness (JSON)
- `resistance` - Type resistance (JSON)
- `retreatCost` - Retreat cost
- `imageData` - Image URLs and crop data (JSON)
- `userId` - Owner user ID
- `isPublic` - Whether card is publicly visible
- `createdAt` - Creation timestamp
- `updatedAt` - Last update timestamp

### Users Table

- `id` - Primary key
- `userId` - Unique user identifier
- `email` - User email
- `username` - Display name
- `isActive` - Account status
- `createdAt` - Creation timestamp
- `updatedAt` - Last update timestamp

## 🛠 Available Commands

- `npm run db:generate` - Generate migration files
- `npm run db:migrate` - Run pending migrations
- `npm run db:push` - Push schema changes directly (development)
- `npm run db:studio` - Open Drizzle Studio

## 📡 API Endpoints

### Cards

- `GET /api/cards` - List cards with filters
- `POST /api/cards` - Create new card
- `GET /api/cards/[id]` - Get specific card
- `PUT /api/cards/[id]` - Update card
- `DELETE /api/cards/[id]` - Delete card

### Database Status

- `GET /api/db/status` - Check database connection

## 🔍 Query Examples

```typescript
import { cardQueries, userQueries } from './src/db/queries';

// Create a new card
const newCard = await cardQueries.create({
  name: 'Pikachu',
  type: 'Lightning',
  supertype: 'Pokémon',
  hitpoints: 60,
  userId: 'user123',
  isPublic: true,
});

// Get public cards
const publicCards = await cardQueries.getPublicCards(20, 0);

// Search cards by name
const searchResults = await cardQueries.searchByName('Pikachu');

// Create or update user
const user = await userQueries.upsert({
  userId: 'user123',
  email: 'user@example.com',
  username: 'pokefan',
});
```

## 🔧 Development Tips

1. **Use Drizzle Studio** for visual database management:

   ```bash
   npm run db:studio
   ```

2. **Generate migrations** when changing schema:

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

3. **For quick prototyping**, use `db:push` to sync schema directly

4. **Test your setup** with the provided test script:
   ```bash
   npx tsx scripts/test-db.ts
   ```

## 🌐 Neon Integration

This setup includes Neon MCP server integration for Claude Code:

- Database management through Claude Code
- OAuth authentication flow
- Direct database operations

To authenticate with Neon in Claude Code:

```bash
/mcp
```

## 🔒 Security Notes

- Never commit `.env.local` to version control
- Use different databases for development/production
- Validate all user inputs before database operations
- Use parameterized queries (Drizzle handles this automatically)

## ☁️ Object Storage (Backblaze B2, S3-compatible)

Set these environment variables to enable automatic upload of generated images to Backblaze:

- `B2_ENDPOINT` (e.g. https://s3.us-west-004.backblazeb2.com)
- `B2_REGION` (e.g. us-west-004)
- `B2_BUCKET` (bucket name)
- `B2_KEY_ID` (application key ID)
- `B2_APP_KEY` (application key secret)
- `B2_PUBLIC_URL` (optional, public base URL like https://f004.backblazeb2.com/file/<bucket>)

When configured, `/api/generate-images` will upload generated images and return public URLs instead of data URIs.

## 🆕 Enhanced Collection Social Features

### Database Improvements Applied

The database now supports a comprehensive social collection platform with:

#### 🗂️ Enhanced Collections Table (27 Columns)

- **Privacy Controls**: Private, public, shared, unlisted visibility
- **Advanced Metadata**: Themes, difficulty (1-5), language support
- **Collaboration**: Multi-user editing with permission controls
- **Analytics Ready**: Likes, comments, ratings, views tracking
- **Templates**: Reusable collection templates with versioning

#### 📊 Social Engagement Tables (7 New Tables)

- `collection_likes` - User likes with deduplication
- `collection_comments` - Full discussion system with timestamps
- `collection_ratings` - 1-5 star ratings with written reviews
- `collection_views` - Intelligent view tracking (anti-spam)
- `collection_followers` - Collection-specific following system
- `collection_tags` - Taxonomy for discovery (15 pre-seeded tags)
- `collection_tag_relations` - Many-to-many tag associations

#### 🏷️ Pre-seeded Collection Tags

Pokémon, Strategy, Competitive, Casual, Retro, Artistic, Themed, Draft, Standard, Legacy, EDH, Modern, Pioneer, Pauper, Vintage

## **Next Steps for Your Application:**

### **Immediate Actions:**

1. **Update API Routes** - Add social endpoints to collections API

   - POST `/api/collections/[id]/like` - Like/unlike collections
   - POST `/api/collections/[id]/comments` - Add collection comments
   - POST `/api/collections/[id]/ratings` - Rate collections
   - GET `/api/collections/[id]/social` - Get social data
   - POST `/api/collections/[id]/follow` - Follow collections

2. **Build UI Components** - Likes, comments, ratings, followers components

   - Collection social sidebar with engagement stats
   - Comment thread component for discussions
   - Star rating component with review forms
   - Follow/unfollow buttons with follower counts
   - Tag filtering and search interface

3. **Implement Search** - Tag-based discovery interface
   - Collection search with tag filters
   - Trending/popular collection feeds
   - Collection recommendations based on user activity
   - Advanced filtering by themes, difficulty, language

### **Optional Enhancements:**

- **Template Collections** - Marketplace for reusable collection templates
- **Collaboration Tools** - Advanced multi-user editing features
- **Notification System** - Alerts for social activity on followed collections
- **Trending Algorithm** - Automated calculation of trending collections
- **Admin Features** - Featured collections management panel
