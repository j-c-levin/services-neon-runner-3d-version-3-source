#!/bin/bash

# Function to handle cleanup on exit
cleanup() {
    echo "Shutting down servers..."
    kill $SERVER_PID 2>/dev/null
    kill $VITE_PID 2>/dev/null
    exit
}

# Trap signals to cleanup
trap cleanup SIGTERM SIGINT

# Start Express server in background
echo "Starting Express API server on port ${PORT:-3001}..."
cd /app/server
npm run dev &
SERVER_PID=$!

# Wait a moment for server to start
sleep 2

# Start Vite dev server in foreground
echo "Starting Vite dev server on port 3000..."
cd /app
npm run dev &
VITE_PID=$!

# Wait for both processes
wait $SERVER_PID $VITE_PID

