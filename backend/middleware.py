from sanic import Request
from sanic.response import json as sanic_json
from loguru import logger
import time
import httpx
import json
from typing import Optional

def setup_middleware(app):
    """Setup all middleware for the Sanic app"""
    
    @app.middleware("request")
    async def add_cors_headers(request):
        """Add CORS headers"""
        pass
    
    @app.middleware("response")
    async def add_response_headers(request, response):
        """Add response headers including CORS"""
        response.headers["Access-Control-Allow-Origin"] = request.app.config.get("NEXTJS_URL", "*")
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
        response.headers["Access-Control-Allow-Credentials"] = "true"
        
        # Add performance headers
        if hasattr(request.ctx, 'start_time'):
            duration = time.time() - request.ctx.start_time
            response.headers["X-Response-Time"] = f"{duration:.3f}s"
    
    @app.middleware("request")
    async def log_request(request):
        """Log incoming requests and track timing"""
        request.ctx.start_time = time.time()
        logger.info(f"{request.method} {request.path} - {request.ip}")
    
    @app.middleware("response")
    async def log_response(request, response):
        """Log response information"""
        if hasattr(request.ctx, 'start_time'):
            duration = time.time() - request.ctx.start_time
            logger.info(f"{request.method} {request.path} - {response.status} ({duration:.3f}s)")

async def authenticate_user(request: Request) -> Optional[dict]:
    """
    Authenticate user by validating NextAuth session
    Returns user info if authenticated, None otherwise
    """
    try:
        # Get session cookie or authorization header
        auth_header = request.headers.get("Authorization")
        session_token = None
        
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header[7:]
        else:
            # Try to get from cookies
            cookies = request.headers.get("Cookie", "")
            for cookie in cookies.split(";"):
                if "next-auth.session-token" in cookie:
                    session_token = cookie.split("=")[1].strip()
                    break
        
        if not session_token:
            return None
        
        # Validate session with NextJS
        nextjs_url = request.app.config.get("NEXTJS_URL")
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{nextjs_url}/api/auth/session",
                cookies={"next-auth.session-token": session_token},
                timeout=5.0
            )
            
            if response.status_code == 200:
                session_data = response.json()
                if session_data.get("user"):
                    return session_data["user"]
        
        return None
        
    except Exception as e:
        logger.error(f"Authentication error: {e}")
        return None

def require_auth(func):
    """Decorator to require authentication for routes"""
    async def wrapper(request, *args, **kwargs):
        user = await authenticate_user(request)
        if not user:
            return sanic_json({"error": "Unauthorized"}, status=401)
        
        request.ctx.user = user
        return await func(request, *args, **kwargs)
    
    return wrapper