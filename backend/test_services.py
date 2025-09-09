#!/usr/bin/env python3
"""
Test script to verify the database services are working correctly
"""
import asyncio
import os
import sys
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Add current directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from database import db
from services.card_service import card_service
from services.social_service import social_service
from services.user_service import user_service

async def test_database_connection():
    """Test basic database connectivity"""
    print("🔌 Testing database connection...")
    try:
        # Initialize database connection
        database_url = os.getenv("DATABASE_URL")
        if not database_url:
            print("❌ DATABASE_URL environment variable not set")
            return False
        
        await db.init_pool(database_url)
        
        # Test basic query
        result = await db.fetch_one("SELECT 1 as test")
        if result and result['test'] == 1:
            print("✅ Database connection successful")
            return True
        else:
            print("❌ Database query returned unexpected result")
            return False
            
    except Exception as e:
        print(f"❌ Database connection failed: {e}")
        return False

async def test_card_service():
    """Test card service operations"""
    print("\n🃏 Testing card service...")
    try:
        # Test getting public cards
        cards = await card_service.get_public_cards(limit=5)
        print(f"✅ Retrieved {len(cards)} public cards")
        
        # Test cards summary
        summary = await card_service.get_cards_summary(is_public=True, limit=3)
        print(f"✅ Retrieved {len(summary)} cards in summary format")
        
        return True
    except Exception as e:
        print(f"❌ Card service test failed: {e}")
        return False

async def test_social_service():
    """Test social service operations"""
    print("\n👥 Testing social service...")
    try:
        # Test getting like count for a card (assuming card ID 1 exists)
        like_count = await social_service.get_card_like_count(1)
        print(f"✅ Retrieved like count: {like_count} for card 1")
        
        # Test getting comment count
        comment_count = await social_service.get_card_comment_count(1)
        print(f"✅ Retrieved comment count: {comment_count} for card 1")
        
        return True
    except Exception as e:
        print(f"❌ Social service test failed: {e}")
        return False

async def test_user_service():
    """Test user service operations"""
    print("\n👤 Testing user service...")
    try:
        # Test getting a user by ID (this might fail if no users exist)
        # This is just testing that the service methods work without errors
        user = await user_service.get_user_by_id("non-existent-user")
        if user is None:
            print("✅ User service correctly returned None for non-existent user")
        else:
            print(f"✅ Found user: {user.user_id}")
        
        return True
    except Exception as e:
        print(f"❌ User service test failed: {e}")
        return False

async def main():
    """Run all tests"""
    print("🚀 Starting database service tests...\n")
    
    # Test database connection first
    db_ok = await test_database_connection()
    if not db_ok:
        print("\n❌ Database connection failed, cannot proceed with other tests")
        return False
    
    # Test services
    card_ok = await test_card_service()
    social_ok = await test_social_service() 
    user_ok = await test_user_service()
    
    # Cleanup
    await db.close()
    
    # Summary
    print(f"\n📊 Test Results:")
    print(f"   Database: {'✅' if db_ok else '❌'}")
    print(f"   Card Service: {'✅' if card_ok else '❌'}")
    print(f"   Social Service: {'✅' if social_ok else '❌'}")
    print(f"   User Service: {'✅' if user_ok else '❌'}")
    
    all_passed = db_ok and card_ok and social_ok and user_ok
    print(f"\n{'🎉 All tests passed!' if all_passed else '💥 Some tests failed'}")
    
    return all_passed

if __name__ == "__main__":
    success = asyncio.run(main())
    sys.exit(0 if success else 1)