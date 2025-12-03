import { authorizeRequest, createResponse } from './shared/auth.js';
import { generateInterviewQuestions } from './shared/llm.js';
import { getOrCreateUser, createSession, saveQuestion, getLatestSessionForUser } from './shared/db.js';

export const handler = async (event) => {
  console.log('Event:', JSON.stringify(event));

  // Check authorization
  const authResult = await authorizeRequest(event);
  if (authResult.statusCode !== 200) {
    return createResponse(401, { error: 'Unauthorized' });
  }

  try {
    const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
    const { resumeText, jobText } = body;

    if (!resumeText || !jobText) {
      return createResponse(400, { error: 'Resume text and job text are required' });
    }

    // Generate questions using LLM
    const questions = await generateInterviewQuestions(resumeText, jobText);

    // Save to database
    try {
      const user = authResult.user;
      const userId = await getOrCreateUser(user.email);
      const sessionId = await createSession(userId);

      for (const q of questions) {
        const questionText = typeof q === 'string' ? q : q.question;
        await saveQuestion(sessionId, questionText);
      }
    } catch (dbError) {
      console.warn('Database operation failed (non-critical):', dbError);
      // Continue anyway - database is optional for this MVP
    }

    return createResponse(200, { questions });
  } catch (error) {
    console.error('Error:', error);
    return createResponse(500, { error: error.message });
  }
};
