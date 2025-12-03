#!/bin/bash
set -e

# Configuration
REGION=${1:-us-east-1}
PROJECT_NAME="interview-buddy"
STAGE_NAME="prod"
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

echo "Deploying API Gateway for $PROJECT_NAME in $REGION..."

# 1. Create REST API
echo "Creating REST API..."
API_ID=$(aws apigateway create-rest-api \
    --name "${PROJECT_NAME}-api" \
    --region $REGION \
    --query 'id' --output text)
echo "API ID: $API_ID"

ROOT_ID=$(aws apigateway get-resources --rest-api-id $API_ID --region $REGION --query 'items[?path==`/`].id' --output text)

# Helper function to create resource and method
create_resource_method() {
    local PATH_PART=$1
    local METHOD=$2
    local LAMBDA_NAME="interview-buddy-$3"
    
    echo "Configuring /$PATH_PART [$METHOD] -> $LAMBDA_NAME..."

    # Create Resource
    RESOURCE_ID=$(aws apigateway create-resource \
        --rest-api-id $API_ID \
        --parent-id $ROOT_ID \
        --path-part $PATH_PART \
        --region $REGION \
        --query 'id' --output text)

    # Create Method
    aws apigateway put-method \
        --rest-api-id $API_ID \
        --resource-id $RESOURCE_ID \
        --http-method $METHOD \
        --authorization-type "NONE" \
        --region $REGION

    # Create Integration
    LAMBDA_ARN="arn:aws:lambda:$REGION:$ACCOUNT_ID:function:$LAMBDA_NAME"
    aws apigateway put-integration \
        --rest-api-id $API_ID \
        --resource-id $RESOURCE_ID \
        --http-method $METHOD \
        --type AWS_PROXY \
        --integration-http-method POST \
        --uri "arn:aws:apigateway:$REGION:lambda:path/2015-03-31/functions/$LAMBDA_ARN/invocations" \
        --region $REGION

    # Add Permission for API Gateway to invoke Lambda
    aws lambda add-permission \
        --function-name $LAMBDA_NAME \
        --statement-id "apigateway-${API_ID}-${RANDOM_ID}" \
        --action lambda:InvokeFunction \
        --principal apigateway.amazonaws.com \
        --source-arn "arn:aws:execute-api:$REGION:$ACCOUNT_ID:$API_ID/*/$METHOD/$PATH_PART" \
        --region $REGION 2>/dev/null || echo "Permission already exists"

    # Enable CORS (Mock integration for OPTIONS)
    aws apigateway put-method \
        --rest-api-id $API_ID \
        --resource-id $RESOURCE_ID \
        --http-method OPTIONS \
        --authorization-type NONE \
        --region $REGION

    aws apigateway put-integration \
        --rest-api-id $API_ID \
        --resource-id $RESOURCE_ID \
        --http-method OPTIONS \
        --type MOCK \
        --request-templates '{"application/json":"{\"statusCode\": 200}"}' \
        --region $REGION

    aws apigateway put-method-response \
        --rest-api-id $API_ID \
        --resource-id $RESOURCE_ID \
        --http-method OPTIONS \
        --status-code 200 \
        --response-models '{"application/json": "Empty"}' \
        --response-parameters '{"method.response.header.Access-Control-Allow-Headers": true, "method.response.header.Access-Control-Allow-Methods": true, "method.response.header.Access-Control-Allow-Origin": true}' \
        --region $REGION

    aws apigateway put-integration-response \
        --rest-api-id $API_ID \
        --resource-id $RESOURCE_ID \
        --http-method OPTIONS \
        --status-code 200 \
        --response-templates '{"application/json": ""}' \
        --response-parameters '{"method.response.header.Access-Control-Allow-Headers": "'"'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token'"'", "method.response.header.Access-Control-Allow-Methods": "'"'GET,POST,OPTIONS'"'", "method.response.header.Access-Control-Allow-Origin": "'"'*'"'"}' \
        --region $REGION
}

# Create Endpoints
create_resource_method "analyze-resume" "POST" "analyze-resume"
create_resource_method "analyze-url" "POST" "analyze-url"
create_resource_method "generate-questions" "POST" "generate-questions"
create_resource_method "questions" "GET" "get-questions"

# Deploy API
echo "Deploying API to stage '$STAGE_NAME'..."
aws apigateway create-deployment \
    --rest-api-id $API_ID \
    --stage-name $STAGE_NAME \
    --region $REGION

INVOKE_URL="https://$API_ID.execute-api.$REGION.amazonaws.com/$STAGE_NAME"
echo "API Gateway Deployed: $INVOKE_URL"

# Save to file
echo "{\"ApiId\": \"$API_ID\", \"InvokeUrl\": \"$INVOKE_URL\"}" > api-gateway-outputs.json
