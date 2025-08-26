"""
Admin panel endpoints for Sanic backend
Handles withdrawals, listings, print orders, and other admin operations
"""

from sanic import Blueprint
from sanic.response import json as sanic_json
from pydantic import BaseModel, validator
from typing import Optional, List, Dict, Any
import httpx
import os
from datetime import datetime

from auth_middleware import require_auth, require_admin
from database import get_db

admin_bp = Blueprint("admin", version=1)

class WithdrawalReviewRequest(BaseModel):
    withdrawalId: int
    action: str
    notes: REDACTED_SECRET = None
    
    @validator('action')
    def validate_action(cls, v):
        if v not in ['approve', 'reject']:
            raise ValueError('Action must be approve or reject')
        return v

class PrintOrderUpdateRequest(BaseModel):
    status: REDACTED_SECRET = None
    trackingNumber: REDACTED_SECRET = None
    adminNotes: REDACTED_SECRET = None

# PayPal Configuration
PAYPAL_CLIENT_ID = os.getenv("PAYPAL_CLIENT_ID")
PAYPAL_CLIENT_SECRET = os.getenv("PAYPAL_CLIENT_SECRET")
PAYPAL_BASE_URL = "https://api-m.paypal.com" if os.getenv("NODE_ENV") == "production" else "https://api-m.sandbox.paypal.com"

async def get_paypal_access_token():
    """Get PayPal API access token"""
    import base64
    
    auth_str = f"{PAYPAL_CLIENT_ID}:{PAYPAL_CLIENT_SECRET}"
    auth_bytes = auth_str.encode('ascii')
    auth_b64 = base64.b64encode(auth_bytes).decode('ascii')
    
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{PAYPAL_BASE_URL}/v1/oauth2/token",
            headers={
                'Content-Type': 'application/x-www-form-urlencoded',
                'Authorization': f'Basic {auth_b64}',
            },
            data='grant_type=client_credentials',
        )
        data = response.json()
        return data.get('access_token')

async def create_paypal_payout(recipient_email: str, amount: str, withdrawal_id: int):
    """Create PayPal payout for withdrawal"""
    access_token = await get_paypal_access_token()
    
    payout_data = {
        "sender_batch_header": {
            "sender_batch_id": f"withdrawal-{withdrawal_id}-{int(datetime.now().timestamp())}",
            "email_subject": "You have received a payment from PlayMore TCG",
            "email_message": "Thank you for being a seller on PlayMore TCG. You have received a payment."
        },
        "items": [
            {
                "recipient_type": "EMAIL",
                "amount": {
                    "value": amount,
                    "currency": "USD"
                },
                "receiver": recipient_email,
                "note": f"PlayMore TCG marketplace earnings withdrawal - ID: {withdrawal_id}",
                "sender_item_id": f"withdrawal-{withdrawal_id}"
            }
        ]
    }
    
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{PAYPAL_BASE_URL}/v1/payments/payouts",
            headers={
                'Content-Type': 'application/json',
                'Authorization': f'Bearer {access_token}',
            },
            json=payout_data,
        )
        
        result = response.json()
        
        if not response.is_success:
            raise Exception(f"PayPal payout failed: {result}")
        
        return result

@admin_bp.get("/withdrawals")
@require_admin
async def get_withdrawals(request):
    """Get all withdrawal requests for admin review"""
    db = get_db()
    
    try:
        async with db.pool.acquire() as conn:
            # Get withdrawals with user information
            withdrawals = await conn.fetch("""
                SELECT 
                    wr.*,
                    au.email as user_email,
                    au.name as user_name
                FROM withdrawal_requests wr
                JOIN auth_users au ON wr.user_id = au.id
                ORDER BY wr.requested_at DESC
                LIMIT 100
            """)
            
            withdrawal_list = []
            for w in withdrawals:
                withdrawal_list.append({
                    'id': w['id'],
                    'userId': w['user_id'],
                    'userName': w['user_name'],
                    'userEmail': w['user_email'],
                    'amount': str(w['amount']),
                    'paypalEmail': w['paypal_email'],
                    'status': w['status'],
                    'notes': w['notes'],
                    'requestedAt': w['requested_at'].isoformat() if w['requested_at'] else None,
                    'processedAt': w['processed_at'].isoformat() if w['processed_at'] else None,
                    'completedAt': w['completed_at'].isoformat() if w['completed_at'] else None,
                    'paypalPayoutId': w['paypal_payout_id']
                })
            
            return sanic_json({'withdrawals': withdrawal_list})
            
    except Exception as e:
        print(f"Error fetching withdrawals: {e}")
        return sanic_json({'error': 'Internal server error'}, status=500)

@admin_bp.post("/withdrawals/review")
@require_admin
async def review_withdrawal(request):
    """Approve or reject withdrawal requests"""
    db = get_db()
    
    try:
        data = WithdrawalReviewRequest(**request.json)
    except Exception as e:
        return sanic_json({'error': f'Invalid request: {str(e)}'}, status=400)
    
    try:
        async with db.pool.acquire() as conn:
            # Get withdrawal details
            withdrawal = await conn.fetchrow("""
                SELECT * FROM withdrawal_requests
                WHERE id = $1
            """, data.withdrawalId)
            
            if not withdrawal:
                return sanic_json({'error': 'Withdrawal request not found'}, status=404)
            
            if withdrawal['status'] != 'pending':
                return sanic_json({'error': 'Withdrawal has already been processed'}, status=400)
            
            if data.action == 'approve':
                # Start transaction for approval process
                async with conn.transaction():
                    # Update withdrawal status to processing
                    await conn.execute("""
                        UPDATE withdrawal_requests
                        SET status = 'processing',
                            notes = $2,
                            processed_at = CURRENT_TIMESTAMP
                        WHERE id = $1
                    """, data.withdrawalId, data.notes or 'Approved by admin')
                    
                    try:
                        # Create PayPal payout
                        payout_result = await create_paypal_payout(
                            withdrawal['paypal_email'],
                            str(withdrawal['amount']),
                            withdrawal['id']
                        )
                        
                        payout_id = payout_result.get('batch_header', {}).get('payout_batch_id')
                        
                        # Complete withdrawal and update seller balance
                        result = await conn.execute("""
                            WITH update_withdrawal AS (
                                UPDATE withdrawal_requests
                                SET status = 'completed',
                                    paypal_payout_id = $2,
                                    completed_at = CURRENT_TIMESTAMP,
                                    notes = $3
                                WHERE id = $1
                                RETURNING user_id, amount
                            ),
                            update_seller_balance AS (
                                UPDATE seller_balances
                                SET pending_balance = pending_balance - (SELECT amount FROM update_withdrawal),
                                    updated_at = CURRENT_TIMESTAMP
                                WHERE user_id = (SELECT user_id FROM update_withdrawal)
                                RETURNING user_id
                            )
                            SELECT 1 as success
                        """, data.withdrawalId, payout_id, data.notes or 'Approved and paid via PayPal')
                        
                        return sanic_json({
                            'success': True,
                            'message': 'Withdrawal approved and PayPal payout initiated',
                            'payoutId': payout_id
                        })
                        
                    except Exception as payout_error:
                        print(f"PayPal payout error: {payout_error}")
                        
                        # Revert withdrawal status to failed
                        await conn.execute("""
                            UPDATE withdrawal_requests
                            SET status = 'failed',
                                notes = $2,
                                processed_at = CURRENT_TIMESTAMP
                            WHERE id = $1
                        """, data.withdrawalId, f"Failed to process PayPal payout: {str(payout_error)}")
                        
                        # Return funds to available balance
                        await conn.execute("""
                            UPDATE seller_balances
                            SET available_balance = available_balance + $2,
                                pending_balance = pending_balance - $2,
                                updated_at = CURRENT_TIMESTAMP
                            WHERE user_id = $1
                        """, withdrawal['user_id'], withdrawal['amount'])
                        
                        return sanic_json({
                            'error': 'PayPal payout failed. Funds returned to seller balance.'
                        }, status=500)
                        
            elif data.action == 'reject':
                # Process rejection - return funds to available balance
                async with conn.transaction():
                    result = await conn.execute("""
                        WITH update_withdrawal AS (
                            UPDATE withdrawal_requests
                            SET status = 'cancelled',
                                notes = $2,
                                processed_at = CURRENT_TIMESTAMP
                            WHERE id = $1
                            RETURNING user_id, amount
                        ),
                        update_seller_balance AS (
                            UPDATE seller_balances
                            SET available_balance = available_balance + (SELECT amount FROM update_withdrawal),
                                pending_balance = pending_balance - (SELECT amount FROM update_withdrawal),
                                updated_at = CURRENT_TIMESTAMP
                            WHERE user_id = (SELECT user_id FROM update_withdrawal)
                            RETURNING user_id
                        ),
                        insert_transaction AS (
                            INSERT INTO seller_transactions (user_id, type, amount, description, withdrawal_id, created_at)
                            SELECT uw.user_id, 'refund', uw.amount, 'Withdrawal cancelled - funds returned', $1, CURRENT_TIMESTAMP
                            FROM update_withdrawal uw
                            RETURNING id
                        )
                        SELECT 1 as success
                    """, data.withdrawalId, data.notes or 'Rejected by admin')
                    
                    return sanic_json({
                        'success': True,
                        'message': 'Withdrawal rejected. Funds returned to seller balance.'
                    })
                    
    except Exception as e:
        print(f"Error processing withdrawal review: {e}")
        return sanic_json({'error': 'Internal server error'}, status=500)

@admin_bp.get("/listings")
@require_admin
async def get_admin_listings(request):
    """Get marketplace listings for admin management"""
    db = get_db()
    
    # Parse query parameters
    limit = min(int(request.args.get('limit', 20)), 100)
    offset = int(request.args.get('offset', 0))
    status = request.args.get('status')
    
    try:
        async with db.pool.acquire() as conn:
            # Build where clause
            where_clause = ""
            params = []
            param_count = 0
            
            if status:
                param_count += 1
                where_clause = f"WHERE ml.status = ${param_count}"
                params.append(status)
            
            # Get listings with card and user information
            listings_query = f"""
                SELECT 
                    ml.*,
                    c.name as card_name,
                    c.image_url as card_image_url,
                    au.name as seller_name,
                    au.email as seller_email
                FROM marketplace_listings ml
                JOIN cards c ON ml.card_id = c.id
                JOIN auth_users au ON ml.user_id = au.id
                {where_clause}
                ORDER BY ml.created_at DESC
                LIMIT ${param_count + 1} OFFSET ${param_count + 2}
            """
            
            listings = await conn.fetch(listings_query, *params, limit, offset)
            
            # Get total count
            count_query = f"""
                SELECT COUNT(*) as total
                FROM marketplace_listings ml
                {where_clause}
            """
            count_result = await conn.fetchrow(count_query, *params)
            total = count_result['total']
            
            listings_list = []
            for listing in listings:
                listings_list.append({
                    'id': listing['id'],
                    'cardId': listing['card_id'],
                    'cardName': listing['card_name'],
                    'cardImageUrl': listing['card_image_url'],
                    'sellerId': listing['user_id'],
                    'sellerName': listing['seller_name'],
                    'sellerEmail': listing['seller_email'],
                    'priceUsd': str(listing['price_usd']),
                    'status': listing['status'],
                    'createdAt': listing['created_at'].isoformat() if listing['created_at'] else None,
                    'soldAt': listing['sold_at'].isoformat() if listing['sold_at'] else None,
                    'buyerId': listing['buyer_id']
                })
            
            return sanic_json({
                'listings': listings_list,
                'total': total
            })
            
    except Exception as e:
        print(f"Error fetching admin listings: {e}")
        return sanic_json({'error': 'Internal server error'}, status=500)

@admin_bp.get("/print-orders")
@require_admin
async def get_print_orders(request):
    """Get print orders for admin management"""
    db = get_db()
    
    # Parse query parameters
    limit = min(int(request.args.get('limit', 50)), 100)
    offset = int(request.args.get('offset', 0))
    status = request.args.get('status')
    
    try:
        async with db.pool.acquire() as conn:
            # Build where clause
            where_clause = ""
            params = []
            param_count = 0
            
            if status:
                param_count += 1
                where_clause = f"WHERE po.status = ${param_count}"
                params.append(status)
            
            # Get print orders with card and payment information
            orders_query = f"""
                SELECT 
                    po.id,
                    po.card_id,
                    po.user_id,
                    po.customer_name,
                    po.customer_email,
                    po.customer_phone,
                    po.shipping_address,
                    po.print_price,
                    po.shipping_price,
                    po.total_price,
                    po.is_international,
                    po.status,
                    po.tracking_number,
                    po.admin_notes,
                    po.created_at,
                    po.updated_at,
                    c.name as card_name,
                    pt.paypal_order_id,
                    pt.paypal_capture_id
                FROM print_orders po
                LEFT JOIN cards c ON po.card_id = c.id
                LEFT JOIN paypal_transactions pt ON po.paypal_transaction_id = pt.id
                {where_clause}
                ORDER BY po.created_at DESC
                LIMIT ${param_count + 1} OFFSET ${param_count + 2}
            """
            
            orders = await conn.fetch(orders_query, *params, limit, offset)
            
            # Get total count
            count_query = f"""
                SELECT COUNT(*) as total
                FROM print_orders po
                {where_clause}
            """
            count_result = await conn.fetchrow(count_query, *params)
            total = count_result['total']
            
            orders_list = []
            for order in orders:
                orders_list.append({
                    'id': order['id'],
                    'cardId': order['card_id'],
                    'userId': order['user_id'],
                    'customerName': order['customer_name'],
                    'customerEmail': order['customer_email'],
                    'customerPhone': order['customer_phone'],
                    'shippingAddress': order['shipping_address'],
                    'printPrice': str(order['print_price']),
                    'shippingPrice': str(order['shipping_price']),
                    'totalPrice': str(order['total_price']),
                    'isInternational': order['is_international'],
                    'status': order['status'],
                    'trackingNumber': order['tracking_number'],
                    'adminNotes': order['admin_notes'],
                    'createdAt': order['created_at'].isoformat() if order['created_at'] else None,
                    'updatedAt': order['updated_at'].isoformat() if order['updated_at'] else None,
                    'cardName': order['card_name'],
                    'paypalOrderId': order['paypal_order_id'],
                    'paypalCaptureId': order['paypal_capture_id']
                })
            
            return sanic_json({
                'orders': orders_list,
                'total': total,
                'limit': limit,
                'offset': offset
            })
            
    except Exception as e:
        print(f"Error fetching print orders: {e}")
        return sanic_json({'error': 'Internal server error'}, status=500)

@admin_bp.patch("/print-orders/<order_id:int>")
@require_admin
async def update_print_order(request, order_id: int):
    """Update print order status and details"""
    db = get_db()
    
    try:
        data = PrintOrderUpdateRequest(**request.json)
    except Exception as e:
        return sanic_json({'error': f'Invalid request: {str(e)}'}, status=400)
    
    try:
        async with db.pool.acquire() as conn:
            # Check if order exists
            order = await conn.fetchrow("""
                SELECT id FROM print_orders WHERE id = $1
            """, order_id)
            
            if not order:
                return sanic_json({'error': 'Print order not found'}, status=404)
            
            # Build update query
            updates = []
            params = [order_id]
            param_count = 1
            
            if data.status is not None:
                param_count += 1
                updates.append(f"status = ${param_count}")
                params.append(data.status)
            
            if data.trackingNumber is not None:
                param_count += 1
                updates.append(f"tracking_number = ${param_count}")
                params.append(data.trackingNumber)
            
            if data.adminNotes is not None:
                param_count += 1
                updates.append(f"admin_notes = ${param_count}")
                params.append(data.adminNotes)
            
            if not updates:
                return sanic_json({'error': 'No updates provided'}, status=400)
            
            # Add updated_at
            param_count += 1
            updates.append(f"updated_at = ${param_count}")
            params.append(datetime.now())
            
            update_query = f"""
                UPDATE print_orders
                SET {', '.join(updates)}
                WHERE id = $1
                RETURNING *
            """
            
            updated_order = await conn.fetchrow(update_query, *params)
            
            return sanic_json({
                'success': True,
                'order': {
                    'id': updated_order['id'],
                    'status': updated_order['status'],
                    'trackingNumber': updated_order['tracking_number'],
                    'adminNotes': updated_order['admin_notes'],
                    'updatedAt': updated_order['updated_at'].isoformat()
                }
            })
            
    except Exception as e:
        print(f"Error updating print order: {e}")
        return sanic_json({'error': 'Internal server error'}, status=500)

@admin_bp.get("/stats")
@require_admin
async def get_admin_stats(request):
    """Get admin dashboard statistics"""
    db = get_db()
    
    try:
        async with db.pool.acquire() as conn:
            # Get various stats
            stats = await conn.fetchrow("""
                SELECT 
                    (SELECT COUNT(*) FROM withdrawal_requests WHERE status = 'pending') as pending_withdrawals,
                    (SELECT COUNT(*) FROM marketplace_listings WHERE status = 'active') as active_listings,
                    (SELECT COUNT(*) FROM marketplace_listings WHERE status = 'sold') as sold_listings,
                    (SELECT COUNT(*) FROM print_orders WHERE status = 'pending') as pending_print_orders,
                    (SELECT COUNT(*) FROM print_orders WHERE status = 'processing') as processing_print_orders,
                    (SELECT COUNT(*) FROM auth_users) as total_users,
                    (SELECT COUNT(*) FROM cards) as total_cards,
                    (SELECT COALESCE(SUM(amount), 0) FROM withdrawal_requests WHERE status = 'pending') as pending_withdrawal_amount
            """)
            
            return sanic_json({
                'pendingWithdrawals': stats['pending_withdrawals'],
                'activeListings': stats['active_listings'],
                'soldListings': stats['sold_listings'],
                'pendingPrintOrders': stats['pending_print_orders'],
                'processingPrintOrders': stats['processing_print_orders'],
                'totalUsers': stats['total_users'],
                'totalCards': stats['total_cards'],
                'pendingWithdrawalAmount': str(stats['pending_withdrawal_amount'])
            })
            
    except Exception as e:
        print(f"Error fetching admin stats: {e}")
        return sanic_json({'error': 'Internal server error'}, status=500)