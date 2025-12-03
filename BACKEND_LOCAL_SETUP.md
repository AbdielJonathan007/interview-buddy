# Local Backend Development Setup

This guide shows you how to run the backend locally for development, bypassing AWS Lambda deployment.

## Quick Start

### Step 1: Install Dependencies

```bash
cd backend
npm install
```

This will install:
- Express (web server)
- Multer (file upload handling)
- CORS (cross-origin requests)
- All Lambda function dependencies

### Step 2: Start the Local Server

```bash
npm run dev
# or
node local-server.js
```

The server will start on `http://localhost:8000`

### Step 3: Configure Frontend

Make sure your `frontend/.env` has:

```env
VITE_API_ENDPOINT=http://localhost:8000
```

The Vite proxy is already configured to forward `/api/*` requests to this server.

### Step 4: Test It

1. Start frontend: `cd frontend && npm run dev`
2. Start backend: `cd backend && npm run dev`
3. Open `http://localhost:3000`
4. Upload a resume or enter a job URL
5. It should work! 🎉

## How It Works

The local server (`backend/local-server.js`):
- ✅ Wraps Lambda handlers in Express routes
- ✅ Converts Express requests to Lambda event format
- ✅ Handles file uploads (multipart/form-data)
- ✅ Supports mock authentication tokens
- ✅ Works with your existing Lambda code

## API Endpoints

All endpoints accept `Authorization: Bearer mock-id-token-dev-mode` header (or any mock token):

- `POST /analyze-resume` - Upload PDF resume
- `POST /analyze-url` - Extract text from job posting URL
- `POST /generate-questions` - Generate interview questions
- `GET /questions` - Get previously generated questions

## Mock Authentication

In development mode, the server accepts mock tokens:
- `mock-id-token-dev-mode` (from frontend mock auth)
- Any token starting with `mock-`

The auth middleware will:
1. Check for mock tokens first
2. If mock token found, use `dev@example.com` as user
3. Otherwise, try to verify with Cognito (if configured)

## Environment Variables

Create `backend/.env` (optional for local dev):

```env
# Only needed if you want to test real Cognito auth
COGNITO_USER_POOL_ID=us-east-1_xxxxx
AWS_REGION=us-east-1

# Database (optional - functions will work without DB)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=interview_buddy
DB_USER=postgres
DB_PASSWORD=password
DB_SSL=false

# AWS Bedrock (optional - will use mock responses if not configured)
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0
```

## Troubleshooting

### Port 8000 already in use

Change the port:
```bash
PORT=8001 node local-server.js
```

Then update `frontend/.env`:
```env
VITE_API_ENDPOINT=http://localhost:8001
```

### CORS errors

The server already has CORS enabled. If you still see errors:
1. Check that frontend is running on `http://localhost:3000`
2. Verify `VITE_API_ENDPOINT` is set correctly
3. Restart both servers

### File upload fails

Make sure:
1. Multer is installed: `npm install multer`
2. File is actually a PDF
3. Check server logs for errors

### Database connection errors

The Lambda functions will work without a database - they'll just skip saving questions. To use a database:

1. Start PostgreSQL locally:
   ```bash
   docker run --name interview-buddy-db \
     -e POSTGRES_PASSWORD=password \
     -e POSTGRES_DB=interview_buddy \
     -p 5432:5432 \
     -d postgres:15
   ```

2. Initialize schema:
   ```bash
   psql -h localhost -U postgres -d interview_buddy -f database/schema.sql
   ```

3. Update `backend/.env` with DB credentials

### AWS Bedrock not configured

The LLM functions will fail if Bedrock isn't configured. For local testing, you can:
1. Mock the LLM responses in `backend/shared/llm.js`
2. Or configure AWS credentials and Bedrock access

## Next Steps

Once local development is working:

1. ✅ Test all features locally
2. ✅ Fix any bugs
3. ⏳ Deploy to AWS Lambda when ready
4. ⏳ Set up API Gateway
5. ⏳ Configure production environment variables

## Switching to Production

When ready to deploy:

1. Deploy Lambda functions to AWS
2. Set up API Gateway
3. Update `frontend/.env`:
   ```env
   VITE_API_ENDPOINT=https://your-api-gateway-url.amazonaws.com/prod
   ```
4. Remove `VITE_USE_MOCK_AUTH=true` to use real Cognito

The same Lambda handlers work both locally and in AWS! 🚀

