import asyncpg
from loguru import logger
from typing import Optional
import json

class Database:
    def __init__(self):
        self.pool: Optional[asyncpg.Pool] = None
    
    async def init_pool(self, database_url: str, min_size: int = 10, max_size: int = 20):
        """Initialize the connection pool"""
        try:
            self.pool = await asyncpg.create_pool(
                database_url,
                min_size=min_size,
                max_size=max_size,
                command_timeout=60
            )
            logger.info(f"Database pool initialized with {min_size}-{max_size} connections")
        except Exception as e:
            logger.error(f"Failed to initialize database pool: {e}")
            raise
    
    async def close(self):
        """Close the connection pool"""
        if self.pool:
            await self.pool.close()
            logger.info("Database pool closed")
    
    async def fetch_one(self, query: str, *args):
        """Fetch a single row"""
        async with self.pool.acquire() as conn:
            return await conn.fetchrow(query, *args)
    
    async def fetch_all(self, query: str, *args):
        """Fetch all rows"""
        async with self.pool.acquire() as conn:
            return await conn.fetch(query, *args)
    
    async def execute(self, query: str, *args):
        """Execute a query"""
        async with self.pool.acquire() as conn:
            return await conn.execute(query, *args)
    
    async def fetch_val(self, query: str, *args):
        """Fetch a single value"""
        async with self.pool.acquire() as conn:
            return await conn.fetchval(query, *args)
    
    async def transaction(self):
        """Get a transaction context"""
        conn = await self.pool.acquire()
        return conn.transaction(), conn
    
    async def release_connection(self, conn):
        """Release a connection back to the pool"""
        await self.pool.release(conn)

# Global database instance
db = Database()

async def init_db(app):
    """Initialize database for the Sanic app"""
    database_url = app.config.get("DATABASE_URL")
    pool_size = app.config.get("DB_POOL_SIZE", 20)
    max_overflow = app.config.get("DB_MAX_OVERFLOW", 30)
    
    await db.init_pool(database_url, min_size=pool_size//2, max_size=pool_size + max_overflow)
    app.ctx.db = db