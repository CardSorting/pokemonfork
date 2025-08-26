from sanic import Blueprint
from sanic.response import json as sanic_json
from middleware import require_auth
from database import db
from loguru import logger

marketplace_extended_bp = Blueprint("marketplace_extended", url_prefix="/marketplace")

@marketplace_extended_bp.get("/<listing_id:int>")
async def get_marketplace_listing(request, listing_id: int):
    """Get specific marketplace listing"""
    try:
        listing = await db.fetch_one(
            """
            SELECT 
                ml.id, ml.card_id, ml.price_credits, ml.price_usd, ml.status,
                ml.seller_user_id, ml.buyer_user_id, ml.created_at, ml.sold_at,
                c.name as card_name, c.type as card_type, c.subtype as card_subtype,
                c.supertype as card_supertype, c.rarity as card_rarity,
                c.name, c.type, c.subtype, c.supertype, c.rarity, c.hitpoints,
                c.is_public, c.image_data, c.card_editor_state, c.illustrator,
                c.description, c.dex_stats, c.dex_entry, c.ability, c.moves,
                COALESCE((c.image_data -> 'generated' ->> 0), NULL) as primary_image,
                COALESCE((c.image_data -> 'thumbs' ->> 0), NULL) as primary_thumb,
                u.username as seller_username
            FROM marketplace_listings ml
            INNER JOIN cards c ON c.id = ml.card_id
            INNER JOIN users u ON u.user_id = ml.seller_user_id
            WHERE ml.id = $1
            """,
            listing_id
        )
        
        if not listing:
            return sanic_json({"error": "Not found"}, status=404)
        
        return sanic_json(
            {"data": dict(listing)},
            headers={"Cache-Control": "public, max-age=15, s-maxage=30, stale-while-revalidate=120"}
        )
        
    except Exception as e:
        logger.error(f"Error fetching marketplace listing {listing_id}: {e}")
        return sanic_json({"error": "Failed"}, status=500)

@marketplace_extended_bp.post("/<listing_id:int>")
@require_auth
async def update_marketplace_listing(request, listing_id: int):
    """Cancel listing, purchase, or update price"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        body = request.json
        action = body.get('action', '').lower()
        
        if action not in ['cancel', 'buy', 'update_price']:
            return sanic_json({"error": "Invalid action"}, status=400)
        
        # Get listing
        listing = await db.fetch_one(
            """
            SELECT * FROM marketplace_listings
            WHERE id = $1
            """,
            listing_id
        )
        
        if not listing:
            return sanic_json({"error": "Listing not found"}, status=404)
        
        if action != 'update_price' and listing["status"] != 'active':
            return sanic_json({"error": "Listing is not active"}, status=409)
        
        # Handle different actions
        if action == 'update_price':
            if listing["seller_user_id"] != user_id:
                return sanic_json({"error": "Forbidden"}, status=403)
            
            price_usd = float(body.get('priceUsd', 0))
            price_credits = round(price_usd * 100)
            
            if price_usd <= 0:
                return sanic_json({"error": "Invalid price"}, status=400)
            
            result = await db.execute(
                """
                UPDATE marketplace_listings
                SET price_credits = $2, price_usd = $3, updated_at = CURRENT_TIMESTAMP
                WHERE id = $1 AND seller_user_id = $4
                """,
                listing_id, price_credits, f"{price_usd:.2f}", user_id
            )
            
            success = "UPDATE 0" not in result
            return sanic_json({"success": success})
        
        elif action == 'cancel':
            if listing["seller_user_id"] != user_id:
                return sanic_json({"error": "Forbidden"}, status=403)
            
            result = await db.execute(
                """
                UPDATE marketplace_listings
                SET status = 'canceled', updated_at = CURRENT_TIMESTAMP
                WHERE id = $1 AND seller_user_id = $2
                """,
                listing_id, user_id
            )
            
            success = "UPDATE 0" not in result
            return sanic_json({"success": success})
        
        elif action == 'buy':
            if listing["seller_user_id"] == user_id:
                return sanic_json({"error": "Cannot buy your own listing"}, status=400)
            
            # Atomic purchase transaction
            trans, conn = await db.transaction()
            
            try:
                async with trans:
                    # Check if listing is still active and lock it
                    locked_listing = await conn.fetchrow(
                        """
                        SELECT id, card_id, seller_user_id, price_credits, price_usd
                        FROM marketplace_listings
                        WHERE id = $1 AND status = 'active'
                        FOR UPDATE
                        """,
                        listing_id
                    )
                    
                    if not locked_listing:
                        raise Exception("Listing no longer available")
                    
                    # Check buyer credits and deduct
                    buyer_update = await conn.fetchrow(
                        """
                        UPDATE users
                        SET credits = credits - $2, updated_at = CURRENT_TIMESTAMP
                        WHERE user_id = $1 AND credits >= $2
                        RETURNING user_id, credits
                        """,
                        user_id, locked_listing["price_credits"]
                    )
                    
                    if not buyer_update:
                        raise Exception("Insufficient credits")
                    
                    # Mark listing as sold
                    await conn.execute(
                        """
                        UPDATE marketplace_listings
                        SET status = 'sold', buyer_user_id = $2, sold_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
                        WHERE id = $1
                        """,
                        listing_id, user_id
                    )
                    
                    # Add seller credits (minus 10% fee)
                    seller_earnings = locked_listing["price_credits"] - (locked_listing["price_credits"] // 10)
                    await conn.execute(
                        """
                        UPDATE users
                        SET credits = credits + $2, updated_at = CURRENT_TIMESTAMP
                        WHERE user_id = $1
                        """,
                        locked_listing["seller_user_id"], seller_earnings
                    )
                    
                    # Transfer card ownership
                    await conn.execute(
                        """
                        UPDATE cards
                        SET user_id = $2, updated_at = CURRENT_TIMESTAMP
                        WHERE id = $1
                        """,
                        locked_listing["card_id"], user_id
                    )
                    
                    # Log transactions
                    await conn.execute(
                        """
                        INSERT INTO credit_transactions (user_id, delta, reason, created_at)
                        VALUES ($1, $2, 'market_buy', CURRENT_TIMESTAMP)
                        """,
                        user_id, -locked_listing["price_credits"]
                    )
                    
                    await conn.execute(
                        """
                        INSERT INTO credit_transactions (user_id, delta, reason, created_at)
                        VALUES ($1, $2, 'market_sale', CURRENT_TIMESTAMP)
                        """,
                        locked_listing["seller_user_id"], seller_earnings
                    )
                
            except Exception as tx_error:
                await db.release_connection(conn)
                logger.error(f"Purchase transaction failed: {tx_error}")
                return sanic_json({"error": "Purchase failed"}, status=409)
            
            await db.release_connection(conn)
            
            # Create sale notification (non-blocking)
            try:
                card_info = await db.fetch_one(
                    """
                    SELECT name FROM cards WHERE id = $1
                    """,
                    locked_listing["card_id"]
                )
                
                if card_info:
                    await db.execute(
                        """
                        INSERT INTO notifications (user_id, type, title, message, data, created_at)
                        VALUES ($1, 'card_sold', 'Card Sold!', $2, $3, CURRENT_TIMESTAMP)
                        """,
                        locked_listing["seller_user_id"],
                        f'Your card "{card_info["name"]}" was purchased for ${locked_listing["price_usd"]}',
                        {
                            "listingId": listing_id,
                            "cardName": card_info["name"],
                            "buyerUserId": user_id,
                            "buyerName": user.get("name", user.get("email", "Someone")),
                            "price": float(locked_listing["price_usd"])
                        }
                    )
            except Exception as notif_error:
                logger.warning(f"Failed to create sale notification: {notif_error}")
            
            return sanic_json({"success": True})
        
    except Exception as e:
        logger.error(f"Error updating marketplace listing {listing_id}: {e}")
        return sanic_json({"error": "Failed"}, status=500)

@marketplace_extended_bp.get("/status")
async def get_marketplace_status(request):
    """Get marketplace status and statistics"""
    try:
        # Get basic stats
        stats = await db.fetch_one(
            """
            SELECT 
                COUNT(*) FILTER (WHERE status = 'active') as active_listings,
                COUNT(*) FILTER (WHERE status = 'sold') as sold_listings,
                AVG(price_usd) FILTER (WHERE status = 'active') as avg_price,
                MAX(price_usd) FILTER (WHERE status = 'active') as max_price,
                MIN(price_usd) FILTER (WHERE status = 'active') as min_price
            FROM marketplace_listings
            WHERE created_at > CURRENT_TIMESTAMP - INTERVAL '30 days'
            """
        )
        
        # Get recent activity
        recent_sales = await db.fetch_all(
            """
            SELECT 
                ml.price_usd, ml.sold_at,
                c.name as card_name, c.rarity
            FROM marketplace_listings ml
            INNER JOIN cards c ON c.id = ml.card_id
            WHERE ml.status = 'sold' AND ml.sold_at > CURRENT_TIMESTAMP - INTERVAL '7 days'
            ORDER BY ml.sold_at DESC
            LIMIT 10
            """
        )
        
        recent_sales_list = []
        for sale in recent_sales:
            recent_sales_list.append({
                "cardName": sale["card_name"],
                "rarity": sale["rarity"],
                "price": float(sale["price_usd"]) if sale["price_usd"] else 0,
                "soldAt": sale["sold_at"].isoformat() if sale["sold_at"] else None
            })
        
        return sanic_json({
            "activeListings": stats["active_listings"] or 0,
            "soldListings": stats["sold_listings"] or 0,
            "averagePrice": float(stats["avg_price"]) if stats["avg_price"] else 0,
            "maxPrice": float(stats["max_price"]) if stats["max_price"] else 0,
            "minPrice": float(stats["min_price"]) if stats["min_price"] else 0,
            "recentSales": recent_sales_list
        })
        
    except Exception as e:
        logger.error(f"Error fetching marketplace status: {e}")
        return sanic_json({"error": "Failed to fetch status"}, status=500)