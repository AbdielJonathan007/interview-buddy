# Interview Buddy — Manual Architecture & Deployment Instructions

This document provides a concise, step-by-step manual setup for the Interview Buddy system so you can create the AWS resources and test locally without using an automated IaC pipeline.

If you prefer manual control, follow these steps in order. Each step includes the minimal UI or CLI actions required and the environment variables you must set.

---

## Prerequisites
- AWS account with an administrator user and AWS CLI configured
- Node.js 18+ and npm
- PostgreSQL client (psql) or Docker for local DB
- Git
- Optional: Cloudflare account (DNS+DDoS)

Useful local commands (macOS zsh):

```bash
# Verify tools
aws --version
node --version
npm --version
psql --version  # optional
```

---

## Overview (High-Level)
1. Create IAM role for Lambda with required policies (Bedrock, Textract, RDS, S3, CloudWatch).
2. Create PostgreSQL (RDS) and run `database/schema.sql` to initialize schema.
3. Create Cognito User Pool and App Client; enable Google OAuth via Google Cloud Console.
4. Create S3 bucket for frontend (or use CloudFront + S3) and upload build.
5. Create API Gateway (REST) resources & methods, protect with Cognito Authorizer.
6. Create and deploy Lambda functions; configure environment variables.
7. Configure CloudFront (optional) and ACM certificate for HTTPS.
8. Configure Cloudflare DNS and ReCAPTCHA if desired.
9. Test locally (frontend + Lambda RIC) and in AWS (Cognito token -> curl).

---

## Step 1 — Create IAM Role for Lambda (Console)
- Console: IAM → Roles → Create role → AWS service → Lambda
- Attach managed policies:
  - `AWSLambdaBasicExecutionRole`
  - `AmazonS3FullAccess` (or a narrower S3 policy)
  - `AmazonRDSFullAccess` (or a narrower policy + RDS Data/API permissions)
  - `AmazonTextractFullAccess`
  - `CloudWatchLogsFullAccess`
- Add inline policy or managed policy for Bedrock access if required (region-specific). If Bedrock access is restricted, you'll need a policy allowing `bedrock:InvokeModel*`.
- Name role: `interview-buddy-lambda-role`
- Note the role ARN (you'll use it when creating Lambdas via CLI/scripts)

Security note: For production use, scope permissions to specific resource ARNs and use least privilege.

---

## Step 2 — Create RDS PostgreSQL
- Console: RDS → Create database → Engine: PostgreSQL (version 14/15)
- Use `db.t3.micro` (or similar) for MVP
- DB identifier: `interview-buddy-db`
- Master username: `postgres` (or your choice)
- Master password: **store securely**
- Public accessibility: Yes (for quick testing) — restrict later to Lambda's security group or use VPC
- VPC & subnets: default is fine for quick setup
- Security group: allow inbound TCP 5432 from the Lambda function or your IP (for setup)

After creation, get the endpoint (host) from the RDS console.

Initialize DB schema:

```bash
# Replace with your RDS endpoint and password
export DB_HOST=<your-rds-endpoint>
export DB_USER=postgres
export DB_PASSWORD=<your-password>
export DB_NAME=interview_buddy

psql "host=$DB_HOST user=$DB_USER dbname=$DB_NAME password=$DB_PASSWORD sslmode=require" -f database/schema.sql
```

Or use the included script:

```bash
chmod +x scripts/init-database.sh
./scripts/init-database.sh <db-host> <db-user> <db-password> [db-name]
```

---

## Step 3 — Create Cognito User Pool and App Client
1. Console: Amazon Cognito → Manage User Pools → Create a user pool
   - Setup sign-in with email and username
   - Auto verify email
   - Password policy: standard (8+)
2. App client & Hosted UI
   - App client name: `interview-buddy-app`
   - Generate client ID (no secret for public client)
   - Enable OAuth flows: `code` and `implicit` (code recommended)
   - Allowed OAuth scopes: `email`, `openid`, `profile`
   - Allowed callback URLs: `http://localhost:3000` and your production domain
3. Add identity provider (Google)
   - Register OAuth client in Google Cloud Console → get Client ID & Secret
   - In Cognito, add Google as an Identity Provider and link to App client
4. Note:
   - User Pool ID (e.g., `us-east-1_xxxxxxxxx`) → set as `COGNITO_USER_POOL_ID`
   - App client ID → set as `VITE_COGNITO_CLIENT_ID`
   - Cognito domain → set as `VITE_COGNITO_DOMAIN` (format `your-domain.auth.us-east-1.amazoncognito.com`)

---

## Step 4 — S3 Frontend Hosting (Manual)
1. Console: S3 → Create bucket (name unique globally) e.g. `interview-buddy-frontend-<yourid>`
2. Enable static website hosting (Index: `index.html`, Error: `index.html` for SPA)
3. Upload build output after running `npm run build` in `frontend/`

Alternatively, use CloudFront as the CDN origin for the S3 bucket (recommended for production).

---

## Step 5 — CloudFront & ACM (optional for HTTPS)
1. Request an ACM certificate in the region `us-east-1` for your domain (CloudFront requires `us-east-1` for public certs)
2. Create CloudFront distribution:
   - Origin: S3 bucket (or S3 website endpoint)
   - Default root object: `index.html`
   - Behavior: redirect HTTP to HTTPS
   - Error pages: return `/index.html` for 403/404 to support SPA routing
   - Attach ACM certificate for SSL
3. Configure DNS (Cloudflare or registrar) to point to CloudFront distribution

---

## Step 6 — Create Lambda Functions (Manual via Console or CLI)
For each function: `analyze-resume`, `analyze-url`, `generate-questions`, `get-questions`.

Basic steps (Console):
1. Console: Lambda → Create function → Author from scratch
   - Name: `interview-buddy-analyze-resume` (and similarly for others)
   - Runtime: `Node.js 18.x`
   - Permissions: Use existing role → `interview-buddy-lambda-role`
2. Upload code:
   - Zip the function directory (including `node_modules` after `npm install`)
   - Upload via Console or reference S3
3. Handler: `index.handler` (default for our code)
4. Environment variables (set in Configuration → Environment variables):
   - `AWS_REGION=us-east-1`
   - `COGNITO_USER_POOL_ID=us-east-1_xxxxxxx`
   - `DB_HOST=<rds-endpoint>`
   - `DB_PORT=5432`
   - `DB_NAME=interview_buddy`
   - `DB_USER=postgres`
   - `DB_PASSWORD=<db-password>`
   - `DB_SSL=true` or `false` depending on RDS config
   - `BEDROCK_MODEL_ID=<anthropic.claude...>`
   - `USE_TEXTRACT=true` (optional)

5. Increase timeout to 60s and memory to 512MB for LLM calls.

CLI packaging example:

```bash
# In each lambda folder
cd backend/lambda/analyze-url
npm install --production
zip -r function.zip .
aws lambda create-function --function-name interview-buddy-analyze-url \
  --runtime nodejs18.x --role <LAMBDA_ROLE_ARN> --handler index.handler \
  --zip-file fileb://function.zip --timeout 60 --memory-size 512 --region us-east-1

# Or update existing function
aws lambda update-function-code --function-name interview-buddy-analyze-url --zip-file fileb://function.zip --region us-east-1
```

Security note: avoid embedding DB_PASSWORD in code—use Secrets Manager in production and populate Lambda env var from Secrets Manager.

---

## Step 7 — API Gateway (REST) Setup (Console)
1. Console: API Gateway → Create API → REST API (not HTTP API)
2. Create resource paths and methods:
   - `POST /analyze-resume` → integrate with Lambda `interview-buddy-analyze-resume`
   - `POST /analyze-url` → integrate with Lambda `interview-buddy-analyze-url`
   - `POST /generate-questions` → integrate with Lambda `interview-buddy-generate-questions`
   - `GET  /questions` → integrate with Lambda `interview-buddy-get-questions`
3. For each method:
   - Integration type: Lambda Proxy Integration (recommended)
   - Enable CORS (Actions → Enable CORS)
4. Authentication:
   - In API Gateway Authorizers → Create a Cognito user pool authorizer that references your Cognito User Pool
   - Attach the Cognito authorizer to each method (Authorization → Cognito Authorizer)
5. Deploy API: Actions → Deploy API → Stage name: `prod` or `dev`
6. Note the invoke URL (used in frontend `VITE_API_ENDPOINT`)

---

## Step 8 — Frontend Setup (Local & Production env)
Local dev (fast):

```bash
cd frontend
npm install
cp .env.example .env
# Edit .env with local values
npm run dev
```

Important frontend env variables (in `frontend/.env`):

```dotenv
VITE_API_ENDPOINT=http://localhost:8000  # for local proxy OR https://{api-gateway-id}.execute-api.us-east-1.amazonaws.com/prod
VITE_AWS_REGION=us-east-1
VITE_COGNITO_USER_POOL_ID=us-east-1_xxxxxxxx
VITE_COGNITO_CLIENT_ID=<cognito-app-client-id>
VITE_COGNITO_DOMAIN=<your-cognito-domain>.auth.us-east-1.amazoncognito.com
VITE_PRODUCTION_API_ENDPOINT=https://api.yourdomain.com
```

If using API Gateway in prod, set `VITE_API_ENDPOINT` to the deployed API Gateway stage endpoint.

---

## Step 9 — Bedrock / Textract Usage
- Bedrock is a regional service; ensure the Lambda's region and Bedrock model ID are correct.
- Set `BEDROCK_MODEL_ID` to the model you want (e.g., `anthropic.claude-3-sonnet-20240229-v1:0`).
- Textract is used for PDF extraction in production; for local testing we included a mock parser.

---

## Step 10 — Cloudflare & ReCaptcha (Optional)
- Cloudflare: add domain, set DNS to CloudFront domain for static site
- Enable DDoS protection & WAF rules
- ReCaptcha: protect forms (resume upload) by validating tokens server-side

---

## Step 11 — Local Lambda Testing (Fast loop)
Install AWS Lambda RIC:

```bash
npm install -g aws-lambda-ric

# Example: run generate-questions lambda locally
cd backend/lambda/generate-questions
npm install
node --require aws-lambda-ric index.js
```

Then invoke locally (RIC listens on Lambda Runtime API):

```bash
curl -XPOST "http://localhost:9000/2015-03-31/functions/function/invocations" \
  -H "Content-Type: application/json" \
  -d '{"body": "{\"resumeText\": \"Senior engineer...\", \"jobText\": \"Looking for...\"}", "headers": {"Authorization": "Bearer test-token"}}'
```

Note: Our auth code expects a Cognito JWT. For local testing, you may bypass or supply a mock token or temporarily modify `authorizeRequest` to accept `test-token`.

---

## Step 12 — Testing via Cognito Token (AWS)
1. Create a test user in your Cognito User Pool.
2. Use the AWS CLI or Cognito Hosted UI to sign in; capture the `IdToken` (JWT).
3. Example test call (replace `API_URL` and `TOKEN`):

```bash
TOKEN=<your-id-token>
API_URL=https://{api-id}.execute-api.us-east-1.amazonaws.com/prod

# Analyze URL
curl -X POST "$API_URL/analyze-url" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com/job-posting"}'

# Generate questions
curl -X POST "$API_URL/generate-questions" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"resumeText":"...","jobText":"..."}'
```

---

## Environment Variable Summary

### Frontend (`frontend/.env`)
- `VITE_API_ENDPOINT` — API gateway base URL (include /prod if using stage)
- `VITE_AWS_REGION` — AWS region (e.g., `us-east-1`)
- `VITE_COGNITO_USER_POOL_ID` — Cognito user pool id
- `VITE_COGNITO_CLIENT_ID` — App client id
- `VITE_COGNITO_DOMAIN` — Cognito hosted UI domain
- `VITE_PRODUCTION_API_ENDPOINT` — production API endpoint (optional)

### Backend (`backend/.env` and Lambda env variables)
- `AWS_REGION` — e.g., `us-east-1`
- `COGNITO_USER_POOL_ID` — Cognito user pool id
- `DB_HOST` — RDS endpoint
- `DB_PORT` — 5432
- `DB_NAME` — `interview_buddy`
- `DB_USER` — `postgres`
- `DB_PASSWORD` — DB password (use Secrets Manager in production)
- `DB_SSL` — `true` or `false` depending on setup
- `BEDROCK_MODEL_ID` — optional model id
- `USE_TEXTRACT` — `true` or `false`

Lambda-specific envs (set per-function): same as above; for DB writes ensure `DB_*` vars are present.

---

## Quick Commands Recap

Build & run frontend locally:

```bash
cd frontend
npm install
npm run dev
```

Build frontend for production and upload to S3 (example script):

```bash
cd frontend
npm install
npm run build
aws s3 sync dist/ s3://<your-frontend-bucket> --delete
```

Package & deploy a lambda (example):

```bash
cd backend/lambda/generate-questions
npm install --production
zip -r function.zip .
aws lambda update-function-code --function-name interview-buddy-generate-questions --zip-file fileb://function.zip --region us-east-1
```

Initialize DB (script):

```bash
chmod +x scripts/init-database.sh
./scripts/init-database.sh <db-host> <db-user> <db-password> [db-name]
```

---

## Troubleshooting Tips
- CloudFormation early validation errors: try creating resources manually first to get exact console errors.
- DB connection fails: confirm security group inbound rules (Lambda → RDS) and VPC configuration.
- Cognito JWT verification failing: confirm `COGNITO_USER_POOL_ID`, token audience, and region.
- Bedrock API errors: verify Bedrock access in IAM role and the correct model ID/region.
- Textract issues: validate input S3 object ACLs and role permissions.

---

## Next Steps & Security
- Move DB credentials to AWS Secrets Manager and reference from Lambda environment.
- Restrict RDS access to only Lambda (security groups / VPC endpoint).
- Use CloudFront + WAF for production protection.
- Add logging and CloudWatch dashboards.

---

If you'd like, I can now:
- produce a short checklist you can follow in the AWS Console step-by-step, or
- generate a minimal script snippet for each console action (e.g., exact AWS CLI commands to create Cognito App Client or RDS), or
- prepare a sample `backend/.env` and `frontend/.env` with placeholders you can fill.

Tell me which of these you'd like next and I'll follow up. 
