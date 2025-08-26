from sanic import Blueprint
from sanic.response import json as sanic_json
from middleware import require_auth
from database import db
from loguru import logger
import httpx
import base64

paypal_extended_bp = Blueprint("paypal_extended", url_prefix="/paypal")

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

@paypal_extended_bp.post("/create-order")
@require_auth
async def create_paypal_order(request):
    """Create PayPal order for marketplace purchase"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        body = request.json
        amount = body.get('amount')
        listing_id = body.get('listingId')
        currency = body.get('currency', 'USD')
        
        if not amount or not listing_id:
            return sanic_json({"error": "Missing required fields"}, status=400)
        
        # Verify listing exists and is available
        listing = await db.fetch_one(
            """
            SELECT * FROM marketplace_listings
            WHERE id = $1 AND status = 'active'
            """,
            listing_id
        )
        
        if not listing:
            return sanic_json({"error": "Listing not found or no longer available"}, status=404)
        
        # Verify amount matches listing price
        expected_amount = float(listing["price_usd"])
        requested_amount = float(amount)
        
        if abs(expected_amount - requested_amount) > 0.01:
            return sanic_json({"error": "Price mismatch"}, status=400)
        
        # Create PayPal order
        try:
            access_token = await get_paypal_access_token(request.app.config)
            base_url = request.app.config.get("PAYPAL_BASE_URL", "https://api-m.sandbox.paypal.com")
            nextjs_url = request.app.config.get("NEXTJS_URL", "http://localhost:3000")
            
            order_data = {
                "intent": "CAPTURE",
                "purchase_units": [{
                    "amount": {
                        "currency_code": currency,
                        "value": str(amount)
                    },
                    "description": "Purchase of Trading Card from PlayMore TCG Marketplace"
                }],
                "application_context": {
                    "return_url": f"{nextjs_url}/marketplace/{listing_id}?payment=success",
                    "cancel_url": f"{nextjs_url}/marketplace/{listing_id}?payment=cancelled"
                }
            }
            
            async with httpx.AsyncClient() as client:
                paypal_response = await client.post(
                    f"{base_url}/v2/checkout/orders",
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {access_token}"
                    },
                    json=order_data
                )
                
                order = paypal_response.json()
                
                if not paypal_response.is_success:
                    logger.error(f"PayPal order creation failed: {order}")
                    return sanic_json({"error": "Failed to create PayPal order"}, status=500)
                
        except Exception as paypal_error:
            logger.error(f"PayPal API error: {paypal_error}")
            return sanic_json({"error": "Payment service unavailable"}, status=503)
        
        # Store transaction in database
        await db.execute(
            """
            INSERT INTO paypal_transactions (user_id, paypal_order_id, listing_id, amount_usd, status, reason, created_at, updated_at)
            VALUES ($1, $2, $3, $4, 'pending', 'marketplace_purchase', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            """,
            user_id, order["id"], listing_id, amount
        )
        
        logger.info(f"Created PayPal order {order['id']} for listing {listing_id} by user {user_id}")
        
        return sanic_json({"id": order["id"]})
        
    except Exception as e:
        logger.error(f"Error creating PayPal order: {e}")
        return sanic_json({"error": "Internal server error"}, status=500)

@paypal_extended_bp.post("/create-credit-order")
@require_auth
async def create_credit_order(request):
    """Create PayPal order for credit purchase"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        body = request.json
        amount = body.get('amount')
        currency = body.get('currency', 'USD')
        
        if not amount or float(amount) <= 0:
            return sanic_json({"error": "Invalid amount"}, status=400)
        
        # Create PayPal order
        try:
            access_token = await get_paypal_access_token(request.app.config)
            base_url = request.app.config.get("PAYPAL_BASE_URL", "https://api-m.sandbox.paypal.com")
            nextjs_url = request.app.config.get("NEXTJS_URL", "http://localhost:3000")
            
            order_data = {
                "intent": "CAPTURE",
                "purchase_units": [{
                    "amount": {
                        "currency_code": currency,
                        "value": str(amount)
                    },
                    "description": f"Credit Purchase - PlayMore TCG (${amount})"
                }],
                "application_context": {
                    "return_url": f"{nextjs_url}/credits?payment=success",
                    "cancel_url": f"{nextjs_url}/credits?payment=cancelled"
                }
            }
            
            async with httpx.AsyncClient() as client:
                paypal_response = await client.post(
                    f"{base_url}/v2/checkout/orders",
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {access_token}"
                    },
                    json=order_data
                )
                
                order = paypal_response.json()
                
                if not paypal_response.is_success:
                    logger.error(f"PayPal credit order creation failed: {order}")
                    return sanic_json({"error": "Failed to create PayPal order"}, status=500)
                
        except Exception as paypal_error:
            logger.error(f"PayPal API error: {paypal_error}")
            return sanic_json({"error": "Payment service unavailable"}, status=503)
        
        # Store transaction in database
        await db.execute(
            """
            INSERT INTO paypal_transactions (user_id, paypal_order_id, amount_usd, status, reason, created_at, updated_at)
            VALUES ($1, $2, $3, 'pending', 'credit_purchase', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            """,
            user_id, order["id"], amount
        )
        
        logger.info(f"Created PayPal credit order {order['id']} for ${amount} by user {user_id}")
        
        return sanic_json({"id": order["id"]})
        
    except Exception as e:
        logger.error(f"Error creating PayPal credit order: {e}")
        return sanic_json({"error": "Internal server error"}, status=500)

@paypal_extended_bp.post("/capture-credit-order")
@require_auth
async def capture_credit_order(request):
    """Capture PayPal credit purchase order"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        body = request.json
        order_id = body.get('orderID')
        
        if not order_id:
            return sanic_json({"error": "Missing order ID"}, status=400)
        
        # Find transaction
        transaction = await db.fetch_one(
            """
            SELECT * FROM paypal_transactions
            WHERE paypal_order_id = $1 AND user_id = $2 AND reason = 'credit_purchase'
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
                    
                    # Update transaction status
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
            logger.error(f"PayPal capture API error: {paypal_error}")
            return sanic_json({"error": "Payment service unavailable"}, status=503)
        
        capture_id = capture_data.get('purchase_units', [{}])[0].get('payments', {}).get('captures', [{}])[0].get('id')
        
        # Process credit addition atomically
        trans, conn = await db.transaction()
        
        try:
            async with trans:
                # Calculate credits (1 USD = 100 credits)
                amount_usd = float(transaction["amount_usd"])
                credits_to_add = int(amount_usd * 100)
                
                # Add credits to user
                await conn.execute(
                    """
                    UPDATE users
                    SET credits = credits + $2, updated_at = CURRENT_TIMESTAMP
                    WHERE user_id = $1
                    """,
                    user_id, credits_to_add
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
                
                # Log credit transaction
                await conn.execute(
                    """
                    INSERT INTO credit_transactions (user_id, delta, reason, created_at)
                    VALUES ($1, $2, 'paypal_purchase', CURRENT_TIMESTAMP)
                    """,
                    user_id, credits_to_add
                )
                
        except Exception as tx_error:
            await db.release_connection(conn)
            logger.error(f"Credit processing failed: {tx_error}")
            return sanic_json({"error": "Credit processing failed"}, status=500)
        
        await db.release_connection(conn)
        
        logger.info(f"Successfully processed credit purchase: ${amount_usd} -> {credits_to_add} credits for user {user_id}")
        
        return sanic_json({
            "success": True,
            "captureId": capture_id,
            "creditsAdded": credits_to_add,
            "transactionId": transaction["id"]
        })
        
    except Exception as e:
        logger.error(f"Error capturing credit order: {e}")
        return sanic_json({"error": "Internal server error"}, status=500)