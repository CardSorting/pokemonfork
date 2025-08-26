from sanic import Blueprint
from sanic.response import json as sanic_json
from middleware import require_auth
from services import CreditService
from database import db
from models import BoosterJob
from loguru import logger
import time
import httpx

booster_bp = Blueprint("booster", url_prefix="/booster")

@booster_bp.post("/open")
@require_auth
async def open_booster(request):
    """
    High-performance booster opening endpoint
    Handles atomic credit deduction and job creation
    """
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        # Configuration
        booster_cost = request.app.config.get("BOOSTER_COST_CREDITS", 25)
        
        logger.info(f"[booster-open] User {user_id} requesting booster opening")
        
        # Ensure user exists in local database
        await ensure_user_exists(user_id, user.get("email"), user.get("username", user.get("name")))
        
        # Check credits before transaction
        if not await CreditService.has_enough_credits(user_id, booster_cost):
            balance_info = await CreditService.get_balance(user_id)
            balance = balance_info["balance"] if balance_info else 0
            
            return sanic_json({
                "error": "Insufficient credits for booster pack opening.",
                "required": booster_cost,
                "available": balance,
                "message": f"{booster_cost} credits are required to open a booster pack. You currently have {balance} credits.",
                "suggestedAction": "purchase_credits"
            }, status=402)
        
        # Atomic transaction: create job + deduct credits + log transaction
        trans, conn = await db.transaction()
        
        try:
            async with trans:
                # Create booster job
                job_result = await conn.fetchrow(
                    """
                    INSERT INTO booster_jobs (user_id, status, created_at, updated_at)
                    VALUES ($1, 'pending', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                    RETURNING id
                    """,
                    user_id
                )
                job_id = job_result["id"]
                
                # Deduct credits atomically
                credit_result = await conn.fetchrow(
                    """
                    UPDATE users
                    SET credits = credits - $2, updated_at = CURRENT_TIMESTAMP
                    WHERE user_id = $1 
                      AND credits >= $2 
                      AND is_active = true
                    RETURNING credits as new_balance
                    """,
                    user_id, booster_cost
                )
                
                if not credit_result:
                    raise Exception("Insufficient credits or inactive account")
                
                # Log transaction
                await conn.execute(
                    """
                    INSERT INTO credit_transactions (user_id, delta, reason, job_id, created_at)
                    VALUES ($1, $2, 'booster_open', $3, CURRENT_TIMESTAMP)
                    """,
                    user_id, -booster_cost, job_id
                )
                
                new_balance = credit_result["new_balance"]
                
        except Exception as e:
            await db.release_connection(conn)
            logger.error(f"[booster-open] Transaction failed for user {user_id}: {e}")
            return sanic_json({"error": "Transaction failed"}, status=500)
        
        await db.release_connection(conn)
        
        logger.info(f"[booster-open] Successfully charged {booster_cost} credits. New balance: {new_balance}")
        
        # Add job to queue (fallback to inline processing)
        base_url = request.app.config.get("NEXTJS_URL", "http://localhost:3000")
        priority = 5  # Default priority
        
        try:
            # Try to add to pg-boss queue via NextJS
            async with httpx.AsyncClient(timeout=10.0) as client:
                queue_response = await client.post(
                    f"{base_url}/api/booster-queue/add",
                    json={
                        "jobId": job_id,
                        "userId": user_id,
                        "priority": priority,
                        "type": "full_job"
                    }
                )
                
                if queue_response.status_code == 200:
                    logger.info(f"[booster-open] Job {job_id} added to pg-boss queue (priority: {priority})")
                    return sanic_json({
                        "jobId": job_id,
                        "priority": priority,
                        "system": "pg-boss"
                    })
        except Exception as queue_err:
            logger.warning(f"[booster-open] Queue submission failed: {queue_err}")
        
        # Fallback: inline processing
        try:
            logger.info(f"[booster-open] Starting inline processing for job {job_id}")
            # Call the generation service directly
            await process_booster_job_inline(job_id, user_id, base_url)
            logger.info(f"[booster-open] Inline processing complete for job {job_id}")
            return sanic_json({"jobId": job_id, "inline": True})
            
        except Exception as inline_err:
            logger.error(f"[booster-open] Inline processing failed: {inline_err}")
            
            # Refund credits on failure
            refund_result = await CreditService.add_credits(
                user_id, booster_cost, "booster_processing_failed", job_id
            )
            
            if refund_result["success"]:
                logger.info(f"[booster-open] Refunded {booster_cost} credits to user {user_id}")
            
            return sanic_json({"error": "All processing methods failed"}, status=500)
            
    except Exception as e:
        logger.error(f"[booster-open] Error: {e}")
        return sanic_json({"error": "Failed to create booster job"}, status=500)

@booster_bp.get("/jobs/<job_id:int>")
@require_auth  
async def get_booster_job(request, job_id: int):
    """Get booster job status and results"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        job = await db.fetch_one(
            """
            SELECT id, user_id, status, result, error, completed_at, created_at, updated_at
            FROM booster_jobs
            WHERE id = $1 AND user_id = $2
            """,
            job_id, user_id
        )
        
        if not job:
            return sanic_json({"error": "Job not found"}, status=404)
        
        return sanic_json({
            "id": job["id"],
            "userId": job["user_id"],
            "status": job["status"],
            "result": job["result"],
            "error": job["error"],
            "completedAt": job["completed_at"].isoformat() if job["completed_at"] else None,
            "createdAt": job["created_at"].isoformat(),
            "updatedAt": job["updated_at"].isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error fetching booster job {job_id}: {e}")
        return sanic_json({"error": "Failed to fetch job"}, status=500)

async def ensure_user_exists(user_id: str, email: str = None, username: str = None):
    """Ensure user exists in the database"""
    try:
        await db.execute(
            """
            INSERT INTO users (user_id, email, username, credits, is_active, created_at, updated_at)
            VALUES ($1, $2, $3, 100, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON CONFLICT (user_id) DO UPDATE SET
                email = COALESCE(EXCLUDED.email, users.email),
                username = COALESCE(EXCLUDED.username, users.username),
                updated_at = CURRENT_TIMESTAMP
            """,
            user_id, email, username
        )
    except Exception as e:
        logger.error(f"Error ensuring user {user_id} exists: {e}")
        raise

async def process_booster_job_inline(job_id: int, user_id: str, base_url: str):
    """Process booster job inline as fallback"""
    try:
        # Update job status
        await db.execute(
            """
            UPDATE booster_jobs 
            SET status = 'processing', updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
            """,
            job_id
        )
        
        # Call NextJS generation service
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{base_url}/api/booster-generate",
                json={"jobId": job_id, "userId": user_id}
            )
            
            if response.status_code == 200:
                result = response.json()
                
                # Update job with results
                await db.execute(
                    """
                    UPDATE booster_jobs 
                    SET status = 'complete', result = $2, completed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
                    WHERE id = $1
                    """,
                    job_id, result
                )
            else:
                raise Exception(f"Generation service returned {response.status_code}")
                
    except Exception as e:
        # Mark job as failed
        await db.execute(
            """
            UPDATE booster_jobs 
            SET status = 'failed', error = $2, updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
            """,
            job_id, str(e)
        )
        raise