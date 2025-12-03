import AWS from 'aws-sdk';

const textract = new AWS.Textract();

export const extractTextFromPdf = async (file) => {
  try {
    // For a real implementation, upload to S3 first and reference by location
    // For now, return a mock extraction
    const mockText = `
      John Doe
      Senior Software Engineer
      
      EXPERIENCE:
      - 5 years in full-stack development
      - Expertise in React, Node.js, AWS
      - Led team of 3 engineers
      
      SKILLS:
      - JavaScript, Python, Java
      - AWS, Docker, Kubernetes
      - PostgreSQL, MongoDB
      - Agile, CI/CD
      
      EDUCATION:
      - BS in Computer Science
    `;
    
    // In production:
    // 1. Upload file to S3
    // 2. Use Textract.analyzeDocument with S3 location
    // 3. Parse and return extracted text
    
    return mockText;
  } catch (error) {
    console.error('Error extracting text from PDF:', error);
    throw error;
  }
};

export const extractTextFromUrl = async (url) => {
  try {
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(url);
    const html = await response.text();
    
    // Basic HTML stripping (in production, use a library like cheerio)
    const text = html
      .replace(/<script[^>]*>.*?<\/script>/gi, '')
      .replace(/<style[^>]*>.*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    
    return text;
  } catch (error) {
    console.error('Error fetching URL:', error);
    throw error;
  }
};
