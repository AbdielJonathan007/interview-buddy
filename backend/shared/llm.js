import AWS from 'aws-sdk';

const bedrock = new AWS.BedrockRuntime({ region: process.env.AWS_REGION || 'us-east-1' });

const SYSTEM_PROMPT = `You are an expert technical interviewer. Generate 5 specific, challenging interview questions based on the job posting and candidate's resume. 
The questions should:
1. Target the specific role requirements
2. Match the candidate's experience level
3. Be technical and scenario-based
4. Test problem-solving skills

Format your response as a JSON array with objects containing: question, hint, suggested_answer`;

export const generateInterviewQuestions = async (resumeText, jobText) => {
  try {
    const userPrompt = `
Resume:
${resumeText}

Job Posting:
${jobText}

Generate 5 specific interview questions for this candidate applying to this role.`;

    const request = {
      modelId: process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-sonnet-20240229-v1:0',
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        anthropic_version: 'bedrock-2023-06-01',
        max_tokens: 2048,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: 'user',
            content: userPrompt
          }
        ]
      })
    };

    const response = await bedrock.invokeModel(request).promise();
    const responseBody = JSON.parse(response.body.toString('utf-8'));
    
    // Extract the text content from the response
    const content = responseBody.content[0].text;
    
    // Parse the JSON response (it's in a markdown code block)
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error('Could not parse JSON from response');
    }
    
    const questions = JSON.parse(jsonMatch[0]);
    return questions;
  } catch (error) {
    console.error('Error generating questions with Bedrock:', error);
    console.log('Using local mock question generator...');
    
    // Smart fallback: Generate dynamic questions based on resume and job posting
    return generateLocalMockQuestions(resumeText, jobText);
  }
};

// Local mock question generator that analyzes resume and job posting
function generateLocalMockQuestions(resumeText, jobText) {
  // Extract keywords from job posting
  const jobKeywords = extractKeywords(jobText);
  const resumeKeywords = extractKeywords(resumeText);
  
  // Find matching technologies/skills
  const matchingSkills = jobKeywords.filter(kw => resumeKeywords.includes(kw));
  const missingSkills = jobKeywords.filter(kw => !resumeKeywords.includes(kw));
  
  // Extract role title/level from job posting
  const roleMatch = jobText.match(/(?:looking for|seeking|hiring|position|role)[\s\S]{0,100}?(senior|junior|mid-level|lead|principal|engineer|developer|architect|manager)/i);
  const roleLevel = roleMatch ? roleMatch[1] : 'engineer';
  
  const questions = [];
  
  // Question 1: Technology-specific question
  if (matchingSkills.length > 0) {
    const tech = matchingSkills[0];
    questions.push({
      question: `Can you walk me through a project where you used ${tech}? What challenges did you face and how did you overcome them?`,
      hint: 'Be specific about your implementation and problem-solving approach',
      suggested_answer: `Describe a specific project from your resume that used ${tech}, focusing on technical challenges and solutions`
    });
  } else {
    questions.push({
      question: 'Tell me about your experience with the technologies mentioned in this job posting',
      hint: 'Focus on your most relevant projects',
      suggested_answer: 'Share specific examples from your resume that match the job requirements'
    });
  }
  
  // Question 2: Missing skill question
  if (missingSkills.length > 0) {
    const missingSkill = missingSkills[0];
    questions.push({
      question: `This role requires ${missingSkill}. How would you approach learning this technology if you haven't used it before?`,
      hint: 'Show your learning methodology and adaptability',
      suggested_answer: `Explain your process for learning new technologies, referencing similar technologies you've learned in the past`
    });
  } else {
    questions.push({
      question: 'How have you handled a situation where you had to learn a new technology quickly?',
      hint: 'This is a common behavioral question',
      suggested_answer: 'Provide an example from your work history'
    });
  }
  
  // Question 3: Role-specific question
  if (roleLevel.toLowerCase().includes('senior') || roleLevel.toLowerCase().includes('lead')) {
    questions.push({
      question: 'As a senior engineer, describe a time when you had to mentor a junior developer or make a critical technical decision',
      hint: 'Demonstrate leadership and decision-making skills',
      suggested_answer: 'Share a specific example showing your leadership and technical judgment'
    });
  } else {
    questions.push({
      question: 'Describe your experience working in teams and collaborating on projects',
      hint: 'Emphasize collaboration and communication',
      suggested_answer: 'Give specific examples from your team projects'
    });
  }
  
  // Question 4: Company/role fit question
  const companyMatch = jobText.match(/(?:at|with|join)\s+([A-Z][a-zA-Z\s&]+?)(?:\s|,|\.|$)/);
  const companyName = companyMatch ? companyMatch[1].trim() : 'this company';
  
  questions.push({
    question: `What attracted you to this ${roleLevel} role at ${companyName}? What aspects of the job posting resonated with you?`,
    hint: 'Show that you researched the company and understand the role',
    suggested_answer: `Reference specific aspects of the job posting that align with your skills and career goals`
  });
  
  // Question 5: Problem-solving question (always include)
  if (matchingSkills.length > 1) {
    const tech1 = matchingSkills[0];
    const tech2 = matchingSkills[1];
    questions.push({
      question: `How would you architect a system using ${tech1} and ${tech2}? Walk me through your design decisions.`,
      hint: 'Think about scalability, maintainability, and best practices',
      suggested_answer: `Describe a system architecture considering scalability, data flow, and how ${tech1} and ${tech2} would work together`
    });
  } else {
    questions.push({
      question: 'How do you approach problem-solving in your day-to-day work? Can you give an example?',
      hint: 'Describe your methodology with a concrete example',
      suggested_answer: 'Explain your approach with a concrete example from your experience'
    });
  }
  
  return questions;
}

// Extract keywords (technologies, skills) from text
function extractKeywords(text) {
  if (!text) return [];
  
  // Common tech keywords
  const techKeywords = [
    'react', 'vue', 'angular', 'javascript', 'typescript', 'node', 'python', 'java', 
    'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'postgresql', 'mongodb', 'redis',
    'graphql', 'rest', 'api', 'microservices', 'serverless', 'lambda', 's3',
    'terraform', 'cloudformation', 'ci/cd', 'git', 'agile', 'scrum', 'kubernetes',
    'terraform', 'ansible', 'jenkins', 'github', 'gitlab', 'django', 'flask',
    'express', 'next.js', 'nestjs', 'spring', 'hibernate', 'sql', 'nosql'
  ];
  
  const lowerText = text.toLowerCase();
  const found = techKeywords.filter(keyword => lowerText.includes(keyword));
  
  // Also extract capitalized tech names
  const capitalizedTechs = text.match(/\b([A-Z][a-z]+(?:\.js|\.ts|\.py)?)\b/g) || [];
  const techs = capitalizedTechs.map(t => t.toLowerCase()).filter(t => techKeywords.some(kw => t.includes(kw)));
  
  return [...new Set([...found, ...techs])]; // Remove duplicates
}
