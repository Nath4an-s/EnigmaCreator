#!/bin/bash

# Supabase Database Restore Script with IPv6/IPv4 Fallback

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

print_status() {
  echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
  echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
  echo -e "${RED}[ERROR]${NC} $1"
}

# Check for required files
DUMP_DIR="./supabase_dump"
for file in roles.sql schema.sql data.sql; do
  if [ ! -f "$DUMP_DIR/$file" ]; then
    print_error "Missing $file in $DUMP_DIR"
    exit 1
  fi
done

# Prompt for password
echo "Enter your Supabase DB password:"
read -s DB_PASSWORD

# Connection strings (replace [YOUR-PASSWORD] with the entered password)
IPV6_CONN="postgresql://postgres:${DB_PASSWORD}@db.pjphydezynmycwedkpqm.supabase.co:5432/postgres"
IPV4_CONN="postgresql://postgres.pjphydezynmycwedkpqm:${DB_PASSWORD}@aws-0-eu-west-3.pooler.supabase.com:5432/postgres"

# Test IPv6 connection
print_status "Testing IPv6 connection..."
if psql "$IPV6_CONN" -c '\q' 2>/dev/null; then
  DB_CONN="$IPV6_CONN"
  print_status "IPv6 connection successful."
else
  print_warning "IPv6 connection failed, trying IPv4..."
  if psql "$IPV4_CONN" -c '\q' 2>/dev/null; then
    DB_CONN="$IPV4_CONN"
    print_status "IPv4 connection successful."
  else
    print_error "Both IPv6 and IPv4 connections failed. Check your credentials and network."
    exit 1
  fi
fi

print_status "Restoring roles..."
psql "$DB_CONN" -f "$DUMP_DIR/roles.sql"

print_status "Restoring schema..."
psql "$DB_CONN" -f "$DUMP_DIR/schema.sql"

print_status "Restoring data..."
psql "$DB_CONN" -f "$DUMP_DIR/data.sql"

print_status "Restore process completed!"

# Deploy all Edge Functions
FUNCTIONS_DIR="./supabase/functions"
if [ -d "$FUNCTIONS_DIR" ]; then
  print_status "Deploying all Edge Functions..."
  for fn_dir in "$FUNCTIONS_DIR"/*/; do
    fn_name=$(basename "$fn_dir")
    if [ -f "$fn_dir/index.ts" ] || [ -f "$fn_dir/index.js" ]; then
      print_status "Deploying Edge Function: $fn_name"
      supabase functions deploy "$fn_name"
    else
      print_warning "No index.ts or index.js found in $fn_dir, skipping."
    fi
  done
  print_status "Edge Functions deployment completed!"
else
  print_warning "No Edge Functions directory found at $FUNCTIONS_DIR"
fi
