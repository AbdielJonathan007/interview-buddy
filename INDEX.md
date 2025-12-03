# 📋 Interview Buddy - Complete Project Index

## 🚀 Start Here

1. **First Time?** → Read `README.md` (5 min)
2. **Want Quick Commands?** → See `QUICKREF.md` (3 min)
3. **Ready to Deploy?** → Follow `INFRASTRUCTURE.md` (30 min setup)
4. **Want Details?** → Read `ARCHITECTURE.md` or `DEVELOPMENT.md`

---

## 📁 Directory Structure

### Frontend (React SPA)
```
frontend/                        # React application
├── src/
│   ├── App.jsx                 # Main app component
│   ├── main.jsx                # Entry point
│   ├── components/             # Reusable components
│   │   ├── JobPostingInput.jsx
│   │   ├── QuestionsDisplay.jsx
│   │   └── ResumeUpload.jsx
│   ├── pages/                  # Page components
│   │   ├── LoginPage.jsx       # Authentication page
│   │   └── MainPage.jsx        # Main app page
│   └── styles/                 # CSS stylesheets
│       ├── App.css
│       ├── LoginPage.css
│       ├── MainPage.css
│       ├── JobPostingInput.css
│       ├── QuestionsDisplay.css
│       ├── ResumeUpload.css
│       └── index.css
├── package.json                # Frontend dependencies
├── vite.config.js              # Vite configuration
├── index.html                  # HTML template
└── .env.example                # Environment template
```

### Backend (Node.js Lambda)
```
backend/                         # Lambda functions
├── lambda/                      # Individual Lambda functions
│   ├── analyze-resume/         # Extract text from PDF
│   │   ├── index.js
│   │   └── package.json
│   ├── analyze-url/            # Extract text from URL
│   │   ├── index.js
│   │   └── package.json
│   ├── generate-questions/     # Generate questions with Bedrock
│   │   ├── index.js
│   │   └── package.json
│   └── get-questions/          # Fetch question history
│       ├── index.js
│       └── package.json
├── shared/                      # Shared utilities
│   ├── auth.js                 # JWT verification
│   ├── db.js                   # Database operations
│   ├── document-parser.js      # PDF/HTML parsing
│   └── llm.js                  # Bedrock LLM integration
├── package.json                # Workspace config
└── .env.example                # Environment template
```

### Database
```
database/
└── schema.sql                  # PostgreSQL schema
    ├── users table
    ├── sessions table
    └── questions table
```

### Infrastructure & Deployment
```
infrastructure/
└── cloudformation.yaml         # IaC template (optional)

scripts/
├── deploy-frontend.sh          # Deploy to S3
├── deploy-lambda.sh            # Deploy Lambda functions
├── deploy-cloudformation.sh    # Deploy infrastructure
├── init-database.sh            # Initialize database
└── setup-assistant.sh          # Interactive setup
```

### Documentation
```
README.md                        # Quick start guide
QUICKREF.md                      # Quick reference & commands
DEVELOPMENT.md                   # Development workflow
INFRASTRUCTURE.md               # AWS setup (step-by-step)
ARCHITECTURE.md                 # Technical architecture
PROJECT_MANIFEST.md             # Project overview
THIS FILE.md                    # File index (this file)
```

---

## 📊 Project Statistics

| Component | Count | Files |
|-----------|-------|-------|
| Frontend Components | 5 | 17 files |
| Backend Handlers | 4 | 13 files |
| Shared Utilities | 4 | 4 files |
| Documentation | 6 | 6 files |
| Configuration | 1 | 5 files |
| **Total** | **20** | **46 files** |

---

## 🎯 What Each File Does

### Frontend Components

| File | Purpose |
|------|---------|
| `App.jsx` | Main app component, routes between login & main pages |
| `LoginPage.jsx` | Cognito authentication (email/password + Google OAuth) |
| `MainPage.jsx` | Main app interface, handles flows |
| `ResumeUpload.jsx` | PDF file upload component |
| `JobPostingInput.jsx` | URL input for job posting |
| `QuestionsDisplay.jsx` | Display generated questions |

### Frontend Styling

| File | Purpose |
|------|---------|
| `index.css` | Global styles |
| `App.css` | App container styles |
| `LoginPage.css` | Login page styling |
| `MainPage.css` | Main page layout |
| `ResumeUpload.css` | Upload button styling |
| `JobPostingInput.css` | Input form styling |
| `QuestionsDisplay.css` | Question cards styling |

### Backend Lambda Functions

| File | Endpoint | Purpose |
|------|----------|---------|
| `analyze-resume/index.js` | `POST /analyze-resume` | Extract text from PDF |
| `analyze-url/index.js` | `POST /analyze-url` | Extract text from URL |
| `generate-questions/index.js` | `POST /generate-questions` | Generate questions with Bedrock |
| `get-questions/index.js` | `GET /questions` | Fetch question history |

### Backend Shared Utilities

| File | Purpose |
|------|---------|
| `auth.js` | JWT verification with Cognito |
| `db.js` | PostgreSQL connection & queries |
| `document-parser.js` | PDF extraction & HTML parsing |
| `llm.js` | AWS Bedrock Claude integration |

### Database

| File | Purpose |
|------|---------|
| `schema.sql` | PostgreSQL schema (users, sessions, questions) |

### Deployment Scripts

| Script | Purpose |
|--------|---------|
| `deploy-frontend.sh` | Build React app & upload to S3 |
| `deploy-lambda.sh` | Package & deploy Lambda functions |
| `deploy-cloudformation.sh` | Deploy full infrastructure stack |
| `init-database.sh` | Initialize RDS PostgreSQL database |
| `setup-assistant.sh` | Interactive AWS setup guide |

### Configuration Files

| File | Purpose |
|------|---------|
| `frontend/.env.example` | Frontend environment template |
| `backend/.env.example` | Backend environment template |
| `frontend/package.json` | Frontend dependencies |
| `backend/package.json` | Backend workspace config |
| `frontend/vite.config.js` | Vite build configuration |
| `infrastructure/cloudformation.yaml` | CloudFormation IaC |

### Documentation

| Document | Read Time | Focus |
|----------|-----------|-------|
| `README.md` | 5 min | Quick start & overview |
| `QUICKREF.md` | 3 min | Commands & troubleshooting |
| `DEVELOPMENT.md` | 15 min | Development workflow & API |
| `INFRASTRUCTURE.md` | 30 min | AWS setup (step-by-step) |
| `ARCHITECTURE.md` | 15 min | System design |
| `PROJECT_MANIFEST.md` | 10 min | Project overview |

---

## 🔍 Finding Things

### I want to...

**...modify the frontend UI**
- Components: `frontend/src/components/`
- Styles: `frontend/src/styles/`
- Pages: `frontend/src/pages/`

**...modify API endpoints**
- Handlers: `backend/lambda/*/index.js`
- Auth: `backend/shared/auth.js`

**...change the database schema**
- Schema: `database/schema.sql`
- Queries: `backend/shared/db.js`

**...modify the LLM prompt**
- File: `backend/shared/llm.js` (line 5)

**...deploy to AWS**
- Scripts: `scripts/deploy-*.sh`
- Guide: `INFRASTRUCTURE.md`

**...understand the architecture**
- Design: `ARCHITECTURE.md`
- API docs: `DEVELOPMENT.md`

**...find a quick command**
- Reference: `QUICKREF.md`

---

## 📚 Documentation Map

```
START HERE
    ↓
README.md (Overview)
    ↓
    ├─→ QUICKREF.md (Commands)
    ├─→ DEVELOPMENT.md (Development)
    ├─→ INFRASTRUCTURE.md (AWS Setup)
    ├─→ ARCHITECTURE.md (Design)
    └─→ PROJECT_MANIFEST.md (Details)
```

---

## 🚀 Quick Navigation

### By Task

**Local Development**
- Start: `README.md` → "Quick Start"
- Command: `npm run dev` in `frontend/`
- Test: `DEVELOPMENT.md` → "Local Testing"

**Deploy to AWS**
- Guide: `INFRASTRUCTURE.md` (full step-by-step)
- Scripts: See `scripts/` folder
- Checklist: `QUICKREF.md` → "Deployment Checklist"

**Troubleshooting**
- Common issues: `QUICKREF.md` → "Troubleshooting"
- Development issues: `DEVELOPMENT.md`
- Deployment issues: `INFRASTRUCTURE.md`

**API Integration**
- Endpoints: `DEVELOPMENT.md` → "API Endpoints"
- Examples: `DEVELOPMENT.md` → "Testing"

**Cost Estimation**
- Pricing: `README.md` → "Cost Estimation"
- Optimization: `ARCHITECTURE.md` → "Cost Optimization"

---

## 🎓 Learning Path

1. **Understand the Project** (5 min)
   - Read: `README.md`

2. **Explore the Code** (20 min)
   - Frontend: `frontend/src/App.jsx`
   - Backend: `backend/lambda/generate-questions/index.js`
   - Database: `database/schema.sql`

3. **Run Locally** (10 min)
   - Follow: `README.md` → "Quick Start (Local Development)"

4. **Deploy to AWS** (2-3 hours)
   - Follow: `INFRASTRUCTURE.md` (step-by-step)

5. **Customize** (varies)
   - See: `DEVELOPMENT.md` for code structure

---

## 📋 File Checklist

### Frontend
- [ ] `App.jsx` - Main component
- [ ] `LoginPage.jsx` - Auth page
- [ ] `MainPage.jsx` - Main page
- [ ] `ResumeUpload.jsx` - Upload
- [ ] `JobPostingInput.jsx` - URL input
- [ ] `QuestionsDisplay.jsx` - Results
- [ ] 7 CSS files - Styling
- [ ] `package.json` - Dependencies
- [ ] `vite.config.js` - Build config
- [ ] `.env.example` - Environment template

### Backend
- [ ] `analyze-resume/index.js` - Lambda 1
- [ ] `analyze-url/index.js` - Lambda 2
- [ ] `generate-questions/index.js` - Lambda 3
- [ ] `get-questions/index.js` - Lambda 4
- [ ] `auth.js` - JWT verification
- [ ] `db.js` - Database ops
- [ ] `document-parser.js` - Parsing
- [ ] `llm.js` - Bedrock integration
- [ ] `package.json` - Workspace config
- [ ] `.env.example` - Environment template

### Database
- [ ] `schema.sql` - Database schema

### Deployment
- [ ] `deploy-frontend.sh` - Frontend deployment
- [ ] `deploy-lambda.sh` - Lambda deployment
- [ ] `deploy-cloudformation.sh` - IaC deployment
- [ ] `init-database.sh` - DB initialization
- [ ] `setup-assistant.sh` - Setup guide

### Documentation
- [ ] `README.md` - Quick start
- [ ] `QUICKREF.md` - Quick reference
- [ ] `DEVELOPMENT.md` - Dev guide
- [ ] `INFRASTRUCTURE.md` - AWS setup
- [ ] `ARCHITECTURE.md` - Architecture
- [ ] `PROJECT_MANIFEST.md` - Project info
- [ ] `.gitignore` - Git ignore rules

---

## 🎯 Success Checklist

After creating this project, you should be able to:

- [ ] Understand the overall architecture
- [ ] Find any specific file or component
- [ ] Modify frontend components
- [ ] Modify backend Lambda functions
- [ ] Deploy to AWS
- [ ] Troubleshoot issues
- [ ] Explain the system to others

---

## 💡 Tips

1. **Keep this file open** while exploring the project
2. **Use Ctrl+P** (VS Code) to jump to files quickly
3. **Read documentation in order** (README → Quick Start → Detailed guides)
4. **Test locally first** before deploying
5. **Save your .env files** (don't commit them!)

---

## 📞 Support

For help, check:
1. `QUICKREF.md` - Troubleshooting section
2. `DEVELOPMENT.md` - Common issues
3. `INFRASTRUCTURE.md` - Deployment issues
4. AWS CloudWatch Logs - Real errors

---

**Last Updated:** December 1, 2025  
**Status:** Complete & Ready for Deployment  
**Total Files:** 46  
**Project:** CS686 Final Project - AI Interview Question Trainer
