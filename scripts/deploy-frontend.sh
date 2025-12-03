#!/bin/bash
# Deploy Frontend to S3

set -e

BUCKET_NAME=${1:-interview-buddy-frontend}
REGION=${2:-us-east-1}

echo "Building frontend..."
cd frontend
npm install
npm run build

echo "Uploading to S3 bucket: $BUCKET_NAME"
aws s3 sync dist/ s3://$BUCKET_NAME --region $REGION --delete

echo "Frontend deployed successfully!"
echo "Visit: https://$BUCKET_NAME.s3.amazonaws.com"
