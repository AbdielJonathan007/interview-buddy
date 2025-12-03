#!/bin/bash
# Deploy CloudFormation stack for Interview Buddy

set -e

STACK_NAME=${1:-interview-buddy-dev}
ENVIRONMENT=${2:-dev}
DB_PASSWORD=${3}
COGNITO_CALLBACK_URL=${4}
GOOGLE_CLIENT_ID=${5}
GOOGLE_CLIENT_SECRET=${6}

if [ -z "$DB_PASSWORD" ] || [ -z "$COGNITO_CALLBACK_URL" ] || [ -z "$GOOGLE_CLIENT_ID" ]; then
  echo "Usage: ./deploy-cloudformation.sh <stack-name> <environment> <db-password> <callback-url> <google-client-id> <google-client-secret>"
  echo "Example: ./deploy-cloudformation.sh interview-buddy-dev dev MyPassword123! https://yourdomain.com your-google-id your-google-secret"
  exit 1
fi

echo "Deploying CloudFormation stack: $STACK_NAME"

aws cloudformation deploy \
  --template-file infrastructure/cloudformation.yaml \
  --stack-name $STACK_NAME \
  --parameter-overrides \
    Environment=$ENVIRONMENT \
    DBPassword=$DB_PASSWORD \
    CognitoCallbackURL=$COGNITO_CALLBACK_URL \
    GoogleClientId=$GOOGLE_CLIENT_ID \
    GoogleClientSecret=$GOOGLE_CLIENT_SECRET \
  --capabilities CAPABILITY_NAMED_IAM \
  --region us-east-1

echo "Stack deployment complete!"
echo ""
echo "Getting stack outputs..."
aws cloudformation describe-stacks \
  --stack-name $STACK_NAME \
  --query 'Stacks[0].Outputs' \
  --region us-east-1
