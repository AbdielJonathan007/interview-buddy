#!/bin/bash
set -e

# Configuration
REGION=${1:-us-east-1}
PROJECT_NAME="interview-buddy"
RANDOM_ID=$(openssl rand -hex 4)

echo "Setting up infrastructure for $PROJECT_NAME in $REGION..."

# 1. Create Cognito User Pool
echo "Creating Cognito User Pool..."
USER_POOL_ID=$(aws cognito-idp create-user-pool \
    --pool-name ${PROJECT_NAME}-user-pool \
    --auto-verified-attributes email \
    --policies '{"PasswordPolicy":{"MinimumLength":8,"RequireUppercase":true,"RequireLowercase":true,"RequireNumbers":true,"RequireSymbols":true}}' \
    --region $REGION \
    --query 'UserPool.Id' \
    --output text)

echo "User Pool ID: $USER_POOL_ID"

# Create App Client
echo "Creating App Client..."
CLIENT_ID=$(aws cognito-idp create-user-pool-client \
    --user-pool-id $USER_POOL_ID \
    --client-name ${PROJECT_NAME}-app-client \
    --no-generate-secret \
    --explicit-auth-flows "ALLOW_USER_PASSWORD_AUTH" "ALLOW_REFRESH_TOKEN_AUTH" \
    --supported-identity-providers "COGNITO" \
    --callback-urls "http://localhost:3000" \
    --logout-urls "http://localhost:3000" \
    --allowed-o-auth-flows "code" "implicit" \
    --allowed-o-auth-scopes "email" "openid" "profile" \
    --allowed-o-auth-flows-user-pool-client \
    --region $REGION \
    --query 'UserPoolClient.ClientId' \
    --output text)

echo "App Client ID: $CLIENT_ID"

# Create Domain (Required for Hosted UI / Google Auth)
DOMAIN_PREFIX="${PROJECT_NAME}-${RANDOM_ID}"
echo "Creating Cognito Domain: $DOMAIN_PREFIX..."
aws cognito-idp create-user-pool-domain \
    --domain $DOMAIN_PREFIX \
    --user-pool-id $USER_POOL_ID \
    --region $REGION

echo "Cognito Domain: https://${DOMAIN_PREFIX}.auth.${REGION}.amazoncognito.com"

# 2. Create S3 Bucket for Frontend
BUCKET_NAME="${PROJECT_NAME}-frontend-${RANDOM_ID}"
echo "Creating S3 Bucket: $BUCKET_NAME..."

if [ "$REGION" == "us-east-1" ]; then
    aws s3api create-bucket --bucket $BUCKET_NAME --region $REGION
else
    aws s3api create-bucket --bucket $BUCKET_NAME --region $REGION --create-bucket-configuration LocationConstraint=$REGION
fi

# Enable Static Website Hosting
aws s3 website s3://$BUCKET_NAME --index-document index.html --error-document index.html

# Disable Block Public Access (Required for public static site if not using CloudFront OAC, but we are using CloudFront later so we might want to keep it private, but for now let's follow the plan)
# Actually, for CloudFront + S3, it's best to keep it private and use OAC, but for simplicity in this script let's allow public read for now as per original instructions, or better yet, just set up the bucket.
# Let's stick to the plan: S3 static hosting usually implies public access unless CloudFront is strictly enforced.
# Given the requirement "Static page served by cloud storage", public access is the simplest MVP.
aws s3api put-public-access-block \
    --bucket $BUCKET_NAME \
    --public-access-block-configuration "BlockPublicAcls=false,IgnorePublicAcls=false,BlockPublicPolicy=false,RestrictPublicBuckets=false"

# Add Bucket Policy
POLICY=$(cat <<EOF
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "PublicReadGetObject",
            "Effect": "Allow",
            "Principal": "*",
            "Action": "s3:GetObject",
            "Resource": "arn:aws:s3:::${BUCKET_NAME}/*"
        }
    ]
}
EOF
)
aws s3api put-bucket-policy --bucket $BUCKET_NAME --policy "$POLICY"

echo "S3 Bucket Setup Complete: http://${BUCKET_NAME}.s3-website-${REGION}.amazonaws.com"

# 3. Create IAM Role for Lambda
ROLE_NAME="${PROJECT_NAME}-lambda-role"
echo "Creating IAM Role: $ROLE_NAME..."

TRUST_POLICY=$(cat <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "lambda.amazonaws.com"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}
EOF
)

aws iam create-role --role-name $ROLE_NAME --assume-role-policy-document "$TRUST_POLICY" 2>/dev/null || echo "Role already exists"

# Attach Policies
aws iam attach-role-policy --role-name $ROLE_NAME --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
aws iam attach-role-policy --role-name $ROLE_NAME --policy-arn arn:aws:iam::aws:policy/AmazonBedrockFullAccess
aws iam attach-role-policy --role-name $ROLE_NAME --policy-arn arn:aws:iam::aws:policy/AmazonTextractFullAccess
aws iam attach-role-policy --role-name $ROLE_NAME --policy-arn arn:aws:iam::aws:policy/AmazonRDSDataFullAccess
aws iam attach-role-policy --role-name $ROLE_NAME --policy-arn arn:aws:iam::aws:policy/AmazonS3FullAccess

ROLE_ARN=$(aws iam get-role --role-name $ROLE_NAME --query 'Role.Arn' --output text)
echo "IAM Role ARN: $ROLE_ARN"

# Save outputs to a file
cat <<EOF > infrastructure-outputs.json
{
    "Region": "$REGION",
    "UserPoolId": "$USER_POOL_ID",
    "ClientId": "$CLIENT_ID",
    "CognitoDomain": "${DOMAIN_PREFIX}.auth.${REGION}.amazoncognito.com",
    "S3BucketName": "$BUCKET_NAME",
    "S3WebsiteURL": "http://${BUCKET_NAME}.s3-website-${REGION}.amazonaws.com",
    "LambdaRoleArn": "$ROLE_ARN"
}
EOF

echo "Infrastructure setup complete! Details saved to infrastructure-outputs.json"
echo "IMPORTANT: You still need to manually configure Google OAuth in the Cognito Console and create the RDS instance."
