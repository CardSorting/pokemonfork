import asyncpg
from typing import List, Dict, Any, Optional
from loguru import logger
from datetime import datetime

from database import db

class SocialService:
    """Service for handling social features (follows, likes, comments)"""
    
    # Follow operations
    async def follow_user(self, follower_user_id: str, following_user_id: str) -> bool:
        """Follow a user"""
        try:
            if not follower_user_id or not following_user_id or follower_user_id == following_user_id:
                return False
            
            query = """
                INSERT INTO follows (follower_user_id, following_user_id)
                VALUES ($1, $2)
                ON CONFLICT DO NOTHING
            """
            
            await db.execute(query, follower_user_id, following_user_id)
            return True
            
        except Exception as e:
            logger.error(f"Error following user {following_user_id} by {follower_user_id}: {e}")
            return False
    
    async def unfollow_user(self, follower_user_id: str, following_user_id: str) -> bool:
        """Unfollow a user"""
        try:
            query = """
                DELETE FROM follows 
                WHERE follower_user_id = $1 AND following_user_id = $2
            """
            
            result = await db.execute(query, follower_user_id, following_user_id)
            return "DELETE 1" in result
            
        except Exception as e:
            logger.error(f"Error unfollowing user {following_user_id} by {follower_user_id}: {e}")
            return False
    
    async def is_following(self, follower_user_id: str, following_user_id: str) -> bool:
        """Check if user is following another user"""
        try:
            query = """
                SELECT 1 FROM follows 
                WHERE follower_user_id = $1 AND following_user_id = $2
                LIMIT 1
            """
            
            result = await db.fetch_one(query, follower_user_id, following_user_id)
            return result is not None
            
        except Exception as e:
            logger.error(f"Error checking follow status between {follower_user_id} and {following_user_id}: {e}")
            return False
    
    async def get_follow_counts(self, user_id: str) -> Dict[str, int]:
        """Get follower and following counts for a user"""
        try:
            # Get followers count
            followers_query = """
                SELECT COUNT(*) as count FROM follows 
                WHERE following_user_id = $1
            """
            followers_result = await db.fetch_one(followers_query, user_id)
            followers_count = followers_result['count'] if followers_result else 0
            
            # Get following count
            following_query = """
                SELECT COUNT(*) as count FROM follows 
                WHERE follower_user_id = $1
            """
            following_result = await db.fetch_one(following_query, user_id)
            following_count = following_result['count'] if following_result else 0
            
            return {
                "followers": int(followers_count),
                "following": int(following_count)
            }
            
        except Exception as e:
            logger.error(f"Error getting follow counts for user {user_id}: {e}")
            return {"followers": 0, "following": 0}
    
    # Card like operations
    async def like_card(self, card_id: int, user_id: str) -> bool:
        """Like a card"""
        try:
            query = """
                INSERT INTO card_likes (card_id, user_id, created_at)
                VALUES ($1, $2, $3)
                ON CONFLICT DO NOTHING
            """
            
            await db.execute(query, card_id, user_id, datetime.utcnow())
            return True
            
        except Exception as e:
            logger.error(f"Error liking card {card_id} by user {user_id}: {e}")
            return False
    
    async def unlike_card(self, card_id: int, user_id: str) -> bool:
        """Unlike a card"""
        try:
            query = """
                DELETE FROM card_likes 
                WHERE card_id = $1 AND user_id = $2
            """
            
            result = await db.execute(query, card_id, user_id)
            return "DELETE 1" in result
            
        except Exception as e:
            logger.error(f"Error unliking card {card_id} by user {user_id}: {e}")
            return False
    
    async def is_card_liked(self, card_id: int, user_id: str) -> bool:
        """Check if user has liked a card"""
        try:
            query = """
                SELECT 1 FROM card_likes 
                WHERE card_id = $1 AND user_id = $2
                LIMIT 1
            """
            
            result = await db.fetch_one(query, card_id, user_id)
            return result is not None
            
        except Exception as e:
            logger.error(f"Error checking like status for card {card_id} by user {user_id}: {e}")
            return False
    
    async def get_card_like_count(self, card_id: int) -> int:
        """Get like count for a card"""
        try:
            query = """
                SELECT COUNT(*) as count FROM card_likes 
                WHERE card_id = $1
            """
            
            result = await db.fetch_one(query, card_id)
            return int(result['count']) if result else 0
            
        except Exception as e:
            logger.error(f"Error getting like count for card {card_id}: {e}")
            return 0
    
    # Card comment operations
    async def get_card_comments(
        self, 
        card_id: int, 
        limit: int = 20, 
        offset: int = 0
    ) -> List[Dict[str, Any]]:
        """Get comments for a card"""
        try:
            safe_limit = max(1, min(50, limit))
            safe_offset = max(0, offset)
            
            query = """
                SELECT * FROM card_comments 
                WHERE card_id = $1
                ORDER BY created_at DESC 
                LIMIT $2 OFFSET $3
            """
            
            results = await db.fetch_all(query, card_id, safe_limit, safe_offset)
            return [dict(row) for row in results]
            
        except Exception as e:
            logger.error(f"Error fetching comments for card {card_id}: {e}")
            return []
    
    async def add_card_comment(
        self, 
        card_id: int, 
        user_id: str, 
        content: str
    ) -> Optional[Dict[str, Any]]:
        """Add a comment to a card"""
        try:
            query = """
                INSERT INTO card_comments (card_id, user_id, content, created_at)
                VALUES ($1, $2, $3, $4)
                RETURNING *
            """
            
            result = await db.fetch_one(
                query, 
                card_id, 
                user_id, 
                content, 
                datetime.utcnow()
            )
            
            return dict(result) if result else None
            
        except Exception as e:
            logger.error(f"Error adding comment to card {card_id} by user {user_id}: {e}")
            return None
    
    async def remove_card_comment(self, comment_id: int, user_id: str) -> bool:
        """Remove a comment (only by the comment author)"""
        try:
            query = """
                DELETE FROM card_comments 
                WHERE id = $1 AND user_id = $2
            """
            
            result = await db.execute(query, comment_id, user_id)
            return "DELETE 1" in result
            
        except Exception as e:
            logger.error(f"Error removing comment {comment_id} by user {user_id}: {e}")
            return False
    
    async def get_card_comment_count(self, card_id: int) -> int:
        """Get comment count for a card"""
        try:
            query = """
                SELECT COUNT(*) as count FROM card_comments 
                WHERE card_id = $1
            """
            
            result = await db.fetch_one(query, card_id)
            return int(result['count']) if result else 0
            
        except Exception as e:
            logger.error(f"Error getting comment count for card {card_id}: {e}")
            return 0

# Global service instance
social_service = SocialService()