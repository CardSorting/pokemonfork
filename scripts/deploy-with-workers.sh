#!/bin/bash

# Deploy to Fly.io with Redis Workers
# This script ensures the Redis workers are properly configured and deployed

echo "🚀 Deploying to Fly.io with Redis Workers..."

# Check if flyctl is installed
if ! command -v flyctl &> /dev/null; then
    echo "❌ flyctl is not installed. Please install it first:"
    echo "   curl -L https://fly.io/install.sh | sh"
    exit 1
fi

# Check if we're logged in to Fly.io
if ! flyctl auth whoami &> /dev/null; then
    echo "❌ Not logged in to Fly.io. Please run: flyctl auth login"
    exit 1
fi

echo "✅ Fly.io CLI ready"

# Check if Redis URL is already configured
echo "🔍 Checking for Redis configuration..."
REDIS_CONFIGURED=$(flyctl secrets list 2>/dev/null | grep -c "REDIS_URL" || echo "0")

if [ "$REDIS_CONFIGURED" -eq "0" ]; then
    echo "⚠️  REDIS_URL secret not found."
    echo ""
    echo "📝 To set up Upstash Redis on Fly.io:"
    echo "   1. Create a new Upstash Redis database:"
    echo "      flyctl redis create"
    echo ""
    echo "   2. Attach it to your app (this automatically sets REDIS_URL):"
    echo "      flyctl redis attach <database-name>"
    echo ""
    echo "   Or if you already have a Redis database, attach it:"
    echo "      flyctl redis attach <database-name>"
    echo ""
    echo "   Or set REDIS_URL manually:"
    echo "      flyctl secrets set REDIS_URL='redis://default:<password>@fly-<database-name>.upstash.io'"
    echo ""
    read -p "Press enter after you've configured Redis, or Ctrl+C to cancel..."
    
    # Verify it's now set
    REDIS_CONFIGURED=$(flyctl secrets list 2>/dev/null | grep -c "REDIS_URL" || echo "0")
    if [ "$REDIS_CONFIGURED" -eq "0" ]; then
        echo "❌ REDIS_URL still not configured. Please set it up before deploying."
        exit 1
    fi
fi

echo "✅ Redis configuration found"

# Set worker port environment variable
echo "🔧 Setting worker configuration..."
flyctl secrets set WORKER_PORT="3001"

# Deploy the application
echo "🚀 Deploying application..."
flyctl deploy

# Check deployment status
echo "📊 Checking deployment status..."
flyctl status

# Show machine information
echo "🖥️  Machine information:"
flyctl machines list

echo ""
echo "🎉 Deployment complete!"
echo ""
echo "📋 What was deployed:"
echo "   ✅ Main application (app process)"
echo "   ✅ Redis workers (workers process)"
echo "   ✅ Health check endpoint on port 3001"
echo "   ✅ Redis connection configured"
echo ""
echo "🔍 To monitor workers:"
echo "   flyctl logs --app pokecardmaker-net --process workers"
echo ""
echo "🏥 Health check:"
echo "   curl https://pokecardmaker-net.fly.dev:3001/health"
echo ""
echo "📊 Queue monitoring:"
echo "   Use the queue statistics API endpoint"
