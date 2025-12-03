# Interview Buddy - Project Architecture Documentation

## System Architecture

### Frontend Architecture
```
┌─────────────────────────────────┐
│     React SPA (Vite)            │
│  ├─ LoginPage (Cognito)         │
│  ├─ MainPage                    │
│  │  ├─ ResumeUpload            │
│  │  ├─ JobPostingInput         │
│  │  └─ QuestionsDisplay        │
│  └─ API Client (Axios)          │
└──────────────┬──────────────────┘
               │
        ┌──────▼──────────┐
        │  Local Storage  │
        │  - Auth tokens  │
        │  - Cache        │
        └─────────────────┘
```

### Backend Architecture
```
┌──────────────────────────────────────────────────┐
│            API Gateway REST API                  │
├──────────────────────────────────────────────────┤
│                                                  │
│  POST /analyze-resume  ──┐                       │
│  POST /analyze-url     ──┼─→ Lambda Functions    │
│  POST /generate-questions ┤   (Node.js)          │
│  GET  /questions       ──┘                       │
│                                                  │
│  Authorization: Cognito JWT Verification        │
├──────────────────────────────────────────────────┤
│                                                  │
│  ┌─────────────┐  ┌──────────────┐             │
│  │  RDS (PG)   │  │  AWS Bedrock │             │
│  │  - Users    │  │  (Claude LLM)│             │
│  │  - Sessions │  │              │             │
│  │  - Questions│  │ Generate Q's │             │
│  └─────────────┘  └──────────────┘             │
│                                                  │
└──────────────────────────────────────────────────┘
```

### Data Flow

#### 1. User Authentication
```
User Input (Email/Password)
    ↓
Cognito User Pool
    ↓
JWT Token (ID Token)
    ↓
Frontend (Local Storage)
    ↓
API Requests (Authorization Header)
```

#### 2. Generate Questions Flow
```
1. User uploads PDF resume
   ↓
2. POST /analyze-resume (Lambda)
   → AWS Textract or PDF parser
   → Extract text
   ↓
3. User submits job URL
   ↓
4. POST /analyze-url (Lambda)
   → Fetch + parse HTML
   → Extract job text
   ↓
5. User clicks "Generate Questions"
   ↓
6. POST /generate-questions (Lambda)
   → Resume text + Job text
   → AWS Bedrock (Claude 3 Sonnet)
   → Generate 5 questions
   → Save to database
   → Return to frontend
   ↓
7. Display questions in UI
```

#### 3. Retrieve Previous Questions
```
User clicks "Load Previous Questions"
    ↓
GET /questions (Lambda)
    ↓
Query DB for latest session
    ↓
Fetch all questions
    ↓
Return to frontend
    ↓
Display in UI
```

## Technology Stack

### Frontend
- **React 18** - UI framework
- **Vite** - Build tool & dev server
- **AWS Amplify** - Cognito integration
- **Axios** - HTTP client
- **CSS3** - Styling

### Backend
- **Node.js 18** - Runtime
- **AWS Lambda** - Serverless compute
- **AWS API Gateway** - REST API
- **AWS RDS PostgreSQL** - Database
- **AWS Bedrock** - LLM API
- **AWS Textract** - Document extraction
- **AWS Cognito** - Authentication
- **pg** - PostgreSQL driver
- **jsonwebtoken** - JWT verification

### Infrastructure
- **S3** - Static site hosting
- **CloudFront** - CDN
- **ACM** - SSL certificates
- **CloudFormation** - IaC
- **IAM** - Access control

## Deployment Pipeline

### Manual Deployment (Current)
```
1. Build frontend (npm run build)
2. Upload to S3 (aws s3 sync)
3. Invalidate CloudFront cache
4. Deploy Lambda functions (zip + upload)
5. Update environment variables
6. Test API endpoints
```

### Recommended CI/CD (Future)
```
Git Push
  ↓
GitHub Actions
  ├─ Lint & Test
  ├─ Build frontend
  ├─ Deploy to S3
  ├─ Build Lambda
  ├─ Deploy Lambda
  └─ Run integration tests
  ↓
Production
```

## Database Schema

```sql
users
├─ id (PK)
├─ email (UNIQUE)
└─ created_at

sessions
├─ id (PK)
├─ user_id (FK)
└─ created_at

questions
├─ id (PK)
├─ session_id (FK)
├─ question_text
└─ created_at
```

## Security Model

### Authentication
- Cognito User Pool for user management
- JWT tokens for API authorization
- Token verification on every Lambda invocation
- Token expiration (default: 1 hour)

### Authorization
- User can only access their own data
- Lambda verifies user email from JWT
- Database queries scoped to user_id

### Encryption
- TLS 1.2+ for all network traffic
- S3 encryption at rest
- RDS encryption at rest
- Secrets Manager for credentials (recommended)

### Secrets Management
- Environment variables (development)
- AWS Secrets Manager (production)
- Never commit .env files
- Rotate credentials regularly

## Scalability Considerations

### Current (MVP)
- Lambda cold start: ~5s
- Database: Single instance
- API Gateway: Regional
- No caching strategy

### Production Improvements
- Lambda provisioned concurrency
- RDS read replicas
- API Gateway caching layer
- CloudFront caching
- SQS for async jobs
- DynamoDB for session cache

## Cost Optimization

### Current Stack
- Lambda: Pay per invocation (~$0.2 per million)
- RDS: db.t3.micro (free tier, then ~$15/month)
- API Gateway: ~$3.50 per million requests
- S3: ~$0.023 per GB stored
- CloudFront: ~$0.085 per GB transferred

### Optimization Strategies
- Use Lambda reserved concurrency
- Enable S3 Intelligent-Tiering
- Set CloudFront cache TTL
- Use database connection pooling
- Compress API responses

## Monitoring & Observability

### Logs
- CloudWatch Logs for Lambda
- API Gateway execution logs
- RDS slow query logs

### Metrics
- Lambda: Duration, errors, throttles
- API Gateway: Requests, latency, errors
- RDS: CPU, connections, storage

### Alarms
- Lambda error rate > 5%
- API Gateway 5xx errors
- RDS CPU > 80%
- Database connection exhaustion

### X-Ray Tracing
- Trace API requests end-to-end
- Track Lambda execution time
- Database query performance
- Service map visualization

## Disaster Recovery

### Backup Strategy
- RDS automated backups (7 days)
- Manual snapshots before major changes
- S3 versioning enabled
- Terraform state in git (future)

### Recovery Procedures
- Database restore from snapshot: ~5 minutes
- Frontend redeploy: ~2 minutes
- Lambda redeploy: ~1 minute
- Full stack recovery: ~30 minutes

## Performance Targets

- Frontend load time: < 3 seconds
- API response time: < 2 seconds
- Database query time: < 100ms
- Bedrock response time: < 30 seconds
- 99.9% availability

## Future Enhancements

1. **Advanced LLM Features**
   - Multi-LLM support (Claude, GPT-4, Llama)
   - Fine-tuned models
   - Streaming responses

2. **Enhanced Analytics**
   - Track user progress
   - Question difficulty scoring
   - Performance analytics

3. **Interview Simulation**
   - Live video interviews
   - Automatic grading
   - Feedback generation

4. **Mobile App**
   - React Native app
   - Offline support
   - Push notifications

5. **Enterprise Features**
   - Team collaboration
   - Custom question banks
   - SAML integration
   - Audit logging
