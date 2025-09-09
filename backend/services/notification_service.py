import asyncpg
from typing import List, Dict, Any, Optional
from loguru import logger
from datetime import datetime, timedelta

from database import db

class NotificationService:
    """Service for handling notification operations"""
    
    async def create_notification(
        self,
        user_id: str,
        notification_type: str,
        title: str,
        message: str,
        from_user_id: REDACTED_SECRET = None,
        card_id: Optional[int] = None,
        listing_id: Optional[int] = None
    ) -> Optional[Dict[str, Any]]:
        """Create a new notification"""
        try:
            query = """
                INSERT INTO notifications (
                    user_id, type, title, message, is_read, created_at,
                    from_user_id, card_id, listing_id
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                RETURNING *
            """
            
            result = await db.fetch_one(
                query,
                user_id,
                notification_type,
                title,
                message,
                False,
                datetime.utcnow(),
                from_user_id,
                card_id,
                listing_id
            )
            
            return dict(result) if result else None
            
        except Exception as e:
            logger.error(f"Error creating notification: {e}")
            return None
    
    async def get_notifications(
        self,
        user_id: str,
        limit: int = 20,
        offset: int = 0,
        unread_only: bool = False
    ) -> List[Dict[str, Any]]:
        """Get notifications for a user with pagination"""
        try:
            conditions = ["n.user_id = $1"]
            params = [user_id]
            param_count = 1
            
            if unread_only:
                param_count += 1
                conditions.append(f"n.is_read = ${param_count}")
                params.append(False)
            
            # Add pagination parameters
            param_count += 1
            limit_param = f"${param_count}"
            params.append(max(1, min(100, limit)))
            
            param_count += 1
            offset_param = f"${param_count}"
            params.append(max(0, offset))
            
            query = f"""
                SELECT 
                    n.id, n.user_id, n.type, n.title, n.message, 
                    n.is_read, n.created_at, n.from_user_id, n.card_id, n.listing_id,
                    u.username as from_username,
                    c.name as card_name
                FROM notifications n
                LEFT JOIN users u ON u.user_id = n.from_user_id
                LEFT JOIN cards c ON c.id = n.card_id
                WHERE {" AND ".join(conditions)}
                ORDER BY n.created_at DESC
                LIMIT {limit_param} OFFSET {offset_param}
            """
            
            results = await db.fetch_all(query, *params)
            return [dict(row) for row in results]
            
        except Exception as e:
            logger.error(f"Error fetching notifications for user {user_id}: {e}")
            return []
    
    async def get_unread_count(self, user_id: str) -> int:
        """Get unread notification count for a user"""
        try:
            query = """
                SELECT COUNT(*) as count 
                FROM notifications 
                WHERE user_id = $1 AND is_read = false
            """
            
            result = await db.fetch_one(query, user_id)
            return int(result['count']) if result else 0
            
        except Exception as e:
            logger.error(f"Error getting unread count for user {user_id}: {e}")
            return 0
    
    async def mark_as_read(
        self, 
        user_id: str, 
        notification_ids: Optional[List[int]] = None
    ) -> bool:
        """Mark notifications as read"""
        try:
            if notification_ids:
                # Mark specific notifications as read
                query = """
                    UPDATE notifications 
                    SET is_read = true 
                    WHERE user_id = $1 AND id = ANY($2)
                """
                await db.execute(query, user_id, notification_ids)
            else:
                # Mark all notifications as read for user
                query = """
                    UPDATE notifications 
                    SET is_read = true 
                    WHERE user_id = $1
                """
                await db.execute(query, user_id)
            
            return True
            
        except Exception as e:
            logger.error(f"Error marking notifications as read for user {user_id}: {e}")
            return False
    
    async def create_follower_notification(
        self,
        following_user_id: str,
        follower_user_id: str,
        follower_username: REDACTED_SECRET = None
    ) -> Optional[Dict[str, Any]]:
        """Create a follower notification"""
        display_name = follower_username or "Someone"
        return await self.create_notification(
            user_id=following_user_id,
            notification_type="follower",
            title="New Follower",
            message=f"{display_name} started following you!",
            from_user_id=follower_user_id
        )
    
    async def create_like_notification(
        self,
        card_owner_id: str,
        liker_user_id: str,
        card_id: int,
        card_name: REDACTED_SECRET = None,
        liker_username: REDACTED_SECRET = None
    ) -> Optional[Dict[str, Any]]:
        """Create a like notification"""
        # Don't notify users about their own likes
        if card_owner_id == liker_user_id:
            return None
        
        display_name = liker_username or "Someone"
        display_card_name = card_name or "your card"
        
        return await self.create_notification(
            user_id=card_owner_id,
            notification_type="like",
            title="Card Liked",
            message=f"{display_name} liked {display_card_name}!",
            from_user_id=liker_user_id,
            card_id=card_id
        )
    
    async def create_sale_notification(
        self,
        seller_user_id: str,
        buyer_user_id: str,
        listing_id: int,
        card_name: REDACTED_SECRET = None,
        buyer_username: REDACTED_SECRET = None,
        amount: Optional[int] = None
    ) -> Optional[Dict[str, Any]]:
        """Create a sale notification"""
        display_name = buyer_username or "Someone"
        display_card_name = card_name or "your card"
        amount_text = f" for {amount} credits" if amount else ""
        
        return await self.create_notification(
            user_id=seller_user_id,
            notification_type="sale",
            title="Card Sold",
            message=f"{display_name} bought {display_card_name}{amount_text}!",
            from_user_id=buyer_user_id,
            listing_id=listing_id
        )
    
    async def delete_old_notifications(self, days_old: int = 30) -> int:
        """Delete old notifications (cleanup)"""
        try:
            cutoff_date = datetime.utcnow() - timedelta(days=days_old)
            
            query = """
                DELETE FROM notifications 
                WHERE created_at < $1
            """
            
            result = await db.execute(query, cutoff_date)
            # Parse result string like "DELETE 5" to get count
            if result and "DELETE " in result:
                return int(result.split(" ")[1])
            return 0
            
        except Exception as e:
            logger.error(f"Error deleting old notifications: {e}")
            return 0

# Global service instance
notification_service = NotificationService()