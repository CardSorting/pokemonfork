import asyncpg
from typing import Optional, Dict, Any
from loguru import logger
from datetime import datetime

from models import User
from database import db

# Constants
WELCOME_CREDITS = 50  # Should match frontend constant

class UserService:
    """Service for handling user database operations"""
    
    async def get_user_by_id(self, user_id: str) -> Optional[User]:
        """Get user by ID"""
        try:
            query = "SELECT * FROM users WHERE user_id = $1"
            result = await db.fetch_one(query, user_id)
            
            if result:
                return User(**dict(result))
            return None
            
        except Exception as e:
            logger.error(f"Error fetching user {user_id}: {e}")
            return None
    
    async def get_user_by_username(self, username: str) -> Optional[User]:
        """Get user by username"""
        try:
            query = "SELECT * FROM users WHERE username = $1"
            result = await db.fetch_one(query, username)
            
            if result:
                return User(**dict(result))
            return None
            
        except Exception as e:
            logger.error(f"Error fetching user by username {username}: {e}")
            return None
    
    async def get_user_by_email(self, email: str) -> Optional[User]:
        """Get user by email"""
        try:
            query = "SELECT * FROM users WHERE email = $1"
            result = await db.fetch_one(query, email)
            
            if result:
                return User(**dict(result))
            return None
            
        except Exception as e:
            logger.error(f"Error fetching user by email {email}: {e}")
            return None
    
    async def create_user(
        self, 
        user_id: str, 
        email: REDACTED_SECRET = None, 
        username: REDACTED_SECRET = None
    ) -> Optional[User]:
        """Create a new user"""
        try:
            query = """
                INSERT INTO users (user_id, email, username, credits, is_active, created_at, updated_at)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                ON CONFLICT (user_id) DO UPDATE SET
                    email = EXCLUDED.email,
                    username = EXCLUDED.username,
                    updated_at = EXCLUDED.updated_at
                RETURNING *
            """
            
            now = datetime.utcnow()
            result = await db.fetch_one(
                query,
                user_id,
                email,
                username,
                0,  # Starting credits
                True,  # is_active
                now,
                now
            )
            
            if result:
                return User(**dict(result))
            return None
            
        except Exception as e:
            logger.error(f"Error creating user {user_id}: {e}")
            return None
    
    async def update_user(
        self, 
        user_id: str, 
        updates: Dict[str, Any]
    ) -> Optional[User]:
        """Update a user"""
        try:
            if not updates:
                return await self.get_user_by_id(user_id)
            
            # Always update the updated_at field
            updates['updated_at'] = datetime.utcnow()
            
            # Build dynamic update query
            set_clauses = []
            params = []
            param_count = 0
            
            for field, value in updates.items():
                param_count += 1
                set_clauses.append(f"{field} = ${param_count}")
                params.append(value)
            
            param_count += 1
            params.append(user_id)
            
            query = f"""
                UPDATE users 
                SET {", ".join(set_clauses)}
                WHERE user_id = ${param_count}
                RETURNING *
            """
            
            result = await db.fetch_one(query, *params)
            
            if result:
                return User(**dict(result))
            return None
            
        except Exception as e:
            logger.error(f"Error updating user {user_id}: {e}")
            return None
    
    async def delete_user(self, user_id: str) -> bool:
        """Delete a user (soft delete by setting is_active = false)"""
        try:
            query = """
                UPDATE users 
                SET is_active = $1, updated_at = $2
                WHERE user_id = $3
            """
            
            result = await db.execute(query, False, datetime.utcnow(), user_id)
            return "UPDATE 1" in result
            
        except Exception as e:
            logger.error(f"Error deleting user {user_id}: {e}")
            return False
    
    async def get_user_credits(self, user_id: str) -> int:
        """Get user's credit balance"""
        try:
            query = "SELECT credits FROM users WHERE user_id = $1"
            result = await db.fetch_one(query, user_id)
            
            return int(result['credits']) if result else 0
            
        except Exception as e:
            logger.error(f"Error fetching credits for user {user_id}: {e}")
            return 0
    
    async def update_user_credits(self, user_id: str, new_credits: int) -> bool:
        """Update user's credit balance"""
        try:
            query = """
                UPDATE users 
                SET credits = $1, updated_at = $2
                WHERE user_id = $3
            """
            
            result = await db.execute(query, new_credits, datetime.utcnow(), user_id)
            return "UPDATE 1" in result
            
        except Exception as e:
            logger.error(f"Error updating credits for user {user_id}: {e}")
            return False
    
    async def increment_user_credits(self, user_id: str, delta: int) -> Optional[int]:
        """Atomically increment user credits and return new balance"""
        try:
            query = """
                UPDATE users 
                SET credits = credits + $1, updated_at = $2
                WHERE user_id = $3
                RETURNING credits
            """
            
            result = await db.fetch_one(query, delta, datetime.utcnow(), user_id)
            return int(result['credits']) if result else None
            
        except Exception as e:
            logger.error(f"Error incrementing credits for user {user_id} by {delta}: {e}")
            return None
    
    async def username_exists(self, username: str) -> bool:
        """Check if username already exists"""
        try:
            query = "SELECT 1 FROM users WHERE username = $1 LIMIT 1"
            result = await db.fetch_one(query, username)
            return result is not None
            
        except Exception as e:
            logger.error(f"Error checking username existence {username}: {e}")
            return False
    
    async def email_exists(self, email: str) -> bool:
        """Check if email already exists"""
        try:
            query = "SELECT 1 FROM users WHERE email = $1 LIMIT 1"
            result = await db.fetch_one(query, email)
            return result is not None
            
        except Exception as e:
            logger.error(f"Error checking email existence {email}: {e}")
            return False

    async def upsert_user(
        self, 
        user_id: str, 
        email: REDACTED_SECRET = None, 
        username: REDACTED_SECRET = None,
        credits: Optional[int] = None,
        is_active: bool = True
    ) -> Optional[User]:
        """Create or update user (upsert)"""
        try:
            credits_val = credits if credits is not None else 0
            
            query = """
                INSERT INTO users (user_id, email, username, credits, is_active, created_at, updated_at)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                ON CONFLICT (user_id) DO UPDATE SET
                    email = CASE WHEN EXCLUDED.email IS NOT NULL THEN EXCLUDED.email ELSE users.email END,
                    username = CASE WHEN EXCLUDED.username IS NOT NULL THEN EXCLUDED.username ELSE users.username END,
                    updated_at = EXCLUDED.updated_at
                RETURNING *
            """
            
            now = datetime.utcnow()
            result = await db.fetch_one(
                query,
                user_id,
                email,
                username,
                credits_val,
                is_active,
                now,
                now
            )
            
            if result:
                return User(**dict(result))
            return None
            
        except Exception as e:
            logger.error(f"Error upserting user {user_id}: {e}")
            return None

    async def upsert_user_with_welcome_credits(
        self, 
        user_id: str, 
        email: REDACTED_SECRET = None, 
        username: REDACTED_SECRET = None
    ) -> Optional[User]:
        """Create or update user with welcome credits for new users"""
        try:
            # Use transaction to handle user creation and welcome credits atomically
            async with (await db.pool.acquire()) as conn:
                async with conn.transaction():
                    # Atomic upsert with welcome credit tracking
                    result = await conn.fetchrow("""
                        WITH user_upsert AS (
                            INSERT INTO users (user_id, email, username, credits, created_at, updated_at, is_active)
                            VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, true)
                            ON CONFLICT (user_id) DO UPDATE SET
                                email = CASE WHEN EXCLUDED.email IS NOT NULL THEN EXCLUDED.email ELSE users.email END,
                                username = CASE WHEN EXCLUDED.username IS NOT NULL THEN EXCLUDED.username ELSE users.username END,
                                updated_at = CURRENT_TIMESTAMP
                            RETURNING *, (xmax = 0) AS was_inserted
                        ),
                        welcome_credit_tx AS (
                            INSERT INTO credit_transactions (user_id, delta, reason, created_at)
                            SELECT user_id, $4, 'welcome_bonus', CURRENT_TIMESTAMP
                            FROM user_upsert
                            WHERE was_inserted = true
                            RETURNING 1
                        )
                        SELECT 
                            id, user_id, email, username, credits, created_at, updated_at, is_active,
                            was_inserted
                        FROM user_upsert;
                    """, user_id, email, username, WELCOME_CREDITS)
                    
                    if result:
                        if result['was_inserted']:
                            logger.info(f"New user {user_id} created with {WELCOME_CREDITS} welcome credits")
                        
                        return User(
                            id=result['id'],
                            user_id=result['user_id'],
                            email=result['email'],
                            username=result['username'],
                            credits=result['credits'],
                            created_at=result['created_at'],
                            updated_at=result['updated_at'],
                            is_active=result['is_active']
                        )
                    
                    await db.release_connection(conn)
                    return None
                    
        except Exception as e:
            logger.error(f"Error upserting user with welcome credits {user_id}: {e}")
            return None

    async def deactivate_user(self, user_id: str) -> bool:
        """Deactivate a user (soft delete)"""
        try:
            query = """
                UPDATE users 
                SET is_active = false, updated_at = $1
                WHERE user_id = $2
            """
            
            result = await db.execute(query, datetime.utcnow(), user_id)
            return "UPDATE 1" in result
            
        except Exception as e:
            logger.error(f"Error deactivating user {user_id}: {e}")
            return False

    async def ensure_user_exists(
        self, 
        user_id: str, 
        email: REDACTED_SECRET = None, 
        username: REDACTED_SECRET = None
    ) -> Optional[User]:
        """Ensure user exists, create with welcome credits if new"""
        try:
            # First try to get existing user
            existing = await self.get_user_by_id(user_id)
            if existing:
                return existing
            
            # User doesn't exist, create with welcome credits
            return await self.upsert_user_with_welcome_credits(user_id, email, username)
            
        except Exception as e:
            logger.error(f"Error ensuring user exists {user_id}: {e}")
            return None

# Global service instance
user_service = UserService()