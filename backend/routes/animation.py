"""
Animation system endpoints for Sanic backend
Handles card animation job creation and status checking
"""

from sanic import Blueprint
from sanic.response import json as sanic_json
from pydantic import BaseModel, validator
from typing import Optional, Dict, Any
from datetime import datetime

from auth_middleware import require_auth, get_user_from_session
from database import get_db
from services.credit_service import CreditService

animation_bp = Blueprint("animation", version=1)

class CardData(BaseModel):
    name: str
    type: str
    supertype: str
    subtype: REDACTED_SECRET = None
    dexEntry: REDACTED_SECRET = None

class AnimateCardRequest(BaseModel):
    cardId: str
    imageUrl: str
    cardData: CardData
    
    @validator('cardId')
    def validate_card_id(cls, v):
        try:
            int(v)
            return v
        except ValueError:
            raise ValueError('Card ID must be a valid integer')

class AnimationJob:
    """Animation job class for queue management"""
    def __init__(self, job_id: int, user_id: str, card_id: int, image_url: str, card_data: Dict[str, Any], priority: int = 5):
        self.id = job_id
        self.user_id = user_id
        self.card_id = card_id
        self.image_url = image_url
        self.card_data = card_data
        self.priority = priority

async def add_animation_job_to_queue(animation_job: AnimationJob) -> bool:
    """Add animation job to processing queue (simplified implementation)"""
    try:
        # In a real implementation, this would interface with a job queue system
        # For now, we'll just mark it as queued in the database
        print(f"[AnimationQueue] Job {animation_job.id} added to queue for processing")
        return True
    except Exception as e:
        print(f"[AnimationQueue] Failed to add job {animation_job.id} to queue: {e}")
        return False

@animation_bp.post("/animate-card")
@require_auth
async def animate_card(request):
    """Create card animation job"""
    db = get_db()
    
    try:
        data = AnimateCardRequest(**request.json)
    except Exception as e:
        return sanic_json({'error': f'Invalid request: {str(e)}'}, status=400)
    
    current_user = get_user_from_session(request)
    if not current_user:
        return sanic_json({'error': 'Authentication required'}, status=401)
    
    card_id = int(data.cardId)
    print(f"[AnimateAPI] Creating animation job for card {card_id} by user {current_user['id']}")
    
    try:
        async with db.pool.acquire() as conn:
            # Check if user has enough credits (25 credits required for animation)
            has_enough_credits = await CreditService.has_enough_credits(conn, current_user['id'], 25)
            if not has_enough_credits:
                return sanic_json({
                    'error': 'Insufficient credits for animation generation.',
                    'required': 25,
                    'message': '25 credits are required to animate your card. Purchase credits to continue.',
                    'suggestedAction': 'purchase_credits'
                }, status=402)
            
            # Deduct 25 credits for animation generation
            credit_result = await CreditService.deduct_credits(conn, {
                'user_id': current_user['id'],
                'amount': 25,
                'reason': 'card_animation',
                'metadata': {'cardId': card_id}
            })
            
            if not credit_result.get('success'):
                return sanic_json({
                    'error': credit_result.get('error', 'Failed to deduct credits')
                }, status=402)
            
            print(f"[AnimateAPI] Deducted 25 credits from user {current_user['id']}, new balance: {credit_result.get('new_balance')}")
            
            # Create animation job record in database
            animation_job_id = await conn.fetchval("""
                INSERT INTO animation_jobs (user_id, card_id, image_url, status, created_at)
                VALUES ($1, $2, $3, 'pending', CURRENT_TIMESTAMP)
                RETURNING id
            """, current_user['id'], card_id, data.imageUrl)
            
            print(f"[AnimateAPI] Created animation job record {animation_job_id}")
            
            # Create animation job for queue
            animation_job = AnimationJob(
                job_id=animation_job_id,
                user_id=current_user['id'],
                card_id=card_id,
                image_url=data.imageUrl,
                card_data=data.cardData.dict(),
                priority=5
            )
            
            # Add job to queue
            queue_success = await add_animation_job_to_queue(animation_job)
            
            if not queue_success:
                # Update job status to failed
                await conn.execute("""
                    UPDATE animation_jobs
                    SET status = 'failed',
                        error = 'Failed to add job to queue',
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = $1
                """, animation_job_id)
                
                # Refund the credits since the job failed to queue
                if credit_result.get('transaction_id'):
                    await CreditService.refund_transaction(
                        conn, current_user['id'], 
                        credit_result['transaction_id'], 
                        'animation_job_queue_failed'
                    )
                    print(f"[AnimateAPI] Refunded 25 credits to user {current_user['id']} due to queue failure")
                
                return sanic_json({'error': 'Failed to queue animation job'}, status=500)
            
            print(f"[AnimateAPI] Animation job {animation_job_id} queued successfully")
            
            return sanic_json({
                'success': True,
                'jobId': animation_job_id,
                'message': 'Animation job queued successfully',
                'status': 'pending'
            })
            
    except Exception as e:
        print(f"[AnimateAPI] Animation job creation failed: {e}")
        return sanic_json({
            'error': 'Failed to create animation job',
            'details': str(e)
        }, status=500)

@animation_bp.get("/animation-jobs/<job_id:int>/status")
@require_auth
async def get_animation_job_status(request, job_id: int):
    """Get animation job status"""
    db = get_db()
    
    current_user = get_user_from_session(request)
    if not current_user:
        return sanic_json({'error': 'Authentication required'}, status=401)
    
    try:
        async with db.pool.acquire() as conn:
            # Fetch animation job
            animation_job = await conn.fetchrow("""
                SELECT 
                    id,
                    user_id,
                    card_id,
                    image_url,
                    status,
                    animation_prompt,
                    result,
                    error,
                    worker_id,
                    created_at,
                    updated_at,
                    completed_at
                FROM animation_jobs
                WHERE id = $1
            """, job_id)
            
            if not animation_job:
                return sanic_json({'error': 'Animation job not found'}, status=404)
            
            # Ensure user owns this job
            if animation_job['user_id'] != current_user['id']:
                return sanic_json({'error': 'Access denied'}, status=403)
            
            response_data = {
                'id': animation_job['id'],
                'cardId': animation_job['card_id'],
                'status': animation_job['status'],
                'animationPrompt': animation_job['animation_prompt'],
                'result': animation_job['result'],
                'error': animation_job['error'],
                'workerId': animation_job['worker_id'],
                'createdAt': animation_job['created_at'].isoformat() if animation_job['created_at'] else None,
                'updatedAt': animation_job['updated_at'].isoformat() if animation_job['updated_at'] else None,
                'completedAt': animation_job['completed_at'].isoformat() if animation_job['completed_at'] else None
            }
            
            return sanic_json({
                'success': True,
                'job': response_data
            })
            
    except Exception as e:
        print(f"[AnimationJobStatus] Failed to get job status: {e}")
        return sanic_json({
            'error': 'Failed to get animation job status',
            'details': str(e)
        }, status=500)

@animation_bp.get("/animation-jobs")
@require_auth
async def get_user_animation_jobs(request):
    """Get all animation jobs for the current user"""
    db = get_db()
    
    current_user = get_user_from_session(request)
    if not current_user:
        return sanic_json({'error': 'Authentication required'}, status=401)
    
    # Parse query parameters
    limit = min(int(request.args.get('limit', 20)), 100)
    offset = int(request.args.get('offset', 0))
    status_filter = request.args.get('status')
    
    try:
        async with db.pool.acquire() as conn:
            # Build query
            where_clause = "WHERE user_id = $1"
            params = [current_user['id']]
            param_count = 1
            
            if status_filter:
                param_count += 1
                where_clause += f" AND status = ${param_count}"
                params.append(status_filter)
            
            # Get jobs
            jobs_query = f"""
                SELECT 
                    id,
                    card_id,
                    image_url,
                    status,
                    animation_prompt,
                    result,
                    error,
                    created_at,
                    updated_at,
                    completed_at
                FROM animation_jobs
                {where_clause}
                ORDER BY created_at DESC
                LIMIT ${param_count + 1} OFFSET ${param_count + 2}
            """
            
            jobs = await conn.fetch(jobs_query, *params, limit, offset)
            
            # Get total count
            count_query = f"SELECT COUNT(*) as total FROM animation_jobs {where_clause}"
            count_result = await conn.fetchrow(count_query, *params)
            total = count_result['total']
            
            # Format response
            jobs_list = []
            for job in jobs:
                jobs_list.append({
                    'id': job['id'],
                    'cardId': job['card_id'],
                    'imageUrl': job['image_url'],
                    'status': job['status'],
                    'animationPrompt': job['animation_prompt'],
                    'result': job['result'],
                    'error': job['error'],
                    'createdAt': job['created_at'].isoformat() if job['created_at'] else None,
                    'updatedAt': job['updated_at'].isoformat() if job['updated_at'] else None,
                    'completedAt': job['completed_at'].isoformat() if job['completed_at'] else None
                })
            
            return sanic_json({
                'jobs': jobs_list,
                'total': total,
                'limit': limit,
                'offset': offset
            })
            
    except Exception as e:
        print(f"Error fetching user animation jobs: {e}")
        return sanic_json({'error': 'Internal server error'}, status=500)

@animation_bp.delete("/animation-jobs/<job_id:int>")
@require_auth
async def cancel_animation_job(request, job_id: int):
    """Cancel an animation job (if it's still pending)"""
    db = get_db()
    
    current_user = get_user_from_session(request)
    if not current_user:
        return sanic_json({'error': 'Authentication required'}, status=401)
    
    try:
        async with db.pool.acquire() as conn:
            # Check job exists and belongs to user
            job = await conn.fetchrow("""
                SELECT id, status FROM animation_jobs
                WHERE id = $1 AND user_id = $2
            """, job_id, current_user['id'])
            
            if not job:
                return sanic_json({'error': 'Animation job not found'}, status=404)
            
            if job['status'] not in ['pending', 'queued']:
                return sanic_json({
                    'error': 'Cannot cancel job that is already processing or completed'
                }, status=400)
            
            # Cancel the job
            await conn.execute("""
                UPDATE animation_jobs
                SET status = 'cancelled',
                    error = 'Cancelled by user',
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = $1
            """, job_id)
            
            # TODO: Remove from queue if implemented
            
            return sanic_json({
                'success': True,
                'message': 'Animation job cancelled'
            })
            
    except Exception as e:
        print(f"Error cancelling animation job: {e}")
        return sanic_json({'error': 'Internal server error'}, status=500)