"""
Credit service for handling user credit operations
Provides atomic credit transactions and balance management with strict validation
Enhanced to match the TypeScript credit service functionality
"""

from decimal import Decimal
from typing import Dict, Any, Optional
import asyncpg
from datetime import datetime
from loguru import logger

from database import db

class CreditService:
    """Service for managing user credits with atomic transactions"""
    
    @staticmethod
    async def has_enough_credits(conn: asyncpg.Connection, user_id: str, amount: int) -> bool:
        """Check if user has enough credits"""
        try:
            result = await conn.fetchrow("""
                SELECT credits FROM auth_users WHERE id = $1
            """, user_id)
            
            if not result:
                return False
            
            current_credits = result['credits'] or 0
            return current_credits >= amount
            
        except Exception as e:
            print(f"Error checking credits for user {user_id}: {e}")
            return False
    
    @staticmethod
    async def deduct_credits(conn: asyncpg.Connection, params: Dict[str, Any]) -> Dict[str, Any]:
        """
        Deduct credits from user account atomically
        
        Args:
            conn: Database connection
            params: Dict containing user_id, amount, reason, metadata
            
        Returns:
            Dict with success status, new_balance, transaction_id, error
        """
        try:
            user_id = params['user_id']
            amount = int(params['amount'])
            reason = params.get('reason', 'credit_deduction')
            metadata = params.get('metadata', {})
            
            async with conn.transaction():
                # Check and update user credits atomically
                result = await conn.fetchrow("""
                    UPDATE auth_users 
                    SET credits = credits - $2,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = $1 AND credits >= $2
                    RETURNING credits
                """, user_id, amount)
                
                if not result:
                    return {
                        'success': False,
                        'error': 'Insufficient credits or user not found'
                    }
                
                new_balance = result['credits']
                
                # Log the transaction
                transaction_id = await conn.fetchval("""
                    INSERT INTO credit_transactions (
                        user_id, amount, type, reason, metadata, 
                        balance_before, balance_after, created_at
                    ) VALUES (
                        $1, $2, 'deduct', $3, $4,
                        $5, $6, CURRENT_TIMESTAMP
                    ) RETURNING id
                """, user_id, amount, reason, metadata, 
                    new_balance + amount, new_balance)
                
                return {
                    'success': True,
                    'new_balance': new_balance,
                    'transaction_id': transaction_id
                }
                
        except Exception as e:
            print(f"Error deducting credits: {e}")
            return {
                'success': False,
                'error': str(e)
            }
    
    @staticmethod
    async def add_credits(conn: asyncpg.Connection, user_id: str, amount: int, reason: str, metadata: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Add credits to user account"""
        try:
            metadata = metadata or {}
            
            async with conn.transaction():
                # Add credits to user account
                result = await conn.fetchrow("""
                    UPDATE auth_users 
                    SET credits = credits + $2,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = $1
                    RETURNING credits
                """, user_id, amount)
                
                if not result:
                    return {
                        'success': False,
                        'error': 'User not found'
                    }
                
                new_balance = result['credits']
                
                # Log the transaction
                transaction_id = await conn.fetchval("""
                    INSERT INTO credit_transactions (
                        user_id, amount, type, reason, metadata,
                        balance_before, balance_after, created_at
                    ) VALUES (
                        $1, $2, 'add', $3, $4,
                        $5, $6, CURRENT_TIMESTAMP
                    ) RETURNING id
                """, user_id, amount, reason, metadata,
                    new_balance - amount, new_balance)
                
                return {
                    'success': True,
                    'new_balance': new_balance,
                    'transaction_id': transaction_id
                }
                
        except Exception as e:
            print(f"Error adding credits: {e}")
            return {
                'success': False,
                'error': str(e)
            }
    
    @staticmethod
    async def refund_transaction(conn: asyncpg.Connection, user_id: str, original_transaction_id: int, reason: str) -> Dict[str, Any]:
        """Refund a previous credit transaction"""
        try:
            async with conn.transaction():
                # Get the original transaction details
                original_txn = await conn.fetchrow("""
                    SELECT amount, type FROM credit_transactions
                    WHERE id = $1 AND user_id = $2
                """, original_transaction_id, user_id)
                
                if not original_txn:
                    return {
                        'success': False,
                        'error': 'Original transaction not found'
                    }
                
                # Refund amount (reverse the operation)
                refund_amount = original_txn['amount']
                if original_txn['type'] == 'deduct':
                    # If original was deduct, add back the credits
                    return await CreditService.add_credits(
                        conn, user_id, refund_amount, reason,
                        {'refund_for_transaction': original_transaction_id}
                    )
                elif original_txn['type'] == 'add':
                    # If original was add, deduct the credits
                    return await CreditService.deduct_credits(conn, {
                        'user_id': user_id,
                        'amount': refund_amount,
                        'reason': reason,
                        'metadata': {'refund_for_transaction': original_transaction_id}
                    })
                else:
                    return {
                        'success': False,
                        'error': 'Invalid transaction type for refund'
                    }
                    
        except Exception as e:
            print(f"Error refunding transaction: {e}")
            return {
                'success': False,
                'error': str(e)
            }

# Global service instance
credit_service = CreditService()
