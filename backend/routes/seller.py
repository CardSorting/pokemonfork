"""
Seller balance and withdrawal system endpoints for Sanic backend
Handles seller balance inquiries and withdrawal requests
"""

from sanic import Blueprint
from sanic.response import json as sanic_json
from pydantic import BaseModel, validator
from typing import Optional
import re
from decimal import Decimal
from datetime import datetime

from auth_middleware import require_auth, get_user_from_session
from database import get_db

seller_bp = Blueprint("seller", version=1)

class WithdrawalRequest(BaseModel):
    amount: str
    paypalEmail: str
    
    @validator('amount')
    def validate_amount(cls, v):
        try:
            amount = Decimal(str(v))
            if amount <= 0:
                raise ValueError('Amount must be positive')
            if amount < Decimal('1.00'):
                raise ValueError('Minimum withdrawal amount is $1.00')
            return str(amount)
        except (ValueError, TypeError) as e:
            if 'Minimum withdrawal' in str(e):
                raise e
            raise ValueError('Invalid amount format')
    
    @validator('paypalEmail')
    def validate_email(cls, v):
        email_pattern = r'^[^\s@]+@[^\s@]+\.[^\s@]+$'
        if not re.match(email_pattern, v):
            raise ValueError('Invalid PayPal email format')
        return v

@seller_bp.get("/seller/balance")
@require_auth
async def get_seller_balance(request):
    """Get seller balance and recent transactions"""
    db = get_db()
    
    current_user = get_user_from_session(request)
    if not current_user:
        return sanic_json({'error': 'Unauthorized'}, status=401)
    
    try:
        async with db.pool.acquire() as conn:
            # Get seller balance
            balance = await conn.fetchrow("""
                SELECT 
                    available_balance,
                    pending_balance,
                    total_earnings
                FROM seller_balances
                WHERE user_id = $1
            """, current_user['id'])
            
            # Get recent transactions
            transactions = await conn.fetch("""
                SELECT 
                    id,
                    type,
                    amount,
                    description,
                    withdrawal_id,
                    created_at
                FROM seller_transactions
                WHERE user_id = $1
                ORDER BY created_at DESC
                LIMIT 10
            """, current_user['id'])
            
            # Format balance data
            balance_data = {
                'availableBalance': str(balance['available_balance']) if balance else '0.00',
                'pendingBalance': str(balance['pending_balance']) if balance else '0.00',
                'totalEarnings': str(balance['total_earnings']) if balance else '0.00'
            }
            
            # Format transactions
            transaction_list = []
            for txn in transactions:
                transaction_list.append({
                    'id': txn['id'],
                    'type': txn['type'],
                    'amount': str(txn['amount']),
                    'description': txn['description'],
                    'withdrawalId': txn['withdrawal_id'],
                    'createdAt': txn['created_at'].isoformat() if txn['created_at'] else None
                })
            
            return sanic_json({
                'balance': balance_data,
                'transactions': transaction_list
            })
            
    except Exception as e:
        print(f"Error fetching seller balance: {e}")
        return sanic_json({'error': 'Internal server error'}, status=500)

@seller_bp.post("/seller/withdraw")
@require_auth
async def request_withdrawal(request):
    """Submit a withdrawal request"""
    db = get_db()
    
    try:
        data = WithdrawalRequest(**request.json)
    except Exception as e:
        return sanic_json({'error': f'Invalid request: {str(e)}'}, status=400)
    
    current_user = get_user_from_session(request)
    if not current_user:
        return sanic_json({'error': 'Unauthorized'}, status=401)
    
    withdraw_amount = Decimal(data.amount)
    
    try:
        async with db.pool.acquire() as conn:
            # Process withdrawal request atomically
            async with conn.transaction():
                # Check balance and update atomically
                result = await conn.fetchrow("""
                    WITH balance_check AS (
                        SELECT available_balance
                        FROM seller_balances
                        WHERE user_id = $1 AND available_balance >= $2
                    ),
                    update_balance AS (
                        UPDATE seller_balances
                        SET available_balance = available_balance - $2,
                            pending_balance = pending_balance + $2,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE user_id = $1 AND EXISTS (SELECT 1 FROM balance_check)
                        RETURNING user_id
                    ),
                    insert_withdrawal AS (
                        INSERT INTO withdrawal_requests (user_id, amount, paypal_email, status, requested_at)
                        SELECT $1, $2, $3, 'pending', CURRENT_TIMESTAMP
                        WHERE EXISTS (SELECT 1 FROM update_balance)
                        RETURNING id
                    ),
                    insert_transaction AS (
                        INSERT INTO seller_transactions (user_id, type, amount, description, withdrawal_id, created_at)
                        SELECT $1, 'withdrawal', -$2, 'Withdrawal request', iw.id, CURRENT_TIMESTAMP
                        FROM insert_withdrawal iw
                        RETURNING id
                    )
                    SELECT
                        (SELECT 1 FROM balance_check) as balance_ok,
                        (SELECT 1 FROM update_balance) as update_ok,
                        (SELECT id FROM insert_withdrawal) as withdrawal_id,
                        (SELECT 1 FROM insert_transaction) as transaction_ok
                """, current_user['id'], withdraw_amount, data.paypalEmail)
                
                if not result or not result['balance_ok']:
                    return sanic_json({'error': 'Insufficient balance'}, status=400)
                
                if not result['update_ok'] or not result['withdrawal_id'] or not result['transaction_ok']:
                    return sanic_json({'error': 'Withdrawal request failed'}, status=500)
                
                return sanic_json({
                    'success': True,
                    'withdrawalId': result['withdrawal_id'],
                    'message': 'Withdrawal request submitted successfully. Processing may take 1-3 business days.'
                })
                
    except Exception as e:
        print(f"Error processing withdrawal request: {e}")
        return sanic_json({'error': 'Internal server error'}, status=500)

@seller_bp.get("/seller/withdraw")
@require_auth
async def get_withdrawal_history(request):
    """Get user's withdrawal history"""
    db = get_db()
    
    current_user = get_user_from_session(request)
    if not current_user:
        return sanic_json({'error': 'Unauthorized'}, status=401)
    
    try:
        async with db.pool.acquire() as conn:
            withdrawals = await conn.fetch("""
                SELECT 
                    id,
                    amount,
                    paypal_email,
                    status,
                    notes,
                    requested_at,
                    processed_at,
                    completed_at,
                    paypal_payout_id
                FROM withdrawal_requests
                WHERE user_id = $1
                ORDER BY requested_at DESC
                LIMIT 20
            """, current_user['id'])
            
            withdrawal_list = []
            for withdrawal in withdrawals:
                withdrawal_list.append({
                    'id': withdrawal['id'],
                    'amount': str(withdrawal['amount']),
                    'paypalEmail': withdrawal['paypal_email'],
                    'status': withdrawal['status'],
                    'notes': withdrawal['notes'],
                    'requestedAt': withdrawal['requested_at'].isoformat() if withdrawal['requested_at'] else None,
                    'processedAt': withdrawal['processed_at'].isoformat() if withdrawal['processed_at'] else None,
                    'completedAt': withdrawal['completed_at'].isoformat() if withdrawal['completed_at'] else None,
                    'paypalPayoutId': withdrawal['paypal_payout_id']
                })
            
            return sanic_json({'withdrawals': withdrawal_list})
            
    except Exception as e:
        print(f"Error fetching withdrawal requests: {e}")
        return sanic_json({'error': 'Internal server error'}, status=500)

@seller_bp.get("/seller/stats")
@require_auth
async def get_seller_stats(request):
    """Get seller statistics and performance metrics"""
    db = get_db()
    
    current_user = get_user_from_session(request)
    if not current_user:
        return sanic_json({'error': 'Unauthorized'}, status=401)
    
    try:
        async with db.pool.acquire() as conn:
            # Get comprehensive seller stats
            stats = await conn.fetchrow("""
                SELECT 
                    sb.available_balance,
                    sb.pending_balance,
                    sb.total_earnings,
                    (SELECT COUNT(*) FROM marketplace_listings ml WHERE ml.user_id = $1 AND ml.status = 'active') as active_listings,
                    (SELECT COUNT(*) FROM marketplace_listings ml WHERE ml.user_id = $1 AND ml.status = 'sold') as sold_listings,
                    (SELECT COUNT(*) FROM withdrawal_requests wr WHERE wr.user_id = $1 AND wr.status = 'pending') as pending_withdrawals,
                    (SELECT COUNT(*) FROM cards c WHERE c.user_id = $1) as total_cards_created,
                    (SELECT COALESCE(AVG(rating), 0) FROM marketplace_ratings mr 
                     JOIN marketplace_listings ml ON mr.listing_id = ml.id 
                     WHERE ml.user_id = $1) as avg_rating
                FROM seller_balances sb
                WHERE sb.user_id = $1
            """, current_user['id'])
            
            # Get recent sales
            recent_sales = await conn.fetch("""
                SELECT 
                    ml.id,
                    c.name as card_name,
                    ml.price_usd,
                    ml.sold_at
                FROM marketplace_listings ml
                JOIN cards c ON ml.card_id = c.id
                WHERE ml.user_id = $1 AND ml.status = 'sold'
                ORDER BY ml.sold_at DESC
                LIMIT 5
            """, current_user['id'])
            
            # Format stats
            seller_stats = {
                'balance': {
                    'available': str(stats['available_balance']) if stats and stats['available_balance'] else '0.00',
                    'pending': str(stats['pending_balance']) if stats and stats['pending_balance'] else '0.00',
                    'totalEarnings': str(stats['total_earnings']) if stats and stats['total_earnings'] else '0.00'
                },
                'listings': {
                    'active': stats['active_listings'] if stats else 0,
                    'sold': stats['sold_listings'] if stats else 0
                },
                'withdrawals': {
                    'pending': stats['pending_withdrawals'] if stats else 0
                },
                'cards': {
                    'total': stats['total_cards_created'] if stats else 0
                },
                'rating': {
                    'average': float(stats['avg_rating']) if stats and stats['avg_rating'] else 0.0
                }
            }
            
            # Format recent sales
            sales_list = []
            for sale in recent_sales:
                sales_list.append({
                    'id': sale['id'],
                    'cardName': sale['card_name'],
                    'priceUsd': str(sale['price_usd']),
                    'soldAt': sale['sold_at'].isoformat() if sale['sold_at'] else None
                })
            
            return sanic_json({
                'stats': seller_stats,
                'recentSales': sales_list
            })
            
    except Exception as e:
        print(f"Error fetching seller stats: {e}")
        return sanic_json({'error': 'Internal server error'}, status=500)