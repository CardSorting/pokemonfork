#!/bin/bash

# Production startup script for Pokemon Sanic Backend

set -e

echo "🚀 Starting Pokemon Sanic Backend..."

# Check if .env exists
if [ ! -f .env ]; then
    echo "❌ .env file not found. Please copy .env.example to .env and configure."
    exit 1
fi

# Load environment variables
source .env

# Check required environment variables
required_vars=("DATABASE_URL" "NEXTJS_URL")
for var in "${required_vars[@]}"; do
    if [ -z "${!var}" ]; then
        echo "❌ Required environment variable $var is not set"
        exit 1
    fi
done

# Install dependencies if needed
if [ ! -d "venv" ]; then
    echo "📦 Creating virtual environment..."
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
else
    source venv/bin/activate
fi

# Create logs directory
mkdir -p logs

# Run database connectivity test
echo "🔍 Testing database connectivity..."
python -c "
import asyncio
import asyncpg
import os
from dotenv import load_dotenv

load_dotenv()

async def test_db():
    try:
        conn = await asyncpg.connect(os.getenv('DATABASE_URL'))
        await conn.fetchval('SELECT 1')
        await conn.close()
        print('✅ Database connection successful')
        return True
    except Exception as e:
        print(f'❌ Database connection failed: {e}')
        return False

result = asyncio.run(test_db())
exit(0 if result else 1)
"

if [ $? -ne 0 ]; then
    echo "❌ Database connectivity test failed"
    exit 1
fi

echo "✅ Pre-flight checks passed"
echo "🌟 Starting Sanic server..."

# Start the server
python app.py