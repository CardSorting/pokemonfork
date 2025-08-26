from sanic import Blueprint
from sanic.response import json as sanic_json
from middleware import require_auth
from services import CreditService
from database import db
from loguru import logger

credits_bp = Blueprint("credits", url_prefix="/credits")

@credits_bp.get("/")
@require_auth
async def get_user_credits(request):
    """Get user's current credit balance"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        balance = await CreditService.get_balance(user_id)
        
        if not balance:
            return sanic_json({"error": "User not found"}, status=404)
        
        if not balance["isActive"]:
            return sanic_json({"error": "Account is inactive"}, status=403)
        
        return sanic_json({
            "credits": balance["balance"],
            "isActive": balance["isActive"]
        })
        
    except Exception as e:
        logger.error(f"Error fetching credits for {user_id}: {e}")
        return sanic_json({"error": "Failed to fetch credits"}, status=500)

@credits_bp.get("/transactions")
@require_auth
async def get_credit_transactions(request):
    """Get user's credit transaction history"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        limit = min(100, max(1, int(request.args.get('limit', 20))))
        offset = max(0, int(request.args.get('offset', 0)))
        
        transactions = await db.fetch_all(
            """
            SELECT id, delta, reason, job_id, created_at
            FROM credit_transactions
            WHERE user_id = $1
            ORDER BY created_at DESC
            LIMIT $2 OFFSET $3
            """,
            user_id, limit, offset
        )
        
        # Get total count
        total_result = await db.fetch_one(
            """
            SELECT COUNT(*) as count
            FROM credit_transactions
            WHERE user_id = $1
            """,
            user_id
        )
        
        total = total_result["count"] if total_result else 0
        
        # Convert to list of dicts
        transaction_list = []
        for tx in transactions:
            transaction_list.append({
                "id": tx["id"],
                "delta": tx["delta"],
                "reason": tx["reason"],
                "jobId": tx["job_id"],
                "createdAt": tx["created_at"].isoformat()
            })
        
        return sanic_json({
            "success": True,
            "data": transaction_list,
            "total": total,
            "pagination": {
                "limit": limit,
                "offset": offset,
                "hasMore": len(transaction_list) == limit
            }
        })
        
    except Exception as e:
        logger.error(f"Error fetching credit transactions for {user_id}: {e}")
        return sanic_json({"error": "Failed to fetch transaction history"}, status=500)