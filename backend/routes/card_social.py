from sanic import Blueprint
from sanic.response import json as sanic_json
from middleware import require_auth
from database import db
from loguru import logger

card_social_bp = Blueprint("card_social", url_prefix="/cards")

@card_social_bp.post("/<card_id:int>/like")
@require_auth
async def like_card(request, card_id: int):
    """Like a card"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        # Check if card exists and is public
        card = await db.fetch_one(
            """
            SELECT id, is_public FROM cards
            WHERE id = $1
            """,
            card_id
        )
        
        if not card:
            return sanic_json({"error": "Card not found"}, status=404)
        
        if not card["is_public"]:
            return sanic_json({"error": "Card is not public"}, status=403)
        
        # Check if already liked
        existing_like = await db.fetch_one(
            """
            SELECT id FROM card_likes
            WHERE card_id = $1 AND user_id = $2
            """,
            card_id, user_id
        )
        
        if existing_like:
            return sanic_json({"error": "Card already liked"}, status=409)
        
        # Add like
        await db.execute(
            """
            INSERT INTO card_likes (card_id, user_id, created_at)
            VALUES ($1, $2, CURRENT_TIMESTAMP)
            """,
            card_id, user_id
        )
        
        # Get updated like count
        likes_count_result = await db.fetch_one(
            """
            SELECT COUNT(*) as count FROM card_likes
            WHERE card_id = $1
            """,
            card_id
        )
        
        likes_count = likes_count_result["count"] if likes_count_result else 0
        
        return sanic_json({
            "success": True,
            "isLiked": True,
            "likesCount": likes_count
        })
        
    except Exception as e:
        logger.error(f"Error liking card {card_id}: {e}")
        return sanic_json({"error": "Failed to like card"}, status=500)

@card_social_bp.delete("/<card_id:int>/like")
@require_auth
async def unlike_card(request, card_id: int):
    """Unlike a card"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        # Remove like
        result = await db.execute(
            """
            DELETE FROM card_likes
            WHERE card_id = $1 AND user_id = $2
            """,
            card_id, user_id
        )
        
        # Check if any rows were affected
        if "DELETE 0" in result:
            return sanic_json({"error": "Like not found"}, status=404)
        
        # Get updated like count
        likes_count_result = await db.fetch_one(
            """
            SELECT COUNT(*) as count FROM card_likes
            WHERE card_id = $1
            """,
            card_id
        )
        
        likes_count = likes_count_result["count"] if likes_count_result else 0
        
        return sanic_json({
            "success": True,
            "isLiked": False,
            "likesCount": likes_count
        })
        
    except Exception as e:
        logger.error(f"Error unliking card {card_id}: {e}")
        return sanic_json({"error": "Failed to unlike card"}, status=500)

@card_social_bp.get("/<card_id:int>/likes")
async def get_card_likes(request, card_id: int):
    """Get card like information"""
    try:
        # Get current user if authenticated
        current_user = getattr(request.ctx, 'user', None)
        user_id = current_user.get('id') if current_user else None
        
        # Get like count
        likes_count_result = await db.fetch_one(
            """
            SELECT COUNT(*) as count FROM card_likes
            WHERE card_id = $1
            """,
            card_id
        )
        
        likes_count = likes_count_result["count"] if likes_count_result else 0
        
        # Check if current user liked this card
        is_liked = False
        if user_id:
            user_like = await db.fetch_one(
                """
                SELECT id FROM card_likes
                WHERE card_id = $1 AND user_id = $2
                """,
                card_id, user_id
            )
            is_liked = bool(user_like)
        
        return sanic_json({
            "likesCount": likes_count,
            "isLiked": is_liked
        })
        
    except Exception as e:
        logger.error(f"Error fetching card likes {card_id}: {e}")
        return sanic_json({"error": "Failed to fetch card likes"}, status=500)

@card_social_bp.get("/<card_id:int>/comments")
async def get_card_comments(request, card_id: int):
    """Get card comments"""
    try:
        limit = min(100, max(1, int(request.args.get('limit', 20))))
        offset = max(0, int(request.args.get('offset', 0)))
        
        # Get comments with user info
        comments = await db.fetch_all(
            """
            SELECT 
                cc.id, cc.content, cc.created_at, cc.updated_at,
                u.user_id, u.username
            FROM card_comments cc
            INNER JOIN users u ON u.user_id = cc.user_id
            WHERE cc.card_id = $1
            ORDER BY cc.created_at DESC
            LIMIT $2 OFFSET $3
            """,
            card_id, limit, offset
        )
        
        # Convert to list of dicts
        comments_list = []
        for comment in comments:
            comments_list.append({
                "id": comment["id"],
                "content": comment["content"],
                "createdAt": comment["created_at"].isoformat(),
                "updatedAt": comment["updated_at"].isoformat() if comment["updated_at"] else None,
                "user": {
                    "id": comment["user_id"],
                    "username": comment["username"]
                }
            })
        
        return sanic_json({
            "success": True,
            "data": comments_list
        })
        
    except Exception as e:
        logger.error(f"Error fetching card comments {card_id}: {e}")
        return sanic_json({"success": False, "error": "Failed to fetch comments"}, status=500)

@card_social_bp.post("/<card_id:int>/comments")
@require_auth
async def add_card_comment(request, card_id: int):
    """Add a comment to a card"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        body = request.json
        content = (body.get('content', '') if body else '').strip()
        
        if not content:
            return sanic_json({"success": False, "error": "Content required"}, status=400)
        
        # Check if card exists and is public
        card = await db.fetch_one(
            """
            SELECT id, is_public FROM cards
            WHERE id = $1
            """,
            card_id
        )
        
        if not card:
            return sanic_json({"success": False, "error": "Card not found"}, status=404)
        
        if not card["is_public"]:
            return sanic_json({"success": False, "error": "Card is not public"}, status=403)
        
        # Add comment
        comment = await db.fetch_one(
            """
            INSERT INTO card_comments (card_id, user_id, content, created_at, updated_at)
            VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            RETURNING id, content, created_at, updated_at
            """,
            card_id, user_id, content
        )
        
        # Get user info
        user_info = await db.fetch_one(
            """
            SELECT user_id, username FROM users
            WHERE user_id = $1
            """,
            user_id
        )
        
        return sanic_json({
            "success": True,
            "data": {
                "id": comment["id"],
                "content": comment["content"],
                "createdAt": comment["created_at"].isoformat(),
                "updatedAt": comment["updated_at"].isoformat() if comment["updated_at"] else None,
                "user": {
                    "id": user_info["user_id"],
                    "username": user_info["username"]
                }
            }
        })
        
    except Exception as e:
        logger.error(f"Error adding comment to card {card_id}: {e}")
        return sanic_json({"success": False, "error": "Failed to add comment"}, status=500)

@card_social_bp.delete("/<card_id:int>/comments")
@require_auth
async def delete_card_comment(request, card_id: int):
    """Delete a card comment"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        comment_id = request.args.get('commentId')
        if not comment_id or not comment_id.isdigit():
            return sanic_json({"success": False, "error": "Invalid comment id"}, status=400)
        
        comment_id = int(comment_id)
        
        # Delete comment (only if owned by user)
        result = await db.execute(
            """
            DELETE FROM card_comments
            WHERE id = $1 AND user_id = $2 AND card_id = $3
            """,
            comment_id, user_id, card_id
        )
        
        success = "DELETE 0" not in result
        return sanic_json({"success": success})
        
    except Exception as e:
        logger.error(f"Error deleting comment {comment_id}: {e}")
        return sanic_json({"success": False, "error": "Failed to delete comment"}, status=500)