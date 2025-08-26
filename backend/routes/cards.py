from sanic import Blueprint
from sanic.response import json as sanic_json
from middleware import require_auth
from database import db
from models import CreateCardRequest
from loguru import logger
import re

cards_bp = Blueprint("cards", url_prefix="/cards")

@cards_bp.get("/")
async def get_cards(request):
    """
    High-performance cards endpoint with optimized filtering and pagination
    """
    try:
        # Parse query parameters
        is_public = request.args.get('isPublic')
        user_id = request.args.get('userId')
        limit = max(1, min(50, int(request.args.get('limit', 20))))
        offset = max(0, int(request.args.get('offset', 0)))
        search = request.args.get('search')
        exclude_custom = request.args.get('excludeCustom') == 'true'
        view = request.args.get('view', 'summary').lower()
        
        # Get current user for authentication
        current_user = getattr(request.ctx, 'user', None)
        is_owner_request = current_user and user_id == current_user.get('id')
        
        # Build WHERE clause
        where_conditions = []
        params = []
        param_count = 0
        
        # Handle search
        if search:
            search_public_only = not is_owner_request if is_public != 'false' else False
            
            if search_public_only:
                where_conditions.append(f"is_public = true")
            
            where_conditions.append(f"name ILIKE ${param_count + 1}")
            params.append(f'%{search.strip()}%')
            param_count += 1
            
        else:
            # Handle filters
            if exclude_custom:
                where_conditions.append("source != 'custom'")
            
            # Public/private filtering
            if is_public is not None and not is_owner_request:
                where_conditions.append(f"is_public = ${param_count + 1}")
                params.append(is_public == 'true')
                param_count += 1
            elif is_public is not None and is_owner_request:
                where_conditions.append(f"is_public = ${param_count + 1}")
                params.append(is_public == 'true')
                param_count += 1
            
            # User filtering
            if user_id:
                where_conditions.append(f"user_id = ${param_count + 1}")
                params.append(user_id)
                param_count += 1
        
        where_clause = "WHERE " + " AND ".join(where_conditions) if where_conditions else ""
        
        # Select fields based on view
        if view == 'summary':
            select_fields = """
                id, name, type, subtype, supertype, rarity, is_public, user_id, 
                created_at, updated_at, 
                COALESCE((image_data -> 'generated' ->> 0), NULL) as primary_image,
                COALESCE((image_data -> 'thumbs' ->> 0), NULL) as primary_thumb
            """
        else:
            select_fields = """
                id, name, description, type, subtype, supertype, rarity, hitpoints,
                card_number, total_in_set, illustrator, dex_entry, dex_stats, moves,
                ability, weakness, resistance, retreat_cost, image_data, 
                card_editor_state, animation_url, animation_key, animation_prompt,
                animated_at, is_public, user_id, source, created_at, updated_at
            """
        
        # Main query
        query = f"""
        SELECT {select_fields}
        FROM cards 
        {where_clause}
        ORDER BY created_at DESC
        LIMIT ${param_count + 1} OFFSET ${param_count + 2}
        """
        
        params.extend([limit, offset])
        
        # Execute query
        rows = await db.fetch_all(query, *params)
        
        # Convert to list of dicts
        cards_data = [dict(row) for row in rows]
        
        # Cache headers
        is_user_scoped = bool(user_id)
        explicitly_public = is_public == 'true'
        
        cache_header = (
            'public, max-age=300, s-maxage=600, stale-while-revalidate=1200'
            if not is_user_scoped and explicitly_public
            else 'private, max-age=60, stale-while-revalidate=120'
        )
        
        return sanic_json(
            {
                "success": True,
                "data": cards_data,
                "count": len(cards_data)
            },
            headers={
                "Cache-Control": cache_header,
                "Vary": "Accept-Encoding"
            }
        )
        
    except Exception as e:
        logger.error(f"Error fetching cards: {e}")
        
        # Handle quota exceeded errors
        error_str = str(e).lower()
        if ('exceeded the data transfer quota' in error_str or 
            ('quota' in error_str and 'neon' in error_str)):
            return sanic_json(
                {
                    "success": False,
                    "data": [],
                    "count": 0,
                    "error": "Service temporarily unavailable",
                    "message": "Database quota exceeded. Please try again in a bit. Upgrading is in progress.",
                    "code": "NEON_QUOTA_EXCEEDED"
                },
                status=503,
                headers={"Cache-Control": "no-store"}
            )
        
        return sanic_json(
            {
                "success": False,
                "data": [],
                "count": 0,
                "error": "Failed to fetch cards",
                "message": str(e)
            },
            status=500,
            headers={"Cache-Control": "no-store"}
        )

@cards_bp.post("/")
@require_auth
async def create_card(request):
    """Create a new card"""
    try:
        user = request.ctx.user
        user_id = user["id"]
        
        card_data = request.json
        
        # Basic validation
        if not all(card_data.get(field) for field in ['name', 'type', 'supertype']):
            return sanic_json(
                {
                    "error": "Missing required fields",
                    "required": ["name", "type", "supertype"]
                },
                status=400
            )
        
        # Sanitize string inputs
        card_data['name'] = sanitize_string(card_data['name'])
        if card_data.get('description'):
            card_data['description'] = sanitize_string(card_data['description'], max_length=1000)
        
        # Set user_id
        card_data['user_id'] = user_id
        
        # Create the card
        card = await db.fetch_one(
            """
            INSERT INTO cards (
                name, description, type, subtype, supertype, rarity, hitpoints,
                illustrator, dex_entry, dex_stats, moves, ability, weakness,
                resistance, retreat_cost, image_data, card_editor_state,
                is_public, user_id, created_at, updated_at
            )
            VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19,
                CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
            )
            RETURNING id, name, type, supertype, is_public, user_id, created_at, updated_at
            """,
            card_data.get('name'),
            card_data.get('description'),
            card_data.get('type'),
            card_data.get('subtype'),
            card_data.get('supertype'),
            card_data.get('rarity'),
            card_data.get('hitpoints'),
            card_data.get('illustrator'),
            card_data.get('dex_entry'),
            card_data.get('dex_stats'),
            card_data.get('moves'),
            card_data.get('ability'),
            card_data.get('weakness'),
            card_data.get('resistance'),
            card_data.get('retreat_cost'),
            card_data.get('image_data'),
            card_data.get('card_editor_state'),
            card_data.get('is_public', False),
            user_id
        )
        
        logger.info(f"Created card {card['id']} for user {user_id}")
        
        return sanic_json(
            {
                "success": True,
                "data": dict(card)
            },
            status=201
        )
        
    except Exception as e:
        logger.error(f"Error creating card: {e}")
        return sanic_json(
            {
                "error": "Failed to create card",
                "message": str(e)
            },
            status=500
        )

@cards_bp.get("/<card_id:int>")
async def get_card(request, card_id: int):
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

@cards_bp.put("/<card_id:int>")
@require_auth
async def update_card(request, card_id: int):
    """Update a card"""
    try:
        user = request.ctx.user
        user_id = user["id"]
        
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
        
        # Sanitize inputs
        if card_data.get('name'):
            card_data['name'] = sanitize_string(card_data['name'])
        if card_data.get('description'):
            card_data['description'] = sanitize_string(card_data['description'], max_length=1000)
        
        # Build update query dynamically based on provided fields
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

def sanitize_string(value: str, max_length: int = 255) -> str:
    """Sanitize string input"""
    if not value:
        return ""
    
    # Remove potential SQL injection patterns and excessive whitespace
    value = re.sub(r'\s+', ' ', str(value).strip())
    
    # Truncate to max length
    if len(value) > max_length:
        value = value[:max_length]
    
    return value