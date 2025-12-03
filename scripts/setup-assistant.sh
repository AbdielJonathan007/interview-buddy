#!/bin/bash
# Setup guide - Interactive setup assistant

set -e

echo "==================================================="
echo "Interview Buddy - AWS Setup Assistant"
echo "==================================================="
echo ""

# Check prerequisites
echo "Checking prerequisites..."
command -v aws &> /dev/null || { echo "AWS CLI not found. Install: https://aws.amazon.com/cli/"; exit 1; }
command -v node &> /dev/null || { echo "Node.js not found. Install: https://nodejs.org/"; exit 1; }
command -v npm &> /dev/null || { echo "npm not found. Install with Node.js"; exit 1; }

echo "✓ All prerequisites installed"
echo ""

# Get AWS account info
echo "Getting AWS account information..."
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
REGION=$(aws configure get region)

echo "Account ID: $ACCOUNT_ID"
echo "Region: $REGION"
echo ""

# Create S3 bucket for Lambda deployments
LAMBDA_BUCKET="interview-buddy-lambda-deployments-$ACCOUNT_ID"
echo "Creating S3 bucket: $LAMBDA_BUCKET"
if aws s3api head-bucket --bucket $LAMBDA_BUCKET --region $REGION 2>/dev/null; then
  echo "✓ Bucket already exists"
else
  aws s3 mb s3://$LAMBDA_BUCKET --region $REGION
  echo "✓ Bucket created"
fi

echo ""
echo "=== NEXT STEPS ==="
echo ""
echo "1. Create Cognito User Pool:"
echo "   - Visit: https://console.aws.amazon.com/cognito"
echo "   - Create user pool with Email + Username"
echo "   - Add Google OAuth provider"
echo "   - Note the User Pool ID and Client ID"
echo ""
echo "2. Create RDS Database:"
echo "   - Visit: https://console.aws.amazon.com/rds"
echo "   - Create PostgreSQL database"
echo "   - Use db.t3.micro for free tier"
echo ""
echo "3. Create IAM Role for Lambda:"
echo "   - Visit: https://console.aws.amazon.com/iam"
echo "   - Create role for Lambda service"
echo "   - Attach: Bedrock, RDS, S3, CloudWatch, Textract policies"
echo ""
echo "4. Deploy infrastructure:"
echo "   ./scripts/deploy-cloudformation.sh interview-buddy-dev dev <password> <callback-url> <google-id> <google-secret>"
echo ""
echo "5. Deploy Lambda functions:"
echo "   ./scripts/deploy-lambda.sh $REGION <lambda-role-arn> $LAMBDA_BUCKET"
echo ""
echo "6. Build and deploy frontend:"
echo "   ./scripts/deploy-frontend.sh <s3-bucket> $REGION"
echo ""
