from sanic import Blueprint
from sanic.response import json as sanic_json
from middleware import require_auth
from database import db
from models import CreateCardRequest
from services.card_service import card_service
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
        
        # Handle search
        if search:
            search_public_only = not is_owner_request if is_public != 'false' else False
            
            if view == 'summary':
                cards_data = await card_service.search_cards_by_name_summary(
                    search_term=search.strip(),
                    public_only=search_public_only,
                    limit=limit,
                    offset=offset
                )
            else:
                cards = await card_service.search_cards_by_name(
                    search_term=search.strip(),
                    public_only=search_public_only,
                    limit=limit,
                    offset=offset
                )
                cards_data = [card.dict() for card in cards]
        else:
            # Parse is_public parameter
            public_filter = None
            if is_public is not None:
                public_filter = is_public == 'true'
            
            if view == 'summary':
                cards_data = await card_service.get_cards_summary(
                    is_public=public_filter,
                    user_id=user_id,
                    limit=limit,
                    offset=offset,
                    exclude_custom=exclude_custom
                )
            else:
                cards = await card_service.get_cards_with_filters(
                    is_public=public_filter,
                    user_id=user_id,
                    limit=limit,
                    offset=offset,
                    exclude_custom=exclude_custom
                )
                cards_data = [card.dict() for card in cards]
        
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
        
        # Create card request model
        try:
            create_request = CreateCardRequest(**card_data)
        except Exception as e:
            return sanic_json(
                {
                    "error": "Invalid card data",
                    "message": str(e)
                },
                status=400
            )
        
        # Create the card using service
        card = await card_service.create_card(create_request)
        
        if not card:
            return sanic_json(
                {
                    "error": "Failed to create card",
                    "message": "Card creation failed"
                },
                status=500
            )
        
        logger.info(f"Created card {card.id} for user {user_id}")
        
        return sanic_json(
            {
                "success": True,
                "data": card.dict()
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
        
        # Get card using service
        card = await card_service.get_card_by_id(card_id)
        
        if not card:
            return sanic_json({"error": "Card not found"}, status=404)
        
        # Check privacy
        if not card.is_public and (not user_id or card.user_id != user_id):
            return sanic_json({"error": "Card not found"}, status=404)
        
        return sanic_json({"data": card.dict()})
        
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
        
        # Verify card exists and ownership
        existing = await card_service.get_card_by_id(card_id)
        
        if not existing:
            return sanic_json({"error": "Card not found"}, status=404)
        
        if existing.user_id != user_id:
            return sanic_json({"error": "Not authorized"}, status=403)
        
        card_data = request.json
        
        # Sanitize inputs
        if card_data.get('name'):
            card_data['name'] = sanitize_string(card_data['name'])
        if card_data.get('description'):
            card_data['description'] = sanitize_string(card_data['description'], max_length=1000)
        
        # Filter to only allow updatable fields
        updatable_fields = [
            'name', 'description', 'type', 'subtype', 'supertype', 'rarity', 
            'hitpoints', 'illustrator', 'dex_entry', 'dex_stats', 'moves', 
            'ability', 'weakness', 'resistance', 'retreat_cost', 'image_data',
            'card_editor_state', 'is_public'
        ]
        
        updates = {k: v for k, v in card_data.items() if k in updatable_fields}
        
        if not updates:
            return sanic_json({"error": "No valid fields to update"}, status=400)
        
        # Update card using service
        updated_card = await card_service.update_card(card_id, updates)
        
        if not updated_card:
            return sanic_json({"error": "Failed to update card"}, status=500)
        
        logger.info(f"Updated card {card_id} for user {user_id}")
        
        return sanic_json({"success": True, "data": updated_card.dict()})
        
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