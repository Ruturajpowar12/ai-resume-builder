import mongoose from 'mongoose';
import Job from '../models/Job.js';
import Resume from '../models/Resume.js';
import { scoreJobMatch } from '../services/jobMatchingService.js';

export async function getJobMatches(request, response, next) {
  const { resumeId } = request.query;
  if (resumeId !== undefined && (typeof resumeId !== 'string' || !mongoose.isValidObjectId(resumeId))) {
    return response.status(400).json({ message: 'Resume id is invalid.' });
  }

  try {
    const resumeFilter = {
      userId: request.userId,
      $or: [
        { 'extractedData.skills.0': { $exists: true } },
        { 'builderData.skills.0': { $exists: true } },
      ],
    };
    if (resumeId) resumeFilter._id = resumeId;
    const resume = await Resume.findOne(resumeFilter)
      .select('extractedData.skills builderData.skills')
      .sort({ updatedAt: -1 });
    if (!resume) return response.status(404).json({ message: 'Add skills to a resume before finding job matches.' });

    const candidateSkills = [...new Set([
      ...(resume.extractedData?.skills || []),
      ...(resume.builderData?.skills || []),
    ])];
    if (!Array.isArray(candidateSkills) || candidateSkills.length === 0) {
      return response.status(400).json({ message: 'Extract skills from the resume before finding job matches.' });
    }

    const jobs = await Job.find({ isActive: true }).sort({ verifiedAt: -1 }).limit(200).lean();
    const matches = jobs.map((job) => ({
      job: {
        id: job._id,
        externalId: job.externalId,
        title: job.title,
        company: job.company,
        location: job.location,
        employmentType: job.employmentType,
        category: job.category || 'technical',
        requiredSkills: job.skills,
        applyUrl: job.applyUrl,
        sourceUrl: job.sourceUrl,
        sourceName: job.sourceName,
        verifiedAt: job.verifiedAt,
      },
      ...scoreJobMatch(candidateSkills, job.skills),
    }));

    matches.sort((first, second) => second.matchScore - first.matchScore);
    return response.status(200).json({ resumeId: resume.id, jobCount: jobs.length, matches });
  } catch (error) {
    return next(error);
  }
}
