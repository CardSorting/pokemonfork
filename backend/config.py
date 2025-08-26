import os
from pydantic import BaseSettings
from typing import Optional

class Config(BaseSettings):
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "")
    DB_POOL_SIZE: int = int(os.getenv("DB_POOL_SIZE", "20"))
    DB_MAX_OVERFLOW: int = int(os.getenv("DB_MAX_OVERFLOW", "30"))
    
    # Redis (for caching and queues)
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379")
    
    # API Keys
    REPLICATE_API_TOKEN: REDACTED_SECRET = os.getenv("REPLICATE_API_TOKEN")
    GOOGLE_AI_API_KEY: REDACTED_SECRET = os.getenv("GOOGLE_AI_API_KEY")
    
    # PayPal
    PAYPAL_CLIENT_ID: REDACTED_SECRET = os.getenv("PAYPAL_CLIENT_ID")
    PAYPAL_CLIENT_SECRET: REDACTED_SECRET = os.getenv("PAYPAL_CLIENT_SECRET")
    PAYPAL_BASE_URL: str = os.getenv("PAYPAL_BASE_URL", "https://api-m.sandbox.paypal.com")
    
    # NextJS
    NEXTJS_URL: str = os.getenv("NEXTJS_URL", "http://localhost:3000")
    
    # Auth
    NEXTAUTH_SECRET: str = os.getenv("NEXTAUTH_SECRET", "")
    
    # Costs
    BOOSTER_COST_CREDITS: int = int(os.getenv("BOOSTER_COST_CREDITS", "25"))
    AI_GENERATION_COST_CREDITS: int = int(os.getenv("AI_GENERATION_COST_CREDITS", "50"))
    
    # Performance
    ENABLE_QUERY_LOGGING: bool = os.getenv("ENABLE_QUERY_LOGGING", "false").lower() == "true"
    
    class Config:
        env_file = ".env"