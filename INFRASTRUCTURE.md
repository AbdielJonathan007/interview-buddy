# Interview Buddy - AWS Infrastructure Setup Guide

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (SPA)                          │
│         React + Vite → S3 + CloudFront + ACM SSL               │
└────────────────────┬────────────────────────────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
┌───────▼────────────┐   ┌────────▼──────────┐
│  API Gateway REST  │   │ Cognito User Pool │
│  (Regional)        │   │ + OAuth Provider  │
└────────┬───────────┘   └───────────────────┘
         │
    ┌────┴────────────────┬──────────────┬──────────────┐
    │                     │              │              │
┌───▼──────┐  ┌──────────▼─┐  ┌────────▼─┐  ┌────────▼──┐
│ Lambda 1 │  │  Lambda 2  │  │ Lambda 3 │  │ Lambda 4  │
│ Analyze  │  │ Analyze    │  │Generate  │  │ Get       │
│ Resume   │  │ URL        │  │Questions │  │Questions  │
└───┬──────┘  └──────┬─────┘  └────┬─────┘  └────┬──────┘
    │                │             │             │
    └────────────────┴─────────────┴─────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
┌───────▼────────────┐   ┌────────▼──────────┐
│  RDS PostgreSQL    │   │ AWS Bedrock       │
│  Database          │   │ (Claude 3 Sonnet) │
└────────────────────┘   └───────────────────┘
```

## Prerequisites

- AWS Account with appropriate permissions
- AWS CLI v2 installed and configured
- PostgreSQL client tools (psql)
- Node.js 18+ and npm
- Git

## Step-by-Step Setup

### Step 1: Create IAM Role for Lambda

1. Go to **IAM Dashboard** → **Roles** → **Create Role**
2. Select **AWS Service** → **Lambda**
3. Attach policies:
   - `AWSLambdaFullAccess`
   - `AmazonBedrockFullAccess`
   - `AmazonTextractFullAccess`
   - `AmazonRDSDataFullAccess`
   - `CloudWatchLogsFullAccess`
   - `AmazonS3FullAccess`
4. Name it `interview-buddy-lambda-role`
5. Create and note the ARN

### Step 2: Set Up Cognito User Pool

#### 2.1 Create User Pool
1. Go to **Amazon Cognito** → **Create user pool**
2. Choose sign-in options:
   - ✅ Email
   - ✅ Username
3. Password policy: Standard (8 chars, uppercase, number, special)
4. Multi-factor authentication: Optional (skip for MVP)
5. User account recovery: Email only
6. Next

#### 2.2 Configure App Client
1. In "Hosted UI configuration":
   - Name: `interview-buddy-app`
   - Client type: **Public client**
   - Authentication flows: ✅ ALLOW_USER_PASSWORD_AUTH
2. Allowed OAuth Scopes: `email`, `openid`, `profile`
3. Allowed redirect URIs: `https://yourdomain.com`, `http://localhost:3000`
4. Create

#### 2.3 Configure Google OAuth
1. In User Pool → **App integration** → **App client settings**
2. Under "Identity providers":
   - Add Google
   - Enter Google OAuth credentials (from Google Cloud Console)
   - Client ID: Your Google OAuth Client ID
   - Client Secret: Your Google OAuth Client Secret

#### 2.4 Get Your Credentials
- User Pool ID: Found in **General settings**
- Client ID: Found in **App clients**
- Cognito Domain: Go to **App integration** → **Domain name** → Create custom domain or use hosted

### Step 3: Create RDS PostgreSQL Database

1. Go to **RDS Dashboard** → **Databases** → **Create database**
2. **Engine options**: PostgreSQL 15
3. **Deployment options**: Single DB instance
4. **DB instance identifier**: `interview-buddy-db`
5. **Master username**: `postgres`
6. **Master password**: Create strong password (save it!)
7. **Instance class**: `db.t3.micro` (free tier eligible)
8. **Storage**: 20 GB, gp3
9. **VPC**: Default VPC
10. **Public accessibility**: Yes (for initial setup, restrict later)
11. **Database name**: `interview_buddy`
12. Create

Wait for instance to be available (~5 minutes)

#### 3.1 Connect and Initialize Database

```bash
# Get your RDS endpoint from AWS Console

# Run initialization script
chmod +x scripts/init-database.sh
./scripts/init-database.sh your-rds-endpoint.region.rds.amazonaws.com postgres your-password interview_buddy
```

### Step 4: Create S3 Bucket for Frontend

1. Go to **S3** → **Create bucket**
2. Name: `interview-buddy-frontend-{random-id}`
3. Region: `us-east-1`
4. **Block all public access**: ❌ Uncheck (for static hosting)
5. Create

#### 4.1 Enable Static Website Hosting
1. Select bucket → **Properties**
2. Scroll to **Static website hosting** → **Edit**
3. Enable
4. Index document: `index.html`
5. Error document: `index.html` (for SPA routing)
6. Save

#### 4.2 Create S3 Bucket Policy
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadGetObject",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::interview-buddy-frontend-*/*"
    }
  ]
}
```

### Step 5: Create API Gateway REST API

1. Go to **API Gateway** → **Create API** → **REST API**
2. Name: `interview-buddy-api`
3. Create

#### 5.1 Create Resources and Methods

**Resource: /analyze-resume**
1. Right-click **/** → Create resource → Name: `analyze-resume`
2. Select resource → **Create method** → POST
3. **Integration type**: Lambda Function
4. **Lambda Function**: `interview-buddy-analyze-resume`
5. Deploy

**Resource: /analyze-url**
1. Repeat same process
2. **Lambda Function**: `interview-buddy-analyze-url`

**Resource: /generate-questions**
1. Repeat same process
2. **Lambda Function**: `interview-buddy-generate-questions`

**Resource: /questions**
1. Repeat same process
2. Create GET method
3. **Lambda Function**: `interview-buddy-get-questions`

#### 5.2 Set Up Authorization
1. **Authorizers** → **Create** → **Token authorizer**
2. Name: `CognitoAuth`
3. **Lambda function**: Create new or select existing Cognito authorizer
4. Token source: `Authorization`
5. For each method: Attach `CognitoAuth` authorizer

#### 5.3 Deploy API
1. **Deploy** → Create new stage: `prod`
2. Note the **Invoke URL**

### Step 6: Deploy Lambda Functions

```bash
# Set environment variables
export AWS_REGION=us-east-1
export LAMBDA_ROLE_ARN=arn:aws:iam::YOUR_ACCOUNT_ID:role/interview-buddy-lambda-role
export S3_BUCKET=interview-buddy-lambda-deployments

# Deploy all Lambda functions
chmod +x scripts/deploy-lambda.sh
./scripts/deploy-lambda.sh $AWS_REGION $LAMBDA_ROLE_ARN $S3_BUCKET

# Update Lambda environment variables for each function
# Go to each function in AWS Console → Configuration → Environment variables

# Add these to each Lambda:
COGNITO_USER_POOL_ID=your-pool-id
DB_HOST=your-rds-endpoint
DB_NAME=interview_buddy
DB_USER=postgres
DB_PASSWORD=your-password
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0
AWS_REGION=us-east-1
```

### Step 7: Build and Deploy Frontend

1. Copy `.env.example` to `.env`
2. Update with your values:
```bash
VITE_API_ENDPOINT=https://your-api-id.execute-api.us-east-1.amazonaws.com/prod
VITE_AWS_REGION=us-east-1
VITE_COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
VITE_COGNITO_CLIENT_ID=your-client-id
VITE_COGNITO_DOMAIN=your-domain.auth.us-east-1.amazoncognito.com
```

3. Deploy:
```bash
chmod +x scripts/deploy-frontend.sh
./scripts/deploy-frontend.sh interview-buddy-frontend-{id} us-east-1
```

### Step 8: Set Up CloudFront Distribution

1. Go to **CloudFront** → **Create distribution**
2. **Origin domain**: Your S3 bucket
3. **Viewer protocol policy**: Redirect HTTP to HTTPS
4. **Cache policy**: Caching optimized
5. **Origin request policy**: CORS-S3Origin
6. **Compress objects automatically**: Yes
7. **Default root object**: `index.html`
8. **Custom error responses**:
   - 404 → Respond with `/index.html` (for SPA routing)
9. Create

### Step 9: Set Up ACM SSL Certificate

1. Go to **AWS Certificate Manager**
2. **Request certificate**
3. Choose domain: `yourdomain.com`
4. Verify with DNS
5. Update CloudFront distribution to use certificate

### Step 10: Configure Cloudflare DNS

1. Set nameservers at your domain registrar to Cloudflare
2. In Cloudflare:
   - Add your domain
   - Create CNAME record pointing to CloudFront distribution
   - Enable DDoS protection (free)
   - Enable Page Rule for caching

## Local Testing

### Test Frontend
```bash
cd frontend
npm install
npm run dev
# Visit http://localhost:3000
```

### Test Lambda Functions Locally
```bash
# Install AWS Lambda RIC
npm install -g aws-lambda-ric

# In each lambda folder
cd backend/lambda/generate-questions
npm install
node --require aws-lambda-ric index.js

# Test with curl (from another terminal)
curl -X POST http://localhost:9000/2015-03-31/functions/function/invocations \
  -d '{
    "body": "{\"resumeText\": \"...\", \"jobText\": \"...\"}",
    "headers": {"Authorization": "Bearer your-test-token"}
  }'
```

## Monitoring

- **CloudWatch Logs**: Monitor Lambda execution
- **CloudWatch Metrics**: Monitor API Gateway requests
- **X-Ray**: Enable tracing for debugging
- **RDS Performance Insights**: Monitor database

## Cost Optimization

- Use `db.t3.micro` for database (free tier)
- Set Lambda memory to 512MB (optimize for cost/performance)
- Use CloudFront caching for static assets
- Use S3 Intelligent-Tiering for logs

## Security Checklist

- [ ] Enable S3 bucket encryption
- [ ] Enable RDS encryption
- [ ] Restrict RDS security group to Lambda only
- [ ] Use VPC endpoints for private communication
- [ ] Enable API Gateway logging
- [ ] Rotate database credentials regularly
- [ ] Use secrets manager for credentials (don't hardcode)
- [ ] Enable CloudTrail for audit logs
- [ ] Set up WAF rules on CloudFront

## Troubleshooting

### Lambda returns 401
- Check Cognito User Pool ID
- Verify JWT token format
- Check IAM role permissions

### Database connection fails
- Verify security group allows Lambda → RDS
- Check database credentials
- Ensure RDS instance is publicly accessible (for initial setup)

### API Gateway CORS errors
- Enable CORS on all endpoints
- Add `Access-Control-Allow-Origin: *` to Lambda responses

### Frontend shows blank page
- Check CloudFront cache (invalidate if needed)
- Verify S3 bucket policy
- Check browser console for errors

## Next Steps

1. **Enable HTTPS everywhere** - Add SSL to API Gateway
2. **Add ReCaptcha** - Protect endpoints from bot attacks
3. **Implement request logging** - Track usage patterns
4. **Add analytics** - Monitor user behavior
5. **Set up CI/CD pipeline** - Automate deployments with GitHub Actions
