# Interview Buddy - Development Guide

## Project Structure

```
interview-buddy/
├── frontend/                    # React SPA (Vite)
│   ├── src/
│   │   ├── components/         # React components
│   │   ├── pages/              # Page components
│   │   ├── styles/             # CSS files
│   │   ├── utils/              # Utility functions
│   │   └── App.jsx
│   ├── package.json
│   ├── vite.config.js
│   └── .env.example
│
├── backend/                     # Node.js Lambda functions
│   ├── lambda/
│   │   ├── analyze-resume/     # POST /analyze-resume
│   │   ├── analyze-url/        # POST /analyze-url
│   │   ├── generate-questions/ # POST /generate-questions
│   │   └── get-questions/      # GET /questions
│   ├── shared/                 # Shared utilities
│   │   ├── auth.js             # JWT verification
│   │   ├── db.js               # Database operations
│   │   ├── document-parser.js  # PDF/URL parsing
│   │   └── llm.js              # Bedrock LLM integration
│   ├── package.json
│   └── .env.example
│
├── database/
│   └── schema.sql              # PostgreSQL schema
│
├── scripts/
│   ├── deploy-frontend.sh      # Deploy to S3
│   ├── deploy-lambda.sh        # Deploy Lambda functions
│   └── init-database.sh        # Initialize RDS database
│
├── infrastructure/
│   └── cloudformation/         # IaC templates (optional)
│
└── INFRASTRUCTURE.md           # AWS setup guide
```

## Frontend Development

### Setup
```bash
cd frontend
npm install
cp .env.example .env
# Edit .env with your local values
```

### Development Server
```bash
npm run dev
# Opens http://localhost:3000
```

### Build for Production
```bash
npm run build
# Creates optimized build in dist/
```

### Key Technologies
- **React 18** - UI framework
- **Vite** - Build tool & dev server
- **AWS Amplify** - Cognito integration
- **Axios** - HTTP client

### Component Structure
- `LoginPage.jsx` - Authentication (username/password + Google OAuth)
- `MainPage.jsx` - Main application interface
- `ResumeUpload.jsx` - PDF resume upload
- `JobPostingInput.jsx` - Job posting URL input
- `QuestionsDisplay.jsx` - Expandable question cards

### Environment Variables
```
VITE_API_ENDPOINT=http://localhost:8000          # Local API
VITE_AWS_REGION=us-east-1
VITE_COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
VITE_COGNITO_CLIENT_ID=your_client_id
VITE_COGNITO_DOMAIN=your-domain.auth.us-east-1.amazoncognito.com
```

## Backend Development

### Setup
```bash
cd backend
npm install  # Installs all workspace packages

# Or install per function
cd backend/lambda/analyze-resume
npm install
```

### Environment Variables
```
AWS_REGION=us-east-1
COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
DB_HOST=localhost or RDS endpoint
DB_PORT=5432
DB_NAME=interview_buddy
DB_USER=postgres
DB_PASSWORD=your_password
DB_SSL=false (local) or true (RDS)
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0
```

### Local Testing

#### Test with AWS Lambda RIC
```bash
# Install RIC
npm install -g aws-lambda-ric

# In lambda directory
cd backend/lambda/generate-questions
npm install
node --require aws-lambda-ric index.js

# From another terminal, test with curl
curl -X POST http://localhost:9000/2015-03-31/functions/function/invocations \
  -H "Content-Type: application/json" \
  -d '{
    "body": "{\"resumeText\": \"Senior Engineer with 5 years experience\", \"jobText\": \"We are looking for...\"}",
    "headers": {"Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."}
  }'
```

#### Test with Node.js directly
```bash
# Create test script
cat > test.js << 'EOF'
import { handler } from './index.js';

const event = {
  body: JSON.stringify({
    resumeText: 'Senior Engineer with 5 years experience',
    jobText: 'We are looking for a full-stack engineer...'
  }),
  headers: {
    'Authorization': 'Bearer test-token'
  }
};

handler(event).then(result => {
  console.log(JSON.stringify(result, null, 2));
}).catch(err => {
  console.error('Error:', err);
});
EOF

node test.js
```

### Lambda Handlers

#### analyze-resume (POST /analyze-resume)
Input: PDF file (multipart/form-data)
- Extracts text from PDF using AWS Textract
- Returns: `{ text: "extracted resume content" }`

#### analyze-url (POST /analyze-url)
Input: `{ url: "job posting URL" }`
- Fetches HTML and strips tags
- Returns: `{ text: "extracted job posting text" }`

#### generate-questions (POST /generate-questions)
Input: `{ resumeText: "...", jobText: "..." }`
- Calls AWS Bedrock (Claude 3 Sonnet)
- Saves to database (optional)
- Returns: `{ questions: [{ question, hint, suggested_answer }, ...] }`

#### get-questions (GET /questions)
Input: Authorization header
- Fetches latest session questions
- Returns: `{ questions: [{ question }, ...] }`

### Database Operations

#### Connect to RDS
```bash
psql -h your-rds-endpoint.region.rds.amazonaws.com \
     -U postgres \
     -d interview_buddy
```

#### View schema
```sql
\dt                    -- List tables
\d users              -- Describe table structure
SELECT * FROM users;  -- Query data
```

#### Backup database
```bash
pg_dump -h your-rds-endpoint \
        -U postgres \
        -d interview_buddy \
        > backup.sql
```

## API Endpoints

All endpoints require `Authorization: Bearer <jwt-token>` header

### POST /analyze-resume
Upload and extract text from PDF resume
```bash
curl -X POST https://api-endpoint/analyze-resume \
  -H "Authorization: Bearer your-token" \
  -F "file=@resume.pdf"
```

### POST /analyze-url
Extract text from job posting URL
```bash
curl -X POST https://api-endpoint/analyze-url \
  -H "Authorization: Bearer your-token" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com/job"}'
```

### POST /generate-questions
Generate interview questions
```bash
curl -X POST https://api-endpoint/generate-questions \
  -H "Authorization: Bearer your-token" \
  -H "Content-Type: application/json" \
  -d '{
    "resumeText": "...",
    "jobText": "..."
  }'
```

### GET /questions
Get previously generated questions
```bash
curl https://api-endpoint/questions \
  -H "Authorization: Bearer your-token"
```

## Deploying Changes

### Frontend
```bash
npm run build
npm run deploy
# Or: aws s3 sync dist/ s3://your-bucket
```

### Lambda Functions
```bash
cd backend/lambda/generate-questions
zip -r function.zip .
aws lambda update-function-code \
  --function-name interview-buddy-generate-questions \
  --zip-file fileb://function.zip
```

### Database Schema
```bash
psql -h your-rds-endpoint \
     -U postgres \
     -d interview_buddy \
     -f database/schema.sql
```

## Debugging

### Check Lambda Logs
```bash
aws logs tail /aws/lambda/interview-buddy-generate-questions --follow
```

### Check API Gateway Logs
```bash
aws logs tail api-gateway-execution-logs --follow
```

### Enable X-Ray Tracing
```bash
# In API Gateway → Stages → prod → Logs/Tracing
# Enable X-Ray Write Access
aws lambda update-function-configuration \
  --function-name interview-buddy-generate-questions \
  --tracing-config Mode=Active
```

### View CloudWatch Metrics
- API Gateway requests/latency
- Lambda duration/errors/throttles
- RDS connections/CPU/memory

## Performance Optimization

### Frontend
- Code splitting (Vite handles automatically)
- Image optimization
- CSS minification
- Lazy loading components

### Backend
- Lambda memory: 512MB (optimal for cost)
- Lambda timeout: 60 seconds
- Database connection pooling
- Cache Bedrock responses (optional)

### Database
- Use indexes (already added in schema)
- Connection pooling
- Backup strategy

## Testing

### Frontend Unit Tests
```bash
# Add Vitest/Jest configuration
npm install -D vitest @testing-library/react
```

### Backend Unit Tests
```bash
# Add Jest configuration
npm install -D jest
```

### Integration Tests
- Test full flow locally before deploying
- Use mock AWS services

## Security Best Practices

- ✅ Never commit `.env` files
- ✅ Use AWS Secrets Manager for credentials
- ✅ Rotate database passwords regularly
- ✅ Enable encryption at rest (S3, RDS)
- ✅ Use VPC endpoints for private communication
- ✅ Implement rate limiting on API Gateway
- ✅ Validate all user inputs
- ✅ Use HTTPS everywhere
- ✅ Keep dependencies updated

## Troubleshooting

### "Unauthorized" error
- Check JWT token validity
- Verify Cognito User Pool ID
- Check request headers

### Lambda timeout
- Increase timeout in console (max 15 min)
- Optimize Bedrock calls
- Check database connection

### Database connection refused
- Verify security group rules
- Check RDS instance status
- Verify credentials

### CORS errors
- Enable CORS in API Gateway
- Check S3 bucket CORS policy
- Verify CloudFront cache

## Next Steps

1. Implement automated tests
2. Set up CI/CD pipeline (GitHub Actions)
3. Add request logging/monitoring
4. Implement caching strategy
5. Add input validation/sanitization
6. Set up error alerting
7. Create runbooks for operations
