from sanic import Sanic
from sanic.response import json as sanic_json
from sanic_ext import Extend
import os
from dotenv import load_dotenv

from config import Config
from database import init_db
from routes import register_routes
from middleware import setup_middleware

# Load environment variables
load_dotenv()

app = Sanic("PokemonBackend")
Extend(app)

# Load configuration
config = Config()
app.config.update(config.dict())

@app.before_server_start
async def setup_db(app, loop):
    """Initialize database connection pool"""
    await init_db(app)

@app.after_server_stop
async def cleanup_db(app, loop):
    """Clean up database connections"""
    if hasattr(app.ctx, 'db_pool'):
        await app.ctx.db_pool.close()

# Setup middleware
setup_middleware(app)

# Register routes
register_routes(app)

@app.get("/")
async def health_check(request):
    return sanic_json({"status": "healthy", "service": "pokemon-backend"})

@app.get("/health")
async def detailed_health(request):
    return sanic_json({
        "status": "healthy",
        "service": "pokemon-backend", 
        "database": "connected" if hasattr(request.app.ctx, 'db_pool') else "disconnected"
    })

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.getenv("PORT", 8000)),
        debug=os.getenv("DEBUG", "false").lower() == "true",
        auto_reload=os.getenv("AUTO_RELOAD", "false").lower() == "true"
    )