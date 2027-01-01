import mongoose from 'mongoose';
import Resume from '../models/Resume.js';
import { findResumeRelevantJobs } from '../services/jobDiscoveryService.js';

export async function getJobMatches(request, response, next) {
  const { resumeId } = request.query;
  if (resumeId !== undefined && (typeof resumeId !== 'string' || !mongoose.isValidObjectId(resumeId))) {
    return response.status(400).json({ message: 'Resume id is invalid.' });
  }

  try {
    const filter = { userId: request.userId };
    if (resumeId) filter._id = resumeId;
    const resume = await Resume.findOne(filter)
      .select('extractedData.skills builderData.skills')
      .sort({ updatedAt: -1 });
    if (!resume) return response.status(404).json({ message: 'Add skills to a resume before finding job matches.' });

    const skills = [...new Set([
      ...(resume.extractedData?.skills || []),
      ...(resume.builderData?.skills || []),
    ].filter((skill) => typeof skill === 'string').map((skill) => skill.trim()).filter(Boolean))];
    if (!skills.length) return response.status(400).json({ message: 'Add skills to your resume before finding job matches.' });

    const result = await findResumeRelevantJobs(skills);
    return response.status(200).json({ resumeId: resume.id, matches: result.matches, sources: result.sources });
  } catch (error) {
    if (error.statusCode) return response.status(error.statusCode).json({ message: error.message });
    return next(error);
  }
}
