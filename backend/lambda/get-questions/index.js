import { authorizeRequest, createResponse } from './shared/auth.js';
import { getOrCreateUser, getLatestSessionForUser, getQuestionsBySession } from './shared/db.js';

export const handler = async (event) => {
  console.log('Event:', JSON.stringify(event));

  // Check authorization
  const authResult = await authorizeRequest(event);
  if (authResult.statusCode !== 200) {
    return createResponse(401, { error: 'Unauthorized' });
  }

  try {
    const user = authResult.user;
    const userId = await getOrCreateUser(user.email);
    const sessionId = await getLatestSessionForUser(userId);

    if (!sessionId) {
      return createResponse(200, { questions: [] });
    }

    const questions = await getQuestionsBySession(sessionId);

    return createResponse(200, { questions: questions.map(q => ({ question: q })) });
  } catch (error) {
    console.error('Error:', error);
    // Return empty array on error instead of failing
    return createResponse(200, { questions: [] });
  }
};
