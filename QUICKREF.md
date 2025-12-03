# Interview Buddy - Quick Reference

## Project Overview
AI-powered interview question generator with serverless backend, React SPA frontend, and cloud AI integration.

## Key Features
✅ PDF Resume Upload & Analysis
✅ Job Posting URL Parsing
✅ AI Interview Question Generation (AWS Bedrock)
✅ User Authentication (Cognito + Google OAuth)
✅ Question History (PostgreSQL)
✅ Fully Serverless Architecture

## File Structure

```
interview-buddy/
├── frontend/                    # React SPA
│   ├── src/
│   │   ├── components/         # React components
│   │   ├── pages/              # Login & Main pages
│   │   ├── styles/             # CSS
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   └── .env.example
│
├── backend/                     # Node.js Lambda
│   ├── lambda/
│   │   ├── analyze-resume/
│   │   ├── analyze-url/
│   │   ├── generate-questions/
│   │   └── get-questions/
│   ├── shared/                 # Shared utilities
│   │   ├── auth.js            # JWT verification
│   │   ├── db.js              # Database ops
│   │   ├── document-parser.js # PDF/URL parsing
│   │   └── llm.js             # Bedrock integration
│   └── package.json
│
├── database/
│   └── schema.sql              # PostgreSQL schema
│
├── scripts/
│   ├── deploy-frontend.sh
│   ├── deploy-lambda.sh
│   ├── deploy-cloudformation.sh
│   ├── init-database.sh
│   └── setup-assistant.sh
│
├── infrastructure/
│   └── cloudformation.yaml     # IaC template
│
├── README.md                   # Quick start
├── DEVELOPMENT.md              # Dev guide
├── INFRASTRUCTURE.md           # AWS setup guide
└── ARCHITECTURE.md             # Architecture docs
```

## Quick Start Commands

### Local Development
```bash
# Frontend
cd frontend && npm install && npm run dev

# Backend (test locally)
npm install -g aws-lambda-ric
cd backend/lambda/generate-questions
npm install
node --require aws-lambda-ric index.js
```

### AWS Deployment
```bash
# 1. Setup (one-time)
chmod +x scripts/*.sh
./scripts/setup-assistant.sh

# 2. Initialize database
./scripts/init-database.sh <rds-endpoint> postgres <password>

# 3. Deploy Lambda
export LAMBDA_ROLE_ARN=arn:aws:iam::ACCOUNT:role/interview-buddy-lambda-role
./scripts/deploy-lambda.sh us-east-1 $LAMBDA_ROLE_ARN

# 4. Deploy frontend
./scripts/deploy-frontend.sh interview-buddy-frontend-ID us-east-1

# OR use CloudFormation (optional)
./scripts/deploy-cloudformation.sh interview-buddy-dev dev <password> <url> <google-id> <google-secret>
```

## API Endpoints

All require `Authorization: Bearer <jwt-token>` header

| Method | Endpoint | Input | Output |
|--------|----------|-------|--------|
| POST | /analyze-resume | PDF file | `{text: "..."}` |
| POST | /analyze-url | `{url: "..."}` | `{text: "..."}` |
| POST | /generate-questions | `{resumeText, jobText}` | `{questions: [...]}` |
| GET | /questions | - | `{questions: [...]}` |

## Environment Variables

### Frontend (.env)
```
VITE_API_ENDPOINT=https://api.yourdomain.com
VITE_AWS_REGION=us-east-1
VITE_COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
VITE_COGNITO_CLIENT_ID=your_client_id
VITE_COGNITO_DOMAIN=your-domain.auth.us-east-1.amazoncognito.com
```

### Backend (.env)
```
AWS_REGION=us-east-1
COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
DB_HOST=rds-endpoint
DB_NAME=interview_buddy
DB_USER=postgres
DB_PASSWORD=***
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0
```

## AWS Services Used

| Service | Purpose | Cost |
|---------|---------|------|
| Lambda | API handlers | ~$0.20/M invocations |
| API Gateway | REST API | ~$3.50/M requests |
| RDS | Database | Free tier (then ~$15/mo) |
| S3 | Static hosting | <$1/month |
| CloudFront | CDN | ~$0.085/GB |
| Cognito | Authentication | Free (50k MAU) |
| Bedrock | LLM | ~$3/M tokens |
| CloudWatch | Monitoring | Free tier |

**Estimated Total: $50-100/month**

## Key Files to Edit

1. **Frontend API Calls** - `frontend/src/pages/MainPage.jsx`
   - Line 67: `POST /analyze-resume`
   - Line 99: `POST /analyze-url`
   - Line 137: `POST /generate-questions`
   - Line 178: `GET /questions`

2. **Lambda Handlers** - `backend/lambda/*/index.js`
   - Add custom business logic
   - Modify request/response handling

3. **Database Schema** - `database/schema.sql`
   - Add new tables/columns
   - Create indexes

4. **LLM Prompt** - `backend/shared/llm.js` line 5
   - Customize question generation

## Deployment Checklist

- [ ] Create Cognito User Pool
- [ ] Create RDS PostgreSQL instance
- [ ] Create S3 buckets
- [ ] Create IAM Lambda role
- [ ] Deploy Lambda functions
- [ ] Create API Gateway
- [ ] Deploy frontend to S3
- [ ] Create CloudFront distribution
- [ ] Configure Cloudflare DNS
- [ ] Test all endpoints
- [ ] Enable monitoring
- [ ] Set up backups

## Troubleshooting

| Issue | Solution |
|-------|----------|
| 401 Unauthorized | Check JWT token validity & Cognito User Pool ID |
| Lambda timeout | Increase timeout in console (max 15 min) |
| DB connection error | Verify RDS security group & credentials |
| CORS errors | Enable CORS on API Gateway & CloudFront |
| Blank frontend | Invalidate CloudFront cache & check S3 |

## Useful AWS CLI Commands

```bash
# Get Cognito token for testing
TOKEN=$(aws cognito-idp admin-initiate-auth \
  --user-pool-id us-east-1_xxx \
  --client-id xxx \
  --auth-flow ADMIN_USER_PASSWORD_AUTH \
  --auth-parameters USERNAME=test@example.com,PASSWORD=password \
  --query 'AuthenticationResult.IdToken' \
  --output text)

# Test API endpoint
curl -X POST https://api/generate-questions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"resumeText": "...", "jobText": "..."}'

# View Lambda logs
aws logs tail /aws/lambda/interview-buddy-generate-questions --follow

# Update Lambda environment variables
aws lambda update-function-configuration \
  --function-name interview-buddy-generate-questions \
  --environment Variables={KEY=VALUE}

# View RDS endpoint
aws rds describe-db-instances \
  --db-instance-identifier interview-buddy-db \
  --query 'DBInstances[0].Endpoint'
```

## Next Steps

1. **Test Locally**
   - Run frontend dev server
   - Test Lambda functions locally
   - Mock Cognito authentication

2. **Deploy to AWS**
   - Follow INFRASTRUCTURE.md
   - Use setup-assistant.sh for guidance
   - Test each component

3. **Production Ready**
   - Enable monitoring (CloudWatch)
   - Set up backups
   - Configure DNS
   - Add rate limiting
   - Test error scenarios

4. **Enhancements**
   - Add caching layer
   - Implement retry logic
   - Add request logging
   - Set up CI/CD pipeline
   - Add unit tests

## Support & Resources

- **AWS Documentation**: https://docs.aws.amazon.com
- **React Documentation**: https://react.dev
- **AWS CLI Reference**: https://docs.aws.amazon.com/cli
- **PostgreSQL Documentation**: https://www.postgresql.org/docs
- **Bedrock API**: https://docs.aws.amazon.com/bedrock

## Project Status

✅ **MVP Complete** - Fully functional scaffold with:
- React SPA with Cognito auth
- 4 Lambda API endpoints
- PostgreSQL database schema
- Bedrock LLM integration
- Deployment scripts
- Comprehensive documentation

🚀 **Ready for**:
- Local testing
- AWS deployment
- Custom enhancements
- Production scaling

## License & Notes

This is a CS686 Final Project scaffold. Licensed for educational use.

For questions or issues:
1. Check DEVELOPMENT.md
2. Check INFRASTRUCTURE.md
3. Review AWS CloudWatch logs
4. Check GitHub issues (if applicable)
