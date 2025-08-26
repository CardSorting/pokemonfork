from sanic import Blueprint
from sanic.response import json as sanic_json
from middleware import require_auth
from database import db
from loguru import logger

cards_extended_bp = Blueprint("cards_extended", url_prefix="/cards")

@cards_extended_bp.get("/<card_id:int>")
async def get_specific_card(request, card_id: int):
    """Get a specific card"""
    try:
        current_user = getattr(request.ctx, 'user', None)
        user_id = current_user.get('id') if current_user else None
        
        # Get card with privacy check
        if user_id:
            # For authenticated users, allow access to their private cards
            card = await db.fetch_one(
                """
                SELECT * FROM cards 
                WHERE id = $1 AND (is_public = true OR user_id = $2)
                """,
                card_id, user_id
            )
        else:
            # For unauthenticated users, only public cards
            card = await db.fetch_one(
                """
                SELECT * FROM cards 
                WHERE id = $1 AND is_public = true
                """,
                card_id
            )
        
        if not card:
            return sanic_json({"error": "Card not found"}, status=404)
        
        return sanic_json({"data": dict(card)})
        
    except Exception as e:
        logger.error(f"Error fetching card {card_id}: {e}")
        return sanic_json({"error": "Failed to fetch card"}, status=500)

@cards_extended_bp.put("/<card_id:int>")
@require_auth
async def update_card(request, card_id: int):
    """Update a card"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        # Verify ownership
        existing = await db.fetch_one(
            "SELECT id, user_id FROM cards WHERE id = $1",
            card_id
        )
        
        if not existing:
            return sanic_json({"error": "Card not found"}, status=404)
        
        if existing["user_id"] != user_id:
            return sanic_json({"error": "Not authorized"}, status=403)
        
        card_data = request.json
        
        # Build update query dynamically
        update_fields = []
        params = []
        param_count = 1
        
        updatable_fields = [
            'name', 'description', 'type', 'subtype', 'supertype', 'rarity', 
            'hitpoints', 'illustrator', 'dex_entry', 'dex_stats', 'moves', 
            'ability', 'weakness', 'resistance', 'retreat_cost', 'image_data',
            'card_editor_state', 'is_public'
        ]
        
        for field in updatable_fields:
            if field in card_data:
                update_fields.append(f"{field} = ${param_count}")
                params.append(card_data[field])
                param_count += 1
        
        if not update_fields:
            return sanic_json({"error": "No fields to update"}, status=400)
        
        update_fields.append(f"updated_at = CURRENT_TIMESTAMP")
        params.append(card_id)
        
        query = f"""
        UPDATE cards 
        SET {', '.join(update_fields)}
        WHERE id = ${param_count}
        RETURNING id, name, type, supertype, is_public, updated_at
        """
        
        card = await db.fetch_one(query, *params)
        
        logger.info(f"Updated card {card_id} for user {user_id}")
        
        return sanic_json({"success": True, "data": dict(card)})
        
    except Exception as e:
        logger.error(f"Error updating card {card_id}: {e}")
        return sanic_json({"error": "Failed to update card"}, status=500)

@cards_extended_bp.delete("/<card_id:int>")
@require_auth
async def delete_card(request, card_id: int):
    """Delete a card"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        # Check if card exists and is owned by user
        card = await db.fetch_one(
            """
            SELECT id, user_id FROM cards 
            WHERE id = $1 AND user_id = $2
            """,
            card_id, user_id
        )
        
        if not card:
            return sanic_json({"error": "Card not found or not owned"}, status=404)
        
        # Check if card is listed on marketplace
        active_listing = await db.fetch_one(
            """
            SELECT id FROM marketplace_listings
            WHERE card_id = $1 AND status = 'active'
            """,
            card_id
        )
        
        if active_listing:
            return sanic_json({"error": "Cannot delete card with active marketplace listing"}, status=409)
        
        # Delete card (cascade will handle related records)
        result = await db.execute(
            """
            DELETE FROM cards WHERE id = $1 AND user_id = $2
            """,
            card_id, user_id
        )
        
        if "DELETE 0" in result:
            return sanic_json({"error": "Card not found"}, status=404)
        
        logger.info(f"Deleted card {card_id} for user {user_id}")
        
        return sanic_json({"success": True})
        
    except Exception as e:
        logger.error(f"Error deleting card {card_id}: {e}")
        return sanic_json({"error": "Failed to delete card"}, status=500)

@cards_extended_bp.get("/feed/animated")
async def get_animated_cards_feed(request):
    """Get feed of animated cards"""
    try:
        limit = min(50, max(1, int(request.args.get('limit', 20))))
        offset = max(0, int(request.args.get('offset', 0)))
        
        # Get animated cards that are public
        cards = await db.fetch_all(
            """
            SELECT 
                id, name, type, supertype, rarity, user_id, 
                animation_url, animation_key, animated_at, created_at,
                COALESCE((image_data -> 'generated' ->> 0), NULL) as primary_image,
                COALESCE((image_data -> 'thumbs' ->> 0), NULL) as primary_thumb
            FROM cards
            WHERE animation_url IS NOT NULL 
              AND is_public = true
            ORDER BY animated_at DESC NULLS LAST, created_at DESC
            LIMIT $1 OFFSET $2
            """,
            limit, offset
        )
        
        # Convert to list of dicts
        cards_list = []
        for card in cards:
            cards_list.append({
                "id": card["id"],
                "name": card["name"],
                "type": card["type"],
                "supertype": card["supertype"],
                "rarity": card["rarity"],
                "userId": card["user_id"],
                "animationUrl": card["animation_url"],
                "animationKey": card["animation_key"],
                "animatedAt": card["animated_at"].isoformat() if card["animated_at"] else None,
                "createdAt": card["created_at"].isoformat(),
                "primaryImage": card["primary_image"],
                "primaryThumb": card["primary_thumb"]
            })
        
        return sanic_json({
            "success": True,
            "data": cards_list,
            "count": len(cards_list)
        })
        
    except Exception as e:
        logger.error(f"Error fetching animated cards feed: {e}")
        return sanic_json({
            "success": False,
            "data": [],
            "count": 0,
            "error": "Failed to fetch animated cards"
        }, status=500)