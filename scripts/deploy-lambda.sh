#!/bin/bash
# Deploy Lambda Functions

set -e

REGION=${1:-us-east-1}
LAMBDA_ROLE_ARN=${2}
S3_BUCKET=${3:-interview-buddy-lambda-deployments}

if [ -z "$LAMBDA_ROLE_ARN" ]; then
  echo "Usage: ./deploy-lambda.sh <region> <lambda-role-arn> [s3-bucket]"
  echo "Example: ./deploy-lambda.sh us-east-1 arn:aws:iam::123456789:role/lambda-role"
  exit 1
fi

ROOT_DIR=$(pwd)

# Trap to restore package.json if script fails
cleanup() {
  if [ -f "$ROOT_DIR/backend/package.json.bak" ]; then
    mv "$ROOT_DIR/backend/package.json.bak" "$ROOT_DIR/backend/package.json"
    echo "Restored backend/package.json"
  fi
}
trap cleanup EXIT

# Temporarily rename backend/package.json to avoid workspace hoisting
if [ -f "$ROOT_DIR/backend/package.json" ]; then
  mv "$ROOT_DIR/backend/package.json" "$ROOT_DIR/backend/package.json.bak"
  echo "Temporarily renamed backend/package.json to disable workspaces"
fi

# Create S3 bucket for deployments if it doesn't exist
echo "Checking S3 bucket $S3_BUCKET..."
if ! aws s3api head-bucket --bucket $S3_BUCKET --region $REGION 2>/dev/null; then
  echo "Creating S3 bucket $S3_BUCKET..."
  if [ "$REGION" == "us-east-1" ]; then
    aws s3 mb s3://$S3_BUCKET --region $REGION
  else
    aws s3 mb s3://$S3_BUCKET --region $REGION --create-bucket-configuration LocationConstraint=$REGION
  fi
fi

LAMBDAS=("analyze-resume" "analyze-url" "generate-questions" "get-questions")

for LAMBDA in "${LAMBDAS[@]}"; do
  echo "----------------------------------------------------------------"
  echo "Deploying $LAMBDA..."
  
  TARGET_DIR="backend/lambda/$LAMBDA"
  if [ ! -d "$TARGET_DIR" ]; then
    echo "Error: Directory $TARGET_DIR does not exist."
    continue
  fi

  pushd $TARGET_DIR > /dev/null
  
  # Install dependencies
  echo "Installing dependencies..."
  npm install --production
  
  # Copy shared directory
  echo "Copying shared directory..."
  cp -r $ROOT_DIR/backend/shared .
  
  # Create deployment package
  echo "Zipping..."
  zip -r -q function.zip . -x node_modules/.bin/\*
  
  # Cleanup shared directory
  rm -rf shared
  
  # Upload to S3
  echo "Uploading to S3..."
  aws s3 cp function.zip s3://$S3_BUCKET/$LAMBDA.zip --region $REGION
  
  # Create/update Lambda function
  FUNCTION_NAME="interview-buddy-$LAMBDA"
  FUNCTION_EXISTS=$(aws lambda get-function --function-name $FUNCTION_NAME --region $REGION 2>/dev/null || echo "")
  
  if [ -z "$FUNCTION_EXISTS" ]; then
    echo "Creating Lambda function: $FUNCTION_NAME"
    aws lambda create-function \
      --function-name $FUNCTION_NAME \
      --runtime nodejs18.x \
      --role $LAMBDA_ROLE_ARN \
      --handler index.handler \
      --code S3Bucket=$S3_BUCKET,S3Key=$LAMBDA.zip \
      --timeout 60 \
      --memory-size 512 \
      --region $REGION \
      --environment Variables="{}"
  else
    echo "Updating Lambda function code: $FUNCTION_NAME"
    aws lambda update-function-code \
      --function-name $FUNCTION_NAME \
      --s3-bucket $S3_BUCKET \
      --s3-key $LAMBDA.zip \
      --region $REGION > /dev/null
      
    echo "Waiting for update to complete..."
    aws lambda wait function-updated --function-name $FUNCTION_NAME --region $REGION
  fi
  
  rm function.zip
  popd > /dev/null
done

echo "----------------------------------------------------------------"
echo "Lambda functions deployed successfully!"
echo "NOTE: You must manually update environment variables for each function (DB credentials, Cognito ID, etc.) or use the AWS Console."
