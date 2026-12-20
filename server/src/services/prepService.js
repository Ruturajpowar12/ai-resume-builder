import { requestJsonCompletion } from './llmService.js';

const categoryInstructions = {
  aptitude: 'Create exactly 10 aptitude questions: the first 5 must test logical reasoning, and the next 5 must test English comprehension. For English comprehension, provide a short original passage inside each prompt and ask about its meaning, inference, vocabulary, or main idea. Set topic exactly to "Logical Reasoning" for the first 5 and "English Comprehension" for the last 5.',
  technical: 'Create technical questions about the candidate\'s listed software skills and computer science fundamentals.',
  coding: 'Create coding problems appropriate for the candidate\'s listed programming languages and skill level.',
};

function cleanText(value, maximumLength) {
  return typeof value === 'string' ? value.trim().slice(0, maximumLength) : '';
}

export function collectResumeSkills(resume) {
  return [...new Set([
    ...(Array.isArray(resume?.builderData?.skills) ? resume.builderData.skills : []),
    ...(Array.isArray(resume?.extractedData?.skills) ? resume.extractedData.skills : []),
  ].filter((skill) => typeof skill === 'string').map((skill) => skill.trim()).filter(Boolean))].slice(0, 40);
}

export async function generatePrepQuestions({ category, skills }) {
  if (!categoryInstructions[category]) {
    return { success: false, data: null, error: 'Choose aptitude, technical, or coding preparation.' };
  }

  const safeSkills = Array.isArray(skills)
    ? [...new Set(skills.filter((skill) => typeof skill === 'string').map((skill) => skill.trim()).filter(Boolean))].slice(0, 40)
    : [];
  if (!safeSkills.length && category !== 'aptitude') {
    return { success: false, data: null, error: 'Add skills in Resume Builder or extract them from an uploaded resume before technical or coding practice.' };
  }

  const questionCount = 10;
  const result = await requestJsonCompletion({
    systemPrompt: `You are a placement preparation coach. ${categoryInstructions[category]} Return exactly 10 items in a JSON "questions" array. Each item must include prompt, answerKey, explanation, and topic. Add a choices array for multiple-choice questions; for coding problems, describe constraints and examples in the prompt. Do not include personal data or claim questions came from a real exam.`,
    userPrompt: JSON.stringify({ category, skills: safeSkills, count: questionCount }),
    temperature: 0.5,
  });

  const rawQuestions = Array.isArray(result.data?.questions) ? result.data.questions : [];
  if (!result.success || rawQuestions.length < questionCount) {
    return { success: false, data: null, error: 'The question provider did not return all 10 questions. Please try again.' };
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
  if (questions.length !== questionCount) {
    return { success: false, data: null, error: 'The question provider returned malformed questions. Please try again.' };
  }
  if (category === 'aptitude') {
    const topicCounts = questions.reduce((counts, question) => {
      const topic = question.topic.toLowerCase();
      if (topic.includes('english') || topic.includes('comprehension') || topic.includes('reading')) counts.english += 1;
      else if (topic.includes('logical') || topic.includes('reasoning')) counts.logical += 1;
      return counts;
    }, { logical: 0, english: 0 });
    if (topicCounts.logical !== 5 || topicCounts.english !== 5) {
      return { success: false, data: null, error: 'The aptitude question set must contain 5 logical reasoning and 5 English comprehension questions. Please try again.' };
    }
    questions.forEach((question) => {
      const topic = question.topic.toLowerCase();
      question.topic = topic.includes('english') || topic.includes('comprehension') || topic.includes('reading')
        ? 'English Comprehension'
        : 'Logical Reasoning';
    });
  }
  return { success: true, data: { questions }, error: null };
}

export async function evaluatePrepAnswers({ category, questions, answers }) {
  const answerById = new Map(answers.map((item) => [String(item.questionId), item.answer.trim()]));
  const evaluationInput = questions.map((question) => ({
    questionId: String(question.id),
    prompt: question.prompt,
    answerKey: question.answerKey,
    candidateAnswer: answerById.get(String(question.id)),
  }));
  const result = await requestJsonCompletion({
    systemPrompt: `You are a supportive placement coach evaluating ${category} practice. Assess each candidate answer against the supplied answer guide. For coding, judge the approach and code by inspection only; do not claim execution. Return JSON with an "evaluations" array containing one item for every questionId, each with score (0-100), correct (boolean), feedback (brief actionable string), and weakAreas (array of short topic strings). Be fair to equivalent correct answers.`,
    userPrompt: JSON.stringify({ evaluations: evaluationInput }),
    temperature: 0.2,
  });
  const rawEvaluations = Array.isArray(result.data?.evaluations) ? result.data.evaluations : [];
  if (!result.success || rawEvaluations.length !== questions.length) {
    return { success: false, data: null, error: 'The evaluation provider returned an incomplete report.' };
  }

  const byId = new Map(rawEvaluations.map((item) => [String(item?.questionId || ''), item]));
  const evaluations = questions.map((question) => {
    const item = byId.get(String(question.id));
    const score = Number(item?.score);
    if (!item || !Number.isFinite(score) || typeof item.feedback !== 'string') return null;
    return {
      questionId: String(question.id),
      score: Math.max(0, Math.min(100, Math.round(score))),
      correct: typeof item.correct === 'boolean' ? item.correct : score >= 70,
      feedback: cleanText(item.feedback, 2000) || 'Review this answer and try explaining your reasoning more clearly.',
      weakAreas: Array.isArray(item.weakAreas)
        ? item.weakAreas.map((area) => cleanText(area, 120)).filter(Boolean).slice(0, 8)
        : [],
    };
  });

  if (evaluations.some((item) => item === null)) {
    return { success: false, data: null, error: 'The evaluation provider returned malformed feedback.' };
  }
  return { success: true, data: { evaluations }, error: null };
}
