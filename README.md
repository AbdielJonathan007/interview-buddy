# Interview Buddy - Setup & Quick Start

## Quick Start (Local Development)

### Prerequisites
- Node.js 18+
- npm 9+
- PostgreSQL 12+ (or Docker)
- AWS CLI configured
- Git

### 1. Clone & Install Dependencies

```bash
# Frontend
cd frontend
npm install

# Backend (all Lambda functions)
cd ../backend
npm install

# Or per-function:
cd backend/lambda/generate-questions
npm install
```

### 2. Environment Configuration

```bash
# Frontend
cp frontend/.env.example frontend/.env
# Edit frontend/.env with your values

# Backend
cp backend/.env.example backend/.env
# Edit backend/.env with your values
```

### 3. Start Local Database (Optional)

```bash
# Using Docker
docker run --name interview-buddy-db \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=interview_buddy \
  -p 5432:5432 \
  -d postgres:15

# Initialize schema
psql -h localhost -U postgres -d interview_buddy -f database/schema.sql
```

### 4. Run Frontend Development Server

```bash
cd frontend
npm run dev
# Visits http://localhost:3000
```

### 5. Test Lambda Functions

```bash
# Install AWS Lambda RIC
npm install -g aws-lambda-ric

# In separate terminals:

# Terminal 1
cd backend/lambda/analyze-url
npm install
node --require aws-lambda-ric index.js

# Terminal 2
cd backend/lambda/generate-questions
npm install
node --require aws-lambda-ric index.js

# Test with curl (Terminal 3)
curl -X POST http://localhost:9000/2015-03-31/functions/function/invocations \
  -d '{"body": "{...}", "headers": {"Authorization": "Bearer token"}}'
```

## Full AWS Deployment

### Phase 1: Foundation (30 minutes)

1. **Create Cognito User Pool**
   - Go to Cognito → Create user pool
   - Enable Email + Username sign-in
   - Add Google OAuth provider
   - Get User Pool ID & Client ID

2. **Create RDS Database**
   - Go to RDS → Create database
   - PostgreSQL 15, db.t3.micro
   - Public accessibility: Yes (for setup)
   - Wait for availability
   - Run: `./scripts/init-database.sh <host> <user> <password>`

3. **Create S3 Bucket**
   - Go to S3 → Create bucket
   - Enable static website hosting
   - Add public access policy

### Phase 2: Lambda & API (45 minutes)

1. **Create IAM Role**
   - Go to IAM → Roles → Create role
   - Select Lambda service
   - Attach: Lambda, Bedrock, Textract, RDS, S3, CloudWatch policies
   - Copy ARN

2. **Deploy Lambda Functions**
   ```bash
   export LAMBDA_ROLE_ARN=arn:aws:iam::ACCOUNT:role/interview-buddy-lambda-role
   ./scripts/deploy-lambda.sh us-east-1 $LAMBDA_ROLE_ARN
   ```

3. **Configure Lambda Environment Variables**
   - For each function in AWS Lambda Console:
     - Configuration → Environment variables
     - Add: COGNITO_USER_POOL_ID, DB_HOST, DB_USER, DB_PASSWORD, BEDROCK_MODEL_ID

4. **Create API Gateway REST API**
   - Create new REST API
   - Create resources: /analyze-resume, /analyze-url, /generate-questions, /questions
   - Create methods: POST, POST, POST, GET
   - Integrate with Lambda functions
   - Enable CORS on all methods
   - Deploy to "prod" stage
   - Copy invoke URL

### Phase 3: Frontend Deployment (15 minutes)

1. **Build Frontend**
   ```bash
   cd frontend
   npm run build
   ```

2. **Update Environment**
   ```bash
   # frontend/.env
   VITE_API_ENDPOINT=https://your-api-gateway-url/prod
   VITE_COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
   VITE_COGNITO_CLIENT_ID=your_client_id
   VITE_COGNITO_DOMAIN=your-domain.auth.us-east-1.amazoncognito.com
   ```

3. **Deploy to S3**
   ```bash
   aws s3 sync frontend/dist/ s3://interview-buddy-frontend --delete
   ```

### Phase 4: CDN & DNS (30 minutes)

1. **Create CloudFront Distribution**
   - Origin: Your S3 bucket
   - Default object: index.html
   - Custom error (404): /index.html
   - Enable compression
   - Request ACM certificate for HTTPS

2. **Configure Cloudflare DNS** (optional)
   - Point domain to CloudFront distribution
   - Enable DDoS protection

## Testing the Deployment

### Test Frontend
```bash
# Visit your frontend domain
# Should see login page
# Create account with Cognito
# Login successful
```

### Test API Gateway
```bash
# Get a token from Cognito
TOKEN=$(aws cognito-idp admin-initiate-auth \
  --user-pool-id us-east-1_xxxxxxxxx \
  --client-id your-client-id \
  --auth-flow ADMIN_USER_PASSWORD_AUTH \
  --auth-parameters USERNAME=test@example.com,PASSWORD=TestPass123 \
  --query 'AuthenticationResult.IdToken' \
  --output text)

# Test endpoint
curl -X POST https://your-api-gateway-url/prod/analyze-url \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'
```

### Test Database
```bash
psql -h your-rds-endpoint -U postgres -d interview_buddy
SELECT * FROM users;
```

## Cost Estimation

**Monthly costs (approximate):**
- Lambda: ~$20 (1M invocations)
- RDS: Free tier first 12 months ($15 after)
- API Gateway: ~$10
- S3: <$1
- CloudFront: ~$10 (depending on traffic)
- Cognito: Free (up to 50k MAU)
- Bedrock: ~$3 per 1M input tokens

**Total: ~$50-100/month**

## Next Steps

1. Add monitoring (CloudWatch alarms)
2. Set up CI/CD with GitHub Actions
3. Add request logging
4. Implement caching
5. Add custom domain with SSL
6. Set up backup strategy
7. Create operational runbooks

See `INFRASTRUCTURE.md` for detailed setup and `DEVELOPMENT.md` for development workflow.
