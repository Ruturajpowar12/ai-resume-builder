import mongoose from 'mongoose';
import PrepSession from '../models/PrepSession.js';
import Resume from '../models/Resume.js';
import { generatePrepQuestions } from '../services/prepService.js';

export async function generateQuestions(request, response, next) {
  const { category } = request.params;
  const { resumeId, count } = request.body ?? {};
  if (!['aptitude', 'technical', 'coding'].includes(category)) {
    return response.status(400).json({ message: 'Choose aptitude, technical, or coding preparation.' });
  }
  if (typeof resumeId !== 'string' || !mongoose.isValidObjectId(resumeId)) {
    return response.status(400).json({ message: 'Provide a valid resumeId.' });
  }
  if (count !== undefined && (!Number.isInteger(Number(count)) || Number(count) < 3 || Number(count) > 10)) {
    return response.status(400).json({ message: 'Question count must be between 3 and 10.' });
  }

  try {
    const resume = await Resume.findOne({ _id: resumeId, userId: request.userId })
      .select('extractedData.skills');
    if (!resume) return response.status(404).json({ message: 'Resume not found.' });

    const generated = await generatePrepQuestions({
      category,
      skills: resume.extractedData?.skills,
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
