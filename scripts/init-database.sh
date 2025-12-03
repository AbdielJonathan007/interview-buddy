#!/bin/bash
# Initialize RDS PostgreSQL Database

set -e

DB_HOST=${1:-your-rds-endpoint.region.rds.amazonaws.com}
DB_USER=${2:-postgres}
DB_PASSWORD=${3}
DB_NAME=${4:-interview_buddy}

if [ -z "$DB_PASSWORD" ]; then
  echo "Usage: ./init-database.sh <db-host> <db-user> <db-password> [db-name]"
  exit 1
fi

echo "Connecting to database at $DB_HOST..."
export PGPASSWORD=$DB_PASSWORD

# Create database if it doesn't exist
psql -h $DB_HOST -U $DB_USER -tc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1 || \
  psql -h $DB_HOST -U $DB_USER -c "CREATE DATABASE $DB_NAME;"

# Run schema initialization
psql -h $DB_HOST -U $DB_USER -d $DB_NAME -f database/schema.sql

echo "Database initialized successfully!"
