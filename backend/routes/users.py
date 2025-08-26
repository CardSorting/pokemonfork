"""
User profile and follow system endpoints for Sanic backend
Handles user lookups, profiles, and follow relationships
"""

from sanic import Blueprint
from sanic.response import json as sanic_json
from pydantic import BaseModel
from typing import Optional, List
import urllib.parse
from datetime import datetime

from auth_middleware import require_auth, get_user_from_session
from database import get_db

users_bp = Blueprint("users", version=1)

class FollowActionRequest(BaseModel):
    action: str
    
    def __init__(self, **data):
        super().__init__(**data)
        if self.action not in ['follow', 'unfollow']:
            raise ValueError('Action must be follow or unfollow')

def possible_usernames(handle: str) -> List[str]:
    """Generate possible username variations from URL-friendly format"""
    candidates = [handle]  # Try as-is first
    
    # If it contains hyphens, try converting back to spaces
    if '-' in handle:
        candidates.append(handle.replace('-', ' '))
    
    # Try different case variations
    title_case = handle.title()
    if title_case != handle:
        candidates.append(title_case)
        if '-' in title_case:
            candidates.append(title_case.replace('-', ' '))
    
    return list(set(candidates))  # Remove duplicates

async def find_user_by_handle(conn, handle: str):
    """Find user by handle (username or userId)"""
    # Decode URL-encoded handle
    decoded_handle = urllib.parse.unquote(handle)
    
    # Try multiple username variations
    username_candidates = possible_usernames(decoded_handle)
    
    for candidate in username_candidates:
        user = await conn.fetchrow("""
            SELECT id as user_id, name as username, email, created_at
            FROM auth_users 
            WHERE name = $1 OR email = $1
        """, candidate)
        if user:
            return user
    
    # Try as userId
    try:
        user = await conn.fetchrow("""
            SELECT id as user_id, name as username, email, created_at
            FROM auth_users 
            WHERE id = $1
        """, decoded_handle)
        return user
    except:
        return None

async def get_follow_counts(conn, user_id: str):
    """Get follower and following counts for a user"""
    result = await conn.fetchrow("""
        SELECT 
            (SELECT COUNT(*) FROM follows WHERE following_user_id = $1) as followers,
            (SELECT COUNT(*) FROM follows WHERE follower_user_id = $1) as following
    """, user_id)
    
    return {
        'followers': result['followers'] if result else 0,
        'following': result['following'] if result else 0
    }

async def is_following(conn, follower_id: str, following_id: str):
    """Check if follower_id follows following_id"""
    result = await conn.fetchrow("""
        SELECT 1 FROM follows 
        WHERE follower_user_id = $1 AND following_user_id = $2
    """, follower_id, following_id)
    
    return result is not None

@users_bp.get("/users/by-username/<username>")
async def get_user_by_username(request, username: str):
    """Get user by username - minimal public profile data"""
    db = get_db()
    
    try:
        async with db.pool.acquire() as conn:
            user = await find_user_by_handle(conn, username)
            
            if not user:
                return sanic_json({'success': False, 'error': 'User not found'}, status=404)
            
            # Only expose minimal public profile data
            return sanic_json({
                'success': True,
                'data': {
                    'userId': user['user_id'],
                    'username': user['username'],
                    'createdAt': user['created_at'].isoformat() if user['created_at'] else None
                }
            })
            
    except Exception as e:
        print(f"Error fetching user by username: {e}")
        return sanic_json({'success': False, 'error': 'Failed to fetch user'}, status=500)

@users_bp.get("/users/profile/<handle>")
async def get_user_profile(request, handle: str):
    """Get user profile with follow information"""
    db = get_db()
    
    try:
        async with db.pool.acquire() as conn:
            user = await find_user_by_handle(conn, handle)
            
            if not user:
                return sanic_json({'success': False, 'error': 'User not found'}, status=404)
            
            # Get follow counts
            counts = await get_follow_counts(conn, user['user_id'])
            followers = counts['followers']
            following = counts['following']
            is_following_user = False
            
            # Check if current user follows this profile
            current_user = get_user_from_session(request)
            if current_user:
                is_following_user = await is_following(conn, current_user['id'], user['user_id'])
            
            # Build avatar URL
            username_for_avatar = user['username'] or user['user_id']
            avatar_url = f"https://api.dicebear.com/8.x/initials/svg?seed={urllib.parse.quote(username_for_avatar)}&backgroundType=gradientLinear&fontWeight=700"
            
            # Set cache headers
            cache_control = 'private, max-age=30, stale-while-revalidate=120' if current_user else 'public, max-age=60, s-maxage=300, stale-while-revalidate=900'
            vary_header = 'Cookie' if current_user else 'Accept-Encoding'
            
            response_data = {
                'success': True,
                'data': {
                    'userId': user['user_id'],
                    'username': user['username'],
                    'createdAt': user['created_at'].isoformat() if user['created_at'] else None,
                    'avatarUrl': avatar_url,
                    'followers': followers,
                    'following': following,
                    'isFollowing': is_following_user
                }
            }
            
            response = sanic_json(response_data)
            response.headers['Cache-Control'] = cache_control
            response.headers['Vary'] = vary_header
            return response
            
    except Exception as e:
        print(f"Error fetching user profile: {e}")
        # Fallback response with minimal data
        try:
            username_for_avatar = user['username'] if 'user' in locals() and user else handle
            avatar_url = f"https://api.dicebear.com/8.x/initials/svg?seed={urllib.parse.quote(username_for_avatar)}&backgroundType=gradientLinear&fontWeight=700"
            
            fallback_data = {
                'success': True,
                'data': {
                    'userId': user['user_id'] if 'user' in locals() and user else handle,
                    'username': user['username'] if 'user' in locals() and user else None,
                    'createdAt': user['created_at'].isoformat() if 'user' in locals() and user and user['created_at'] else None,
                    'avatarUrl': avatar_url,
                    'followers': 0,
                    'following': 0,
                    'isFollowing': False
                }
            }
            
            response = sanic_json(fallback_data)
            response.headers['Cache-Control'] = 'public, max-age=60, s-maxage=300, stale-while-revalidate=900'
            return response
        except:
            return sanic_json({'success': False, 'error': 'Failed to fetch user'}, status=500)

@users_bp.post("/users/profile/<handle>")
@require_auth
async def update_follow_status(request, handle: str):
    """Follow or unfollow a user"""
    db = get_db()
    
    try:
        data = FollowActionRequest(**request.json)
    except Exception as e:
        return sanic_json({'success': False, 'error': f'Invalid request: {str(e)}'}, status=400)
    
    current_user = get_user_from_session(request)
    if not current_user:
        return sanic_json({'success': False, 'error': 'Unauthorized'}, status=401)
    
    try:
        async with db.pool.acquire() as conn:
            target_user = await find_user_by_handle(conn, handle)
            
            if not target_user:
                return sanic_json({'success': False, 'error': 'User not found'}, status=404)
            
            if target_user['user_id'] == current_user['id']:
                return sanic_json({'success': False, 'error': 'Cannot follow yourself'}, status=400)
            
            if data.action == 'follow':
                # Check if already following
                already_following = await is_following(conn, current_user['id'], target_user['user_id'])
                
                if not already_following:
                    # Add follow relationship
                    await conn.execute("""
                        INSERT INTO follows (follower_user_id, following_user_id, created_at)
                        VALUES ($1, $2, CURRENT_TIMESTAMP)
                        ON CONFLICT (follower_user_id, following_user_id) DO NOTHING
                    """, current_user['id'], target_user['user_id'])
                    
                    # Create notification for the user being followed
                    await conn.execute("""
                        INSERT INTO notifications (user_id, type, title, message, created_at)
                        VALUES ($1, 'follow', 'New Follower', $2, CURRENT_TIMESTAMP)
                    """, target_user['user_id'], f"{current_user.get('name') or current_user.get('email', 'Someone')} started following you")
                    
            elif data.action == 'unfollow':
                # Remove follow relationship
                await conn.execute("""
                    DELETE FROM follows 
                    WHERE follower_user_id = $1 AND following_user_id = $2
                """, current_user['id'], target_user['user_id'])
            
            # Get updated counts and following status
            counts = await get_follow_counts(conn, target_user['user_id'])
            is_following_now = await is_following(conn, current_user['id'], target_user['user_id'])
            
            return sanic_json({
                'success': True,
                'data': {
                    'followers': counts['followers'],
                    'following': counts['following'],
                    'isFollowing': is_following_now
                }
            })
            
    except Exception as e:
        print(f"Error updating follow state: {e}")
        return sanic_json({'success': False, 'error': 'Failed to update follow state'}, status=500)

@users_bp.get("/users/<user_id>/follow")
async def get_follow_status(request, user_id: str):
    """Get follow status for a user"""
    db = get_db()
    
    try:
        async with db.pool.acquire() as conn:
            # Check if user exists
            user = await conn.fetchrow("""
                SELECT id, name FROM auth_users WHERE id = $1
            """, user_id)
            
            if not user:
                return sanic_json({'error': 'User not found'}, status=404)
            
            # Get follow counts
            counts = await get_follow_counts(conn, user_id)
            
            # Check if current user follows this user
            current_user = get_user_from_session(request)
            is_following_user = False
            
            if current_user:
                is_following_user = await is_following(conn, current_user['id'], user_id)
            
            return sanic_json({
                'followers': counts['followers'],
                'following': counts['following'],
                'isFollowing': is_following_user
            })
            
    except Exception as e:
        print(f"Error getting follow status: {e}")
        return sanic_json({'error': 'Internal server error'}, status=500)

@users_bp.post("/users/<user_id>/follow")
@require_auth
async def follow_user(request, user_id: str):
    """Follow a user"""
    db = get_db()
    
    current_user = get_user_from_session(request)
    if not current_user:
        return sanic_json({'error': 'Authentication required'}, status=401)
    
    if current_user['id'] == user_id:
        return sanic_json({'error': 'Cannot follow yourself'}, status=400)
    
    try:
        async with db.pool.acquire() as conn:
            # Check if target user exists
            target_user = await conn.fetchrow("""
                SELECT id, name FROM auth_users WHERE id = $1
            """, user_id)
            
            if not target_user:
                return sanic_json({'error': 'User not found'}, status=404)
            
            # Check if already following
            already_following = await is_following(conn, current_user['id'], user_id)
            
            if already_following:
                return sanic_json({'error': 'Already following this user'}, status=409)
            
            # Add follow relationship
            await conn.execute("""
                INSERT INTO follows (follower_user_id, following_user_id, created_at)
                VALUES ($1, $2, CURRENT_TIMESTAMP)
            """, current_user['id'], user_id)
            
            # Create notification
            await conn.execute("""
                INSERT INTO notifications (user_id, type, title, message, created_at)
                VALUES ($1, 'follow', 'New Follower', $2, CURRENT_TIMESTAMP)
            """, user_id, f"{current_user.get('name') or current_user.get('email', 'Someone')} started following you")
            
            return sanic_json({
                'success': True,
                'isFollowing': True
            })
            
    except Exception as e:
        print(f"Error following user: {e}")
        return sanic_json({'error': 'Failed to follow user'}, status=500)

@users_bp.delete("/users/<user_id>/follow")
@require_auth
async def unfollow_user(request, user_id: str):
    """Unfollow a user"""
    db = get_db()
    
    current_user = get_user_from_session(request)
    if not current_user:
        return sanic_json({'error': 'Authentication required'}, status=401)
    
    try:
        async with db.pool.acquire() as conn:
            # Remove follow relationship
            result = await conn.execute("""
                DELETE FROM follows 
                WHERE follower_user_id = $1 AND following_user_id = $2
            """, current_user['id'], user_id)
            
            if result == 'DELETE 0':
                return sanic_json({'error': 'Follow relationship not found'}, status=404)
            
            return sanic_json({
                'success': True,
                'isFollowing': False
            })
            
    except Exception as e:
        print(f"Error unfollowing user: {e}")
        return sanic_json({'error': 'Failed to unfollow user'}, status=500)