import jwt from 'jsonwebtoken';
import AWS from 'aws-sdk';
import fetch from 'node-fetch';
import crypto from 'crypto';

const cognito = new AWS.CognitoIdentityServiceProvider({
  region: process.env.AWS_REGION || 'us-east-1'
});

function getPublicKey(key) {
  const publicKeyObject = crypto.createPublicKey({
    key: {
      kty: key.kty,
      n: key.n,
      e: key.e
    },
    format: 'jwk'
  });
  
  return crypto.createPublicKey(publicKeyObject).export({ format: 'pem', type: 'spki' });
}

export const verifyToken = async (token) => {
  try {
    // Get the public key from Cognito
    const userPoolId = process.env.COGNITO_USER_POOL_ID;
    const region = process.env.AWS_REGION || 'us-east-1';
    const cognitoUrl = `https://cognito-idp.${region}.amazonaws.com/${userPoolId}/.well-known/jwks.json`;
    
    const response = await fetch(cognitoUrl);
    const { keys } = await response.json();
    
    // Get the key id from token header
    const decodedHeader = jwt.decode(token, { complete: true });
    const kid = decodedHeader.header.kid;
    
    const key = keys.find(k => k.kid === kid);
    if (!key) {
      throw new Error('Key not found');
    }
    
    // Verify the token
    const publicKey = getPublicKey(key);
    const decoded = jwt.verify(token, publicKey, { algorithms: ['RS256'] });
    
    return decoded;
  } catch (error) {
    console.error('Token verification failed:', error);
    throw new Error('Unauthorized');
  }
};

export const authorizeRequest = async (event) => {
  try {
    // Check for mock user (set by local server in dev mode)
    if (event.mockUser) {
      return { statusCode: 200, user: event.mockUser };
    }

    const authHeader = event.headers.Authorization || event.headers.authorization;
    if (!authHeader) {
      return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };
    }
    
    const token = authHeader.replace('Bearer ', '');
    
    // Support mock tokens in development
    if (token.startsWith('mock-') || token === 'mock-id-token-dev-mode') {
      return {
        statusCode: 200,
        user: {
          email: 'dev@example.com',
          sub: 'mock-user-id-123',
          'cognito:username': 'dev-user'
        }
      };
    }
    
    const decoded = await verifyToken(token);
    return { statusCode: 200, user: decoded };
  } catch (error) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };
  }
};

export const createResponse = (statusCode, body) => {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
    },
    body: typeof body === 'string' ? body : JSON.stringify(body)
  };
};
