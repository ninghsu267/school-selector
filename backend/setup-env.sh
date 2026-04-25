#!/bin/bash

# Script to set Vercel environment variables
# Usage: ./setup-env.sh <DATABASE_URL>

if [ -z "$1" ]; then
  echo "Usage: ./setup-env.sh <DATABASE_URL>"
  echo "Example: ./setup-env.sh 'postgresql://postgres.xxx:password@host:6543/postgres'"
  exit 1
fi

DATABASE_URL="$1"
JWT_SECRET="5MIZkZFUIjEDf7/I7PUqIxX4D9NqGecetmpgZw+rpnM="
JWT_REFRESH_SECRET="A0j8VUXJMf0UwLezf7b4mBCbq/KGclzh41FYuXg745g="
FRONTEND_URL="https://school-selector.vercel.app"

echo "Setting environment variables for Vercel project..."

vercel env add DATABASE_URL production <<< "$DATABASE_URL"
vercel env add JWT_SECRET production <<< "$JWT_SECRET"
vercel env add JWT_REFRESH_SECRET production <<< "$JWT_REFRESH_SECRET"
vercel env add FRONTEND_URL production <<< "$FRONTEND_URL"
vercel env add NODE_ENV production <<< "production"

echo "✓ Environment variables set!"
echo ""
echo "Next steps:"
echo "1. Redeploy backend: vercel --prod"
echo "2. Deploy frontend: cd .. && vercel --prod"
