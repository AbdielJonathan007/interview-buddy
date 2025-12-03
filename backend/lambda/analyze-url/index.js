import { authorizeRequest, createResponse } from './shared/auth.js';
import { extractTextFromUrl } from './shared/document-parser.js';

export const handler = async (event) => {
  console.log('Event:', JSON.stringify(event));

  // Check authorization
  const authResult = await authorizeRequest(event);
  if (authResult.statusCode !== 200) {
    return createResponse(401, { error: 'Unauthorized' });
  }

  try {
    const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
    const { url } = body;

    if (!url) {
      return createResponse(400, { error: 'URL is required' });
    }

    // Extract text from URL
    const text = await extractTextFromUrl(url);

    return createResponse(200, { text });
  } catch (error) {
    console.error('Error:', error);
    return createResponse(500, { error: error.message });
  }
};
