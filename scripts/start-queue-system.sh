#!/bin/bash

# Start Queue System for Image Processing
# This script starts the Next.js app and the BullMQ workers

echo "🚀 Starting Image Processing Queue System..."

# Check if Redis is accessible
echo "📡 Checking Redis connection..."
if ! redis-cli -u "$REDIS_URL" ping > /dev/null 2>&1; then
    echo "❌ Redis connection failed. Please check your REDIS_URL environment variable."
    echo "   Current REDIS_URL: $REDIS_URL"
    exit 1
fi
echo "✅ Redis connection successful"

# Check required environment variables
echo "🔍 Checking environment variables..."
if [ -z "$GEMINI_API_KEY" ]; then
    echo "❌ GEMINI_API_KEY is not set"
    exit 1
fi

if [ -z "$GOOGLE_GENAI_API_KEY" ]; then
    echo "❌ GOOGLE_GENAI_API_KEY is not set"
    exit 1
fi

echo "✅ Environment variables configured"

# Start the Next.js application in the background
echo "🌐 Starting Next.js application..."
npm run dev &
NEXT_PID=$!

# Wait a moment for Next.js to start
sleep 5

# Start the workers
echo "👷 Starting BullMQ workers..."
npm run workers:image:dev &
WORKER_PID=$!

echo "✅ Queue system started successfully!"
echo "📱 Next.js app: http://localhost:3000"
echo "👷 Workers: Processing image generation and editing jobs"
echo ""
echo "Press Ctrl+C to stop all services"

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "🛑 Shutting down services..."
    kill $NEXT_PID 2>/dev/null
    kill $WORKER_PID 2>/dev/null
    echo "✅ All services stopped"
    exit 0
}

# Set up signal handlers
trap cleanup SIGINT SIGTERM

# Wait for processes
wait
