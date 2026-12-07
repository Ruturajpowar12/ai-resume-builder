import { requestJsonCompletion } from './llmService.js';

const categoryInstructions = {
  aptitude: 'Create aptitude questions on logical reasoning, quantitative reasoning, and problem solving.',
  technical: 'Create technical questions about the candidate\'s listed software skills and computer science fundamentals.',
  coding: 'Create coding problems appropriate for the candidate\'s listed programming languages and skill level.',
};

function cleanText(value, maximumLength) {
  return typeof value === 'string' ? value.trim().slice(0, maximumLength) : '';
}

export async function generatePrepQuestions({ category, skills, count = 5 }) {
  if (!categoryInstructions[category]) {
    return { success: false, data: null, error: 'Choose aptitude, technical, or coding preparation.' };
  }

  const safeSkills = Array.isArray(skills)
    ? [...new Set(skills.filter((skill) => typeof skill === 'string').map((skill) => skill.trim()).filter(Boolean))].slice(0, 40)
    : [];
  if (!safeSkills.length) {
    return { success: false, data: null, error: 'The resume needs extracted skills before question generation.' };
  }

  const questionCount = Math.min(10, Math.max(3, Number(count) || 5));
  const result = await requestJsonCompletion({
    systemPrompt: `You are a placement preparation coach. ${categoryInstructions[category]} Return JSON with a "questions" array. Each item must include prompt, answerKey, explanation, and topic. Add a choices array for multiple-choice questions; for coding problems, describe constraints and examples in the prompt. Do not include personal data or claim questions came from a real exam.`,
    userPrompt: { category, skills: safeSkills, count: questionCount },
    temperature: 0.5,
  });

  const rawQuestions = Array.isArray(result.data?.questions) ? result.data.questions : [];
  if (!result.success || rawQuestions.length < 3) {
    return { success: false, data: null, error: 'The question provider returned an incomplete question set.' };
  }

  const questions = rawQuestions.slice(0, questionCount).map((question) => ({
    prompt: cleanText(question?.prompt, 4000),
    answerKey: cleanText(question?.answerKey, 4000),
    explanation: cleanText(question?.explanation, 2000),
    topic: cleanText(question?.topic, 120) || 'General',
    choices: Array.isArray(question?.choices)
      ? question.choices.map((choice) => cleanText(choice, 500)).filter(Boolean).slice(0, 8)
      : [],
  })).filter((question) => question.prompt && question.answerKey);

  if (questions.length < 3) {
    return { success: false, data: null, error: 'The question provider returned malformed questions.' };
  }
  return { success: true, data: { questions }, error: null };
}
