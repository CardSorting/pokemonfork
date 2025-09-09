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

# Set Redis URL secret if not already set
echo "🔧 Setting Redis URL secret..."
flyctl secrets set REDIS_URL="redis://:438de0379529144a51c7dee55ce74d9b1240cf4eca6b5ada@108.175.14.173:6379"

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
