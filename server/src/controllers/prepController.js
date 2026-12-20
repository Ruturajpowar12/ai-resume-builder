import mongoose from 'mongoose';
import PrepSession from '../models/PrepSession.js';
import Resume from '../models/Resume.js';
import { collectResumeSkills, evaluatePrepAnswers, generatePrepQuestions } from '../services/prepService.js';

export async function generateQuestions(request, response, next) {
  const { category } = request.params;
  const { resumeId, count } = request.body ?? {};
  if (!['aptitude', 'technical', 'coding'].includes(category)) {
    return response.status(400).json({ message: 'Choose aptitude, technical, or coding preparation.' });
  }
  if (resumeId !== undefined && (typeof resumeId !== 'string' || !mongoose.isValidObjectId(resumeId))) {
    return response.status(400).json({ message: 'Resume id is invalid.' });
  }
  if (count !== undefined && (!Number.isInteger(Number(count)) || Number(count) < 3 || Number(count) > 10)) {
    return response.status(400).json({ message: 'Question count must be between 3 and 10.' });
  }

  try {
    const resumeFilter = { userId: request.userId };
    if (resumeId) resumeFilter._id = resumeId;
    const skillsFilter = category === 'aptitude' ? {} : {
      $or: [
        { 'extractedData.skills.0': { $exists: true } },
        { 'builderData.skills.0': { $exists: true } },
      ],
    };
    const resume = await Resume.findOne({ ...resumeFilter, ...skillsFilter })
      .select('builderData.skills extractedData.skills')
      .sort({ updatedAt: -1 });
    if (!resume && category !== 'aptitude') {
      return response.status(400).json({ message: 'Add skills in Resume Builder or extract them from an uploaded resume before technical or coding practice.' });
    }
    if (!resume) return response.status(404).json({ message: 'Create or upload a resume before starting aptitude practice.' });

    const skills = collectResumeSkills(resume);
    const generated = await generatePrepQuestions({
      category,
      skills,
      count: count === undefined ? 5 : Number(count),
    });
    if (!generated.success) return response.status(502).json({ message: generated.error });

    const session = await PrepSession.create({
      userId: request.userId,
      resumeId: resume.id,
      category,
      questions: generated.data.questions,
    });
    const questions = session.questions.map(({ id, prompt, choices, topic }) => ({ id, prompt, choices, topic }));
    return response.status(201).json({ sessionId: session.id, category, questions });
  } catch (error) {
    if (error.statusCode === 503) return response.status(503).json({ message: error.message });
    return next(error);
  }
}

export async function evaluateAnswers(request, response, next) {
  const { sessionId } = request.params;
  const answers = request.body?.answers;
  if (!mongoose.isValidObjectId(sessionId)) {
    return response.status(400).json({ message: 'Prep session id is invalid.' });
  }
  if (!Array.isArray(answers) || answers.length < 3 || answers.length > 10) {
    return response.status(400).json({ message: 'Submit an answer for every question in this session.' });
  }

  try {
    const session = await PrepSession.findOne({ _id: sessionId, userId: request.userId });
    if (!session) return response.status(404).json({ message: 'Prep session not found.' });
    if (session.status === 'evaluated') {
      return response.status(409).json({ message: 'This prep session has already been evaluated.' });
    }
    if (answers.length !== session.questions.length) {
      return response.status(400).json({ message: 'Submit exactly one answer for every question.' });
    }

    const questionIds = new Set(session.questions.map((question) => String(question.id)));
    const seenIds = new Set();
    for (const item of answers) {
      if (!item || typeof item.questionId !== 'string' || !questionIds.has(item.questionId) || seenIds.has(item.questionId)) {
        return response.status(400).json({ message: 'Answers must reference each session question once.' });
      }
      if (typeof item.answer !== 'string' || !item.answer.trim() || item.answer.length > 10000) {
        return response.status(400).json({ message: 'Each answer must contain between 1 and 10,000 characters.' });
      }
      seenIds.add(item.questionId);
    }

    const result = await evaluatePrepAnswers({ category: session.category, questions: session.questions, answers });
    if (!result.success) return response.status(502).json({ message: result.error });

    const evaluationById = new Map(result.data.evaluations.map((item) => [item.questionId, item]));
    session.questions.forEach((question) => {
      const evaluation = evaluationById.get(String(question.id));
      question.userAnswer = answers.find((item) => item.questionId === String(question.id)).answer.trim();
      question.score = evaluation.score;
      question.correct = evaluation.correct;
      question.feedback = evaluation.feedback;
      question.weakAreas = evaluation.weakAreas;
    });
    session.finalScore = Math.round(session.questions.reduce((total, question) => total + question.score, 0) / session.questions.length);
    session.status = 'evaluated';
    session.evaluatedAt = new Date();
    await session.save();

    const weakAreas = [...new Set(session.questions.flatMap((question) => question.weakAreas))];
    return response.status(200).json({
      sessionId: session.id,
      category: session.category,
      finalScore: session.finalScore,
      weakAreas,
      evaluations: session.questions.map(({ id, prompt, userAnswer, score, correct, feedback, weakAreas: areas }) => ({
        questionId: id,
        prompt,
        userAnswer,
        score,
        correct,
        feedback,
        weakAreas: areas,
      })),
    });
  } catch (error) {
    if (error.statusCode === 503) return response.status(503).json({ message: error.message });
    return next(error);
  }
}
