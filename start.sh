#!/usr/bin/env bash

# Make sure node is in the PATH, especially important for Homebrew installations on Mac
export PATH="/opt/homebrew/bin:$PATH"

echo "🚗 Starting the SwiftRentals Platform..."

# 1. Start the backend in the background
echo "🟢 Starting the Node.js backend..."
cd backend-node || exit
node server.js &
BACKEND_PID=$!

# 2. Give the database and server a few seconds to spin up completely
echo "⏳ Waiting for the MongoDB memory server to initialize (5s)..."
sleep 5

# 3. Seed the database with our cars and users
echo "🌱 Seeding the database..."
node seed.js

# 4. Start the frontend
echo "🔵 Starting the Next.js frontend..."
cd ../frontend || exit
npm run dev

# 5. Clean up backend if the script is stopped
trap "kill $BACKEND_PID" EXIT INT TERM
