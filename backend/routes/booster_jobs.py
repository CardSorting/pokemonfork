from sanic import Blueprint
from sanic.response import json as sanic_json
from middleware import require_auth
from database import db
from loguru import logger

booster_jobs_bp = Blueprint("booster_jobs", url_prefix="/booster-jobs")

@booster_jobs_bp.get("/<job_id:int>")
@require_auth
async def get_booster_job(request, job_id: int):
    """Get booster job status and results"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        job = await db.fetch_one(
            """
            SELECT id, user_id, status, result, error, updated_at
            FROM booster_jobs
            WHERE id = $1 AND user_id = $2
            """,
            job_id, user_id
        )
        
        if not job:
            return sanic_json({"error": "Job not found or not owned by user"}, status=404)
        
        logger.info(f"API response for job {job_id}: status={job['status']}")
        
        return sanic_json({
            "status": job["status"],
            "card": job["result"], 
            "error": job["error"]
        })
        
    except Exception as e:
        logger.error(f"Error fetching job status {job_id}: {e}")
        return sanic_json({"error": "Failed to fetch job status"}, status=500)

@booster_jobs_bp.post("/<job_id:int>/tick")
@require_auth
async def tick_booster_job(request, job_id: int):
    """Update job progress (tick endpoint for real-time updates)"""
    user = request.ctx.user
    user_id = user["id"]
    
    try:
        # Verify job ownership
        job = await db.fetch_one(
            """
            SELECT id, status FROM booster_jobs
            WHERE id = $1 AND user_id = $2
            """,
            job_id, user_id
        )
        
        if not job:
            return sanic_json({"error": "Job not found"}, status=404)
        
        # Get updated job status
        updated_job = await db.fetch_one(
            """
            SELECT status, result, error, updated_at
            FROM booster_jobs
            WHERE id = $1
            """,
            job_id
        )
        
        return sanic_json({
            "jobId": job_id,
            "status": updated_job["status"],
            "result": updated_job["result"],
            "error": updated_job["error"],
            "updatedAt": updated_job["updated_at"].isoformat() if updated_job["updated_at"] else None
        })
        
    except Exception as e:
        logger.error(f"Error ticking job {job_id}: {e}")
        return sanic_json({"error": "Failed to update job status"}, status=500)