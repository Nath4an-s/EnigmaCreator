#!/bin/bash

# Supabase Database Dump Script
# This script dumps the schema, roles, and data from a Supabase cloud instance

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if password file exists
PASSWORD_FILE=".db_password"
if [ ! -f "$PASSWORD_FILE" ]; then
    print_error "Password file '$PASSWORD_FILE' not found in the current directory"
    print_warning "Create a file named '$PASSWORD_FILE' containing only your database password"
    print_warning "Example: echo 'your_password_here' > $PASSWORD_FILE"
    exit 1
fi

# Read password from file
print_status "Reading database password from $PASSWORD_FILE..."
DB_PASSWORD=$(cat "$PASSWORD_FILE" | tr -d '\n')

# Check if password is not empty
if [ -z "$DB_PASSWORD" ]; then
    print_error "Password file '$PASSWORD_FILE' is empty"
    print_warning "Make sure the file contains your database password"
    exit 1
fi

# Database connection URL
DB_URL="postgresql://postgres.edheaoeaitqehfbdzcky:$DB_PASSWORD@aws-0-eu-west-3.pooler.supabase.com:5432/postgres"

# Create output directory if it doesn't exist
OUTPUT_DIR="./supabase_dump"
mkdir -p "$OUTPUT_DIR"
print_status "Created output directory: $OUTPUT_DIR"

# Check if supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    print_error "Supabase CLI is not installed"
    print_warning "Install it with: npm install -g supabase"
    exit 1
fi

print_status "Starting Supabase database dump..."

# Dump schema
print_status "Dumping database schema..."
supabase db dump --db-url "$DB_URL" -f "$OUTPUT_DIR/schema.sql"
if [ $? -eq 0 ]; then
    print_status "Schema dump completed: $OUTPUT_DIR/schema.sql"
else
    print_error "Schema dump failed"
    exit 1
fi

# Dump roles
print_status "Dumping database roles..."
supabase db dump --db-url "$DB_URL" -f "$OUTPUT_DIR/roles.sql" --role-only
if [ $? -eq 0 ]; then
    print_status "Roles dump completed: $OUTPUT_DIR/roles.sql"
else
    print_error "Roles dump failed"
    exit 1
fi

# Dump data
print_status "Dumping database data..."
supabase db dump --db-url "$DB_URL" -f "$OUTPUT_DIR/data.sql" --use-copy --data-only
if [ $? -eq 0 ]; then
    print_status "Data dump completed: $OUTPUT_DIR/data.sql"
else
    print_error "Data dump failed"
    exit 1
fi

print_status "All dumps completed successfully!"
print_status "Files created:"
echo "  - $OUTPUT_DIR/schema.sql (database schema)"
echo "  - $OUTPUT_DIR/roles.sql (database roles)"
echo "  - $OUTPUT_DIR/data.sql (database data)"

# Optional: Create a timestamp for the dump
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
print_status "Timestamp: $TIMESTAMP"

# Optional: Compress the dump files
read -p "Would you like to compress the dump files into a tar.gz archive? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    ARCHIVE_NAME="supabase_dump_$TIMESTAMP.tar.gz"
    tar -czf "$ARCHIVE_NAME" -C "$OUTPUT_DIR" .
    print_status "Archive created: $ARCHIVE_NAME"
fi

print_status "Dump process completed!"
