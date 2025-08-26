from sanic import Blueprint
from sanic.response import json as sanic_json
from middleware import require_auth
from database import db
from models import CreateListingRequest, MarketplaceListing
from loguru import logger
import json

marketplace_bp = Blueprint("marketplace", url_prefix="/marketplace")

@marketplace_bp.get("/")
async def get_marketplace_listings(request):
    """
    High-performance marketplace listings endpoint with optimized queries
    """
    try:
        # Parse query parameters
        limit = max(1, min(50, int(request.args.get('limit', 20))))
        offset = max(0, int(request.args.get('offset', 0)))
        seller = request.args.get('seller')
        status = (request.args.get('status') or '').lower()
        search = (request.args.get('search') or '').strip()
        sort = (request.args.get('sort') or 'new').lower()
        card_id = request.args.get('cardId')
        min_price = request.args.get('minPrice')
        max_price = request.args.get('maxPrice')
        type_filter = request.args.get('type')
        
        # Build WHERE clause dynamically
        where_conditions = []
        params = []
        param_count = 0
        
        # Status filter
        if status in ['sold', 'canceled']:
            where_conditions.append(f"ml.status = ${param_count + 1}")
            params.append(status)
        else:
            where_conditions.append(f"ml.status = ${param_count + 1}")
            params.append('active')
        param_count += 1
        
        # Seller filter
        if seller:
            where_conditions.append(f"ml.seller_user_id = ${param_count + 1}")
            params.append(seller)
            param_count += 1
        
        # Card ID filter
        if card_id and card_id.isdigit():
            where_conditions.append(f"ml.card_id = ${param_count + 1}")
            params.append(int(card_id))
            param_count += 1
        
        # Price filters
        if min_price and min_price.replace('.', '').isdigit():
            where_conditions.append(f"ml.price_usd >= ${param_count + 1}")
            params.append(float(min_price))
            param_count += 1
            
        if max_price and max_price.replace('.', '').isdigit():
            where_conditions.append(f"ml.price_usd <= ${param_count + 1}")
            params.append(float(max_price))
            param_count += 1
        
        # Type filter
        if type_filter:
            where_conditions.append(f"c.type = ${param_count + 1}")
            params.append(type_filter)
            param_count += 1
        
        # Search filter
        if search:
            where_conditions.append(f"c.name ILIKE ${param_count + 1}")
            params.append(f'%{search}%')
            param_count += 1
        
        where_clause = "WHERE " + " AND ".join(where_conditions) if where_conditions else ""
        
        # Order by clause
        if sort == 'price_asc':
            order_clause = "ORDER BY ml.price_usd ASC"
        elif sort == 'price_desc':
            order_clause = "ORDER BY ml.price_usd DESC"
        else:
            order_clause = "ORDER BY ml.created_at DESC"
        
        # Main query with optimized joins
        query = f"""
        SELECT 
            ml.id,
            ml.card_id,
            ml.price_credits,
            ml.price_usd,
            ml.status,
            ml.sold_at,
            ml.created_at,
            ml.seller_user_id,
            u.username as seller_username,
            c.name as card_name,
            c.type as card_type,
            c.subtype as card_subtype,
            c.supertype as card_supertype,
            c.rarity as card_rarity,
            c.name,
            c.type,
            c.subtype,
            c.supertype,
            c.rarity,
            c.hitpoints,
            c.is_public,
            c.image_data,
            c.card_editor_state,
            c.illustrator,
            c.description,
            c.dex_stats,
            c.dex_entry,
            c.ability,
            c.moves,
            COALESCE((c.image_data -> 'generated' ->> 0), NULL) as primary_image,
            COALESCE((c.image_data -> 'thumbs' ->> 0), NULL) as primary_thumb
        FROM marketplace_listings ml
        INNER JOIN cards c ON c.id = ml.card_id
        INNER JOIN users u ON u.user_id = ml.seller_user_id
        {where_clause}
        {order_clause}
        LIMIT ${param_count + 1} OFFSET ${param_count + 2}
        """
        
        params.extend([limit, offset])
        
        # Execute main query
        rows = await db.fetch_all(query, *params)
        
        # Count query for pagination
        count_query = f"""
        SELECT COUNT(*) as count
        FROM marketplace_listings ml
        INNER JOIN cards c ON c.id = ml.card_id  
        INNER JOIN users u ON u.user_id = ml.seller_user_id
        {where_clause}
        """
        
        count_result = await db.fetch_one(count_query, *params[:-2])  # Exclude limit/offset
        total = count_result["count"] if count_result else 0
        
        # Convert rows to dict format
        data = []
        for row in rows:
            data.append(dict(row))
        
        # Cache headers based on request type
        cache_header = "public, max-age=30, s-maxage=60, stale-while-revalidate=120"
        
        return sanic_json(
            {
                "data": data,
                "total": total,
                "limit": limit,
                "page": (offset // limit) + 1
            },
            headers={"Cache-Control": cache_header}
        )
        
    except Exception as e:
        logger.error(f"[marketplace] GET error: {e}")
        return sanic_json({"error": "Failed to load marketplace"}, status=500)

@marketplace_bp.post("/")
@require_auth
async def create_marketplace_listing(request):
    """Create a new marketplace listing"""
    try:
        user = request.ctx.user
        user_id = user["id"]
        
        # Parse request body
        try:
            body = request.json
            card_id = int(body.get('cardId', 0))
            price_usd = float(body.get('priceUsd', 0))
        except (ValueError, TypeError):
            return sanic_json({"error": "Invalid payload"}, status=400)
        
        if card_id <= 0 or price_usd <= 0:
            return sanic_json({"error": "Invalid payload"}, status=400)
        
        price_credits = round(price_usd * 100)  # Convert USD to credits
        
        # Verify card ownership
        card = await db.fetch_one(
            """
            SELECT id, name, user_id 
            FROM cards 
            WHERE id = $1 AND user_id = $2
            """,
            card_id, user_id
        )
        
        if not card:
            return sanic_json({"error": "Card not found or not owned"}, status=404)
        
        # Check for existing active listing
        existing = await db.fetch_one(
            """
            SELECT id 
            FROM marketplace_listings 
            WHERE card_id = $1 AND status = 'active'
            """,
            card_id
        )
        
        if existing:
            return sanic_json({"error": "This card is already listed on the marketplace"}, status=409)
        
        # Create listing
        listing = await db.fetch_one(
            """
            INSERT INTO marketplace_listings (card_id, seller_user_id, price_credits, price_usd, created_at, updated_at)
            VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            RETURNING id, card_id, seller_user_id, price_credits, price_usd, status, created_at, updated_at
            """,
            card_id, user_id, price_credits, f"{price_usd:.2f}"
        )
        
        logger.info(f"Created marketplace listing {listing['id']} for card {card_id} by user {user_id}")
        
        return sanic_json({"data": dict(listing)}, status=201)
        
    except Exception as e:
        logger.error(f"[marketplace] POST error: {e}")
        return sanic_json({"error": "Failed to create listing"}, status=500)

@marketplace_bp.get("/<listing_id:int>")
async def get_marketplace_listing(request, listing_id: int):
    """Get a specific marketplace listing"""
    try:
        listing = await db.fetch_one(
            """
            SELECT 
                ml.*,
                c.name as card_name,
                c.type as card_type,
                c.image_data,
                u.username as seller_username
            FROM marketplace_listings ml
            INNER JOIN cards c ON c.id = ml.card_id
            INNER JOIN users u ON u.user_id = ml.seller_user_id
            WHERE ml.id = $1
            """,
            listing_id
        )
        
        if not listing:
            return sanic_json({"error": "Listing not found"}, status=404)
        
        return sanic_json({"data": dict(listing)})
        
    except Exception as e:
        logger.error(f"Error fetching marketplace listing {listing_id}: {e}")
        return sanic_json({"error": "Failed to fetch listing"}, status=500)

@marketplace_bp.delete("/<listing_id:int>")
@require_auth
async def cancel_marketplace_listing(request, listing_id: int):
    """Cancel a marketplace listing"""
    try:
        user = request.ctx.user
        user_id = user["id"]
        
        # Update listing status to canceled
        result = await db.execute(
            """
            UPDATE marketplace_listings 
            SET status = 'canceled', updated_at = CURRENT_TIMESTAMP
            WHERE id = $1 AND seller_user_id = $2 AND status = 'active'
            """,
            listing_id, user_id
        )
        
        # Check if any rows were affected
        if "UPDATE 0" in result:
            return sanic_json({"error": "Listing not found or not owned"}, status=404)
        
        logger.info(f"Canceled marketplace listing {listing_id} by user {user_id}")
        return sanic_json({"success": True})
        
    except Exception as e:
        logger.error(f"Error canceling marketplace listing {listing_id}: {e}")
        return sanic_json({"error": "Failed to cancel listing"}, status=500)