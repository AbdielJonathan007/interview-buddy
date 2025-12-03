import express from 'express';
import multer from 'multer';
import cors from 'cors';
import { handler as analyzeResumeHandler } from './lambda/analyze-resume/index.js';
import { handler as analyzeUrlHandler } from './lambda/analyze-url/index.js';
import { handler as generateQuestionsHandler } from './lambda/generate-questions/index.js';
import { handler as getQuestionsHandler } from './lambda/get-questions/index.js';
import { extractTextFromPdf } from './shared/document-parser.js';
import { authorizeRequest, createResponse } from './shared/auth.js';

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Multer for file uploads
const upload = multer({ storage: multer.memoryStorage() });

// Helper to convert Express request to Lambda event format
const expressToLambdaEvent = (req) => {
  const headers = {};
  Object.keys(req.headers).forEach(key => {
    headers[key.toLowerCase()] = req.headers[key];
  });

  return {
    headers,
    body: req.body ? JSON.stringify(req.body) : req.body,
    isBase64Encoded: false,
    httpMethod: req.method,
    path: req.path,
    queryStringParameters: req.query || {},
  };
};

// Helper to convert Lambda response to Express response
const lambdaToExpressResponse = (lambdaResponse, res) => {
  const statusCode = lambdaResponse.statusCode || 200;
  const headers = lambdaResponse.headers || {};
  
  Object.keys(headers).forEach(key => {
    res.setHeader(key, headers[key]);
  });
  
  const body = typeof lambdaResponse.body === 'string' 
    ? lambdaResponse.body 
    : JSON.stringify(lambdaResponse.body || {});
  
  res.status(statusCode).send(body);
};

// Mock auth middleware for development
const mockAuthMiddleware = (req, res, next) => {
  // In dev mode, accept mock tokens
  const authHeader = req.headers.authorization || req.headers.Authorization;
  
  if (!authHeader) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  const token = authHeader.replace('Bearer ', '');
  
  // If it's a mock token, add mock user to request
  if (token.startsWith('mock-') || token === 'mock-id-token-dev-mode') {
    req.mockUser = {
      email: 'dev@example.com',
      sub: 'mock-user-id-123',
      'cognito:username': 'dev-user'
    };
  }
  
  next();
};

// POST /analyze-resume
app.post('/analyze-resume', mockAuthMiddleware, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Check authorization (simplified for local dev)
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (!authHeader) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // For local development, directly extract text from the file buffer
    // This bypasses the complex multipart parsing needed for Lambda
    try {
      const fileBuffer = req.file.buffer;
      const text = await extractTextFromPdf(fileBuffer);
      
      return res.status(200).json({ text });
    } catch (extractError) {
      console.error('Error extracting text from PDF:', extractError);
      return res.status(500).json({ error: 'Failed to extract text from PDF: ' + extractError.message });
    }
  } catch (error) {
    console.error('Error in analyze-resume:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

// POST /analyze-url
app.post('/analyze-url', mockAuthMiddleware, async (req, res) => {
  try {
    const event = expressToLambdaEvent(req);
    
    // Override auth for mock tokens
    if (req.mockUser) {
      event.mockUser = req.mockUser;
    }

    const result = await analyzeUrlHandler(event);
    lambdaToExpressResponse(result, res);
  } catch (error) {
    console.error('Error in analyze-url:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /generate-questions
app.post('/generate-questions', mockAuthMiddleware, async (req, res) => {
  try {
    const event = expressToLambdaEvent(req);
    
    // Override auth for mock tokens
    if (req.mockUser) {
      event.mockUser = req.mockUser;
    }

    const result = await generateQuestionsHandler(event);
    lambdaToExpressResponse(result, res);
  } catch (error) {
    console.error('Error in generate-questions:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /questions
app.get('/questions', mockAuthMiddleware, async (req, res) => {
  try {
    const event = expressToLambdaEvent(req);
    
    // Override auth for mock tokens
    if (req.mockUser) {
      event.mockUser = req.mockUser;
    }

    const result = await getQuestionsHandler(event);
    lambdaToExpressResponse(result, res);
  } catch (error) {
    console.error('Error in get-questions:', error);
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', mode: 'development' });
});

app.listen(PORT, () => {
  console.log(`🚀 Local development server running on http://localhost:${PORT}`);
  console.log(`📝 Endpoints:`);
  console.log(`   POST http://localhost:${PORT}/analyze-resume`);
  console.log(`   POST http://localhost:${PORT}/analyze-url`);
  console.log(`   POST http://localhost:${PORT}/generate-questions`);
  console.log(`   GET  http://localhost:${PORT}/questions`);
  console.log(`\n💡 Frontend should proxy /api/* to http://localhost:${PORT}`);
});

