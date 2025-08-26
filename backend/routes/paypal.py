from sanic import Blueprint
from sanic.response import json as sanic_json
from middleware import require_auth
from database import db
from loguru import logger
import httpx
import base64
import asyncio

paypal_bp = Blueprint("paypal", url_prefix="/paypal")

async def get_paypal_access_token(app_config):
    """Get PayPal access token"""
    client_id = app_config.get("PAYPAL_CLIENT_ID")
    client_secret = app_config.get("PAYPAL_CLIENT_SECRET")
    base_url = app_config.get("PAYPAL_BASE_URL", "https://api-m.sandbox.paypal.com")
    
    auth = base64.b64encode(f"{client_id}:{client_secret}".encode()).decode()
    
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{base_url}/v1/oauth2/token",
            headers={
                "Content-Type": "application/x-www-form-urlencoded",
                "Authorization": f"Basic {auth}"
            },
            data="grant_type=client_credentials"
        )
        
        data = response.json()
        return data.get("access_token")

@paypal_bp.post("/capture-order")
@require_auth
async def capture_paypal_order(request):
    """
    High-performance PayPal order capture with atomic marketplace transactions
    """
    try:
        user = request.ctx.user
        user_id = user["id"]
        
        body = request.json
        order_id = body.get('orderID')
        listing_id = body.get('listingId')
        
        if not order_id or not listing_id:
            return sanic_json({"error": "Missing required fields"}, status=400)
        
        # Find transaction in database
        transaction = await db.fetch_one(
            """
            SELECT * FROM paypal_transactions
            WHERE paypal_order_id = $1 AND user_id = $2
            """,
            order_id, user_id
        )
        
        if not transaction:
            return sanic_json({"error": "Transaction not found"}, status=404)
        
        # Capture PayPal payment
        try:
            access_token = await get_paypal_access_token(request.app.config)
            base_url = request.app.config.get("PAYPAL_BASE_URL", "https://api-m.sandbox.paypal.com")
            
            async with httpx.AsyncClient() as client:
                capture_response = await client.post(
                    f"{base_url}/v2/checkout/orders/{order_id}/capture",
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {access_token}"
                    }
                )
                
                capture_data = capture_response.json()
                
                if not capture_response.is_success:
                    logger.error(f"PayPal capture failed: {capture_data}")
                    
                    # Update transaction status to failed
                    await db.execute(
                        """
                        UPDATE paypal_transactions
                        SET status = 'failed', paypal_status = $3, updated_at = CURRENT_TIMESTAMP
                        WHERE paypal_order_id = $1 AND user_id = $2
                        """,
                        order_id, user_id, capture_data.get('name', 'CAPTURE_FAILED')
                    )
                    
                    return sanic_json({"error": "Payment capture failed"}, status=400)
                
        except Exception as paypal_error:
            logger.error(f"PayPal API error: {paypal_error}")
            return sanic_json({"error": "Payment service unavailable"}, status=503)
        
        capture_id = capture_data.get('purchase_units', [{}])[0].get('payments', {}).get('captures', [{}])[0].get('id')
        
        # Process marketplace purchase atomically
        trans, conn = await db.transaction()
        
        try:
            async with trans:
                # Get listing details
                listing = await conn.fetchrow(
                    """
                    SELECT id, card_id, seller_user_id, price_usd
                    FROM marketplace_listings
                    WHERE id = $1 AND status = 'active'
                    """,
                    listing_id
                )
                
                if not listing:
                    raise Exception("Listing not found or no longer available")
                
                # Mark listing as sold
                await conn.execute(
                    """
                    UPDATE marketplace_listings
                    SET status = 'sold', buyer_user_id = $2, sold_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
                    WHERE id = $1
                    """,
                    listing_id, user_id
                )
                
                # Transfer card ownership
                await conn.execute(
                    """
                    UPDATE cards
                    SET user_id = $2, updated_at = CURRENT_TIMESTAMP
                    WHERE id = $1
                    """,
                    listing["card_id"], user_id
                )
                
                # Update PayPal transaction
                await conn.execute(
                    """
                    UPDATE paypal_transactions
                    SET status = 'completed', paypal_capture_id = $3, paypal_status = 'COMPLETED', updated_at = CURRENT_TIMESTAMP
                    WHERE paypal_order_id = $1 AND user_id = $2
                    """,
                    order_id, user_id, capture_id
                )
                
                # Calculate seller earnings (90% of sale price)
                seller_earnings = float(listing["price_usd"]) * 0.9
                
                # Update seller balance
                await conn.execute(
                    """
                    INSERT INTO seller_balances (user_id, available_balance, total_earnings, updated_at)
                    VALUES ($1, $2, $2, CURRENT_TIMESTAMP)
                    ON CONFLICT (user_id) DO UPDATE SET
                        available_balance = seller_balances.available_balance + EXCLUDED.available_balance,
                        total_earnings = seller_balances.total_earnings + EXCLUDED.total_earnings,
                        updated_at = CURRENT_TIMESTAMP
                    """,
                    listing["seller_user_id"], seller_earnings
                )
                
                # Record seller transaction
                await conn.execute(
                    """
                    INSERT INTO seller_transactions (user_id, type, amount, description, listing_id, created_at)
                    VALUES ($1, 'sale', $2, 'Marketplace sale (90% of sale price)', $3, CURRENT_TIMESTAMP)
                    """,
                    listing["seller_user_id"], seller_earnings, listing_id
                )
        
        except Exception as tx_error:
            await db.release_connection(conn)
            logger.error(f"Transaction processing failed: {tx_error}")
            
            # Mark PayPal transaction as processing failed
            await db.execute(
                """
                UPDATE paypal_transactions
                SET status = 'failed', paypal_status = 'PROCESSING_FAILED', updated_at = CURRENT_TIMESTAMP
                WHERE paypal_order_id = $1 AND user_id = $2
                """,
                order_id, user_id
            )
            
            return sanic_json({"error": "Purchase processing failed"}, status=409)
        
        await db.release_connection(conn)
        
        # Create notification for seller (non-blocking)
        try:
            asyncio.create_task(create_sale_notification(listing_id, user_id, user.get("name", user.get("email", "Someone"))))
        except Exception as notif_error:
            logger.warning(f"Failed to create sale notification: {notif_error}")
        
        logger.info(f"Successfully processed marketplace purchase: listing {listing_id} by user {user_id}")
        
        return sanic_json({
            "success": True,
            "captureId": capture_id,
            "transactionId": transaction["id"]
        })
        
    except Exception as e:
        logger.error(f"Error capturing PayPal payment: {e}")
        return sanic_json({"error": "Internal server error"}, status=500)

async def create_sale_notification(listing_id: int, buyer_user_id: str, buyer_name: str):
    """Create notification for seller (runs in background)"""
    try:
        # Get card and seller info
        card_info = await db.fetch_one(
            """
            SELECT c.name as card_name, ml.seller_user_id, ml.price_usd
            FROM marketplace_listings ml
            INNER JOIN cards c ON ml.card_id = c.id
            WHERE ml.id = $1
            """,
            listing_id
        )
        
        if card_info:
            # Create notification
            await db.execute(
                """
                INSERT INTO notifications (user_id, type, title, message, data, created_at)
                VALUES ($1, 'card_sold', 'Card Sold!', $2, $3, CURRENT_TIMESTAMP)
                """,
                card_info["seller_user_id"],
                f'Your card "{card_info["card_name"]}" was purchased by {buyer_name} for ${card_info["price_usd"]}',
                {
                    "listingId": listing_id,
                    "cardName": card_info["card_name"],
                    "buyerUserId": buyer_user_id,
                    "buyerName": buyer_name,
                    "price": float(card_info["price_usd"])
                }
            )
            
            logger.info(f"Created sale notification for listing {listing_id}")
            
    except Exception as e:
        logger.error(f"Failed to create sale notification: {e}")