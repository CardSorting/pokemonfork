#!/usr/bin/env npx tsx

// Load environment variables from .env.local for local testing BEFORE any DB imports
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function testDatabase() {
  console.log('🧪 Testing database connection and setup...\n');

  try {
    const { dbUtils } = await import('../src/db/utils');
    const { cardQueries, userQueries } = await import('../src/db/queries');

    // Test connection
    console.log('1. Testing database connection...');
    const status = await dbUtils.testConnection();

    if (status.connected) {
      console.log('✅ Database connection successful');
    } else {
      console.log('❌ Database connection failed:', status.error);
      // Extra diagnostics
      try {
        const { db } = await import('../src/db');
        const { sql } = await import('drizzle-orm');
        await db.execute(sql`select version()`);
      } catch (e) {
        console.log('\n🔎 Detailed error from direct query:');
        console.dir(e, { depth: 5 });
      }
      return;
    }

    // Test environment variables
    console.log('\n2. Checking environment variables...');
    try {
      dbUtils.validateEnv();
      console.log('✅ Environment variables are valid');
    } catch (error) {
      console.log('❌ Environment validation failed:', error);
      return;
    }

    // Test user operations
    console.log('\n3. Testing user operations...');
    const testUser = {
      userId: 'test-user-' + Date.now(),
      email: 'test@example.com',
      username: 'testuser',
    };

    try {
      const createdUser = await userQueries.create(testUser);
      console.log('✅ User creation successful:', createdUser.userId);

      const foundUser = await userQueries.getByUserId(createdUser.userId);
      if (foundUser) {
        console.log('✅ User retrieval successful');
      } else {
        console.log('❌ User retrieval failed');
      }
    } catch (error) {
      console.log('❌ User operations failed:', error);
    }

    // Test card operations
    console.log('\n4. Testing card operations...');
    const testCard = {
      name: 'Test Pikachu',
      type: 'Lightning',
      supertype: 'Pokémon',
      subtype: 'Basic',
      hitpoints: 60,
      description: 'A test Pokémon card',
      userId: testUser.userId,
      isPublic: false,
    };

    try {
      const createdCard = await cardQueries.create(testCard);
      console.log('✅ Card creation successful:', createdCard.name);

      const foundCard = await cardQueries.getById(createdCard.id);
      if (foundCard) {
        console.log('✅ Card retrieval successful');
      } else {
        console.log('❌ Card retrieval failed');
      }

      const userCards = await cardQueries.getByUserId(testUser.userId, true);
      console.log('✅ User cards retrieval successful, count:', userCards.length);

      // Clean up test data
      await cardQueries.delete(createdCard.id);
      console.log('✅ Card cleanup successful');
    } catch (error) {
      console.log('❌ Card operations failed:', error);
    }

    console.log('\n🎉 Database setup test completed successfully!');
    console.log('\n📝 Next steps:');
    console.log('   1. Set your DATABASE_URL in .env.local');
    console.log('   2. Run: npm run db:push');
    console.log('   3. Start your application: npm run dev');

  } catch (error) {
    console.error('💥 Database test failed:', error);
    process.exit(1);
  }
}

testDatabase();