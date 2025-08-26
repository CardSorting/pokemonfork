from sanic import Blueprint
from sanic.response import json as sanic_json
from middleware import require_auth
from database import db
from loguru import logger

notifications_bp = Blueprint("notifications", url_prefix="/notifications")

@notifications_bp.get("/")
@require_auth
async def get_notifications(request):
    """Get user notifications"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        limit = min(100, max(1, int(request.args.get('limit', 20))))
        offset = max(0, int(request.args.get('offset', 0)))
        unread_only = request.args.get('unreadOnly') == 'true'
        
        # Build query based on filters
        where_clause = "WHERE user_id = $1"
        params = [user_id]
        param_count = 1
        
        if unread_only:
            where_clause += f" AND is_read = false"
        
        # Get notifications
        query = f"""
        SELECT id, type, title, message, data, is_read, created_at
        FROM notifications
        {where_clause}
        ORDER BY created_at DESC
        LIMIT ${param_count + 1} OFFSET ${param_count + 2}
        """
        
        params.extend([limit, offset])
        notifications = await db.fetch_all(query, *params)
        
        # Get unread count
        unread_count_result = await db.fetch_one(
            """
            SELECT COUNT(*) as count FROM notifications
            WHERE user_id = $1 AND is_read = false
            """,
            user_id
        )
        
        unread_count = unread_count_result["count"] if unread_count_result else 0
        
        # Convert to list of dicts
        notification_list = []
        for notif in notifications:
            notification_list.append({
                "id": notif["id"],
                "type": notif["type"],
                "title": notif["title"],
                "message": notif["message"],
                "data": notif["data"],
                "isRead": notif["is_read"],
                "createdAt": notif["created_at"].isoformat()
            })
        
        return sanic_json({
            "success": True,
            "data": {
                "notifications": notification_list,
                "unreadCount": unread_count,
                "pagination": {
                    "limit": limit,
                    "offset": offset,
                    "hasMore": len(notification_list) == limit
                }
            }
        })
        
    except Exception as e:
        logger.error(f"Error fetching notifications for {user_id}: {e}")
        return sanic_json({"error": "Internal server error"}, status=500)

@notifications_bp.post("/")
@require_auth
async def update_notifications(request):
    """Update notifications (mark as read, etc.)"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        body = request.json
        action = body.get('action')
        notification_ids = body.get('notificationIds', [])
        
        if action == 'markAsRead':
            if notification_ids:
                # Mark specific notifications as read
                if isinstance(notification_ids, list) and notification_ids:
                    # Create placeholders for IN clause
                    placeholders = ', '.join(f'${i + 2}' for i in range(len(notification_ids)))
                    
                    await db.execute(
                        f"""
                        UPDATE notifications
                        SET is_read = true, updated_at = CURRENT_TIMESTAMP
                        WHERE user_id = $1 AND id IN ({placeholders})
                        """,
                        user_id, *notification_ids
                    )
            else:
                # Mark all notifications as read
                await db.execute(
                    """
                    UPDATE notifications
                    SET is_read = true, updated_at = CURRENT_TIMESTAMP
                    WHERE user_id = $1 AND is_read = false
                    """,
                    user_id
                )
            
            # Get updated unread count
            unread_count_result = await db.fetch_one(
                """
                SELECT COUNT(*) as count FROM notifications
                WHERE user_id = $1 AND is_read = false
                """,
                user_id
            )
            
            unread_count = unread_count_result["count"] if unread_count_result else 0
            
            return sanic_json({
                "success": True,
                "data": {"unreadCount": unread_count}
            })
        
        return sanic_json({"error": "Invalid action"}, status=400)
        
    except Exception as e:
        logger.error(f"Error updating notifications for {user_id}: {e}")
        return sanic_json({"error": "Internal server error"}, status=500)

@notifications_bp.get("/count")
@require_auth
async def get_notification_count(request):
    """Get unread notification count"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        unread_count_result = await db.fetch_one(
            """
            SELECT COUNT(*) as count FROM notifications
            WHERE user_id = $1 AND is_read = false
            """,
            user_id
        )
        
        unread_count = unread_count_result["count"] if unread_count_result else 0
        
        return sanic_json({
            "success": True,
            "count": unread_count
        })
        
    except Exception as e:
        logger.error(f"Error fetching notification count for {user_id}: {e}")
        return sanic_json({"error": "Internal server error"}, status=500)