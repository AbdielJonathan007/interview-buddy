import { authorizeRequest, createResponse } from './shared/auth.js';
import { extractTextFromPdf } from './shared/document-parser.js';

export const handler = async (event) => {
  console.log('Event:', JSON.stringify(event));

  // Check authorization
  const authResult = await authorizeRequest(event);
  if (authResult.statusCode !== 200) {
    return createResponse(401, { error: 'Unauthorized' });
  }

  try {
    // Parse multipart form data manually
    const body = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf-8') : event.body;

    // Extract boundary from content-type header
    const contentType = event.headers['content-type'] || event.headers['Content-Type'] || '';
    const boundaryMatch = contentType.match(/boundary=([^;]+)/);
    if (!boundaryMatch) {
      return createResponse(400, { error: 'No boundary found in content-type' });
    }

    const boundary = boundaryMatch[1].trim().replace(/^["']|["']$/g, ''); // Remove quotes if present
    const parts = body.split(`--${boundary}`);

    let fileContent = '';
    for (const part of parts) {
      if (part.includes('filename=')) {
        // Try multiple regex patterns to extract base64 content
        // Pattern 1: Content-Transfer-Encoding: base64 followed by content
        let match = part.match(/Content-Transfer-Encoding:\s*base64[\r\n]+([\s\S]*?)(?:\r\n--|$)/i);
        if (match) {
          fileContent = match[1].trim();
          break;
        }

        // Pattern 2: Look for base64 content after empty line
        match = part.match(/Content-Transfer-Encoding:\s*base64[\r\n]+[\r\n]+([\s\S]*?)(?:\r\n--|$)/i);
        if (match) {
          fileContent = match[1].trim();
          break;
        }

        // Pattern 3: Extract everything after the headers section
        const headerEnd = part.indexOf('\r\n\r\n');
        if (headerEnd !== -1) {
          fileContent = part.substring(headerEnd + 4).trim();
          // Remove trailing boundary markers
          fileContent = fileContent.replace(/\r\n--.*$/, '').trim();
          if (fileContent) {
            break;
          }
        }
      }
    }

    if (!fileContent) {
      console.error('Failed to extract file content. Body preview:', body.substring(0, 500));
      console.error('Content-Type:', contentType);
      console.error('Boundary:', boundary);
      return createResponse(400, { error: 'No file content found in multipart data' });
    }

    // Extract text from PDF
    const text = await extractTextFromPdf(Buffer.from(fileContent, 'base64'));

    return createResponse(200, { text });
  } catch (error) {
    console.error('Error:', error);
    console.error('Error stack:', error.stack);
    return createResponse(500, { error: error.message });
  }
};
