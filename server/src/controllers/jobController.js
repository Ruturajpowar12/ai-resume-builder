import mongoose from 'mongoose';
import Job from '../models/Job.js';
import Resume from '../models/Resume.js';
import { scoreJobMatch } from '../services/jobMatchingService.js';

export async function getJobMatches(request, response, next) {
  const { resumeId, skills } = request.query;
  if (resumeId !== undefined && (typeof resumeId !== 'string' || !mongoose.isValidObjectId(resumeId))) {
    return response.status(400).json({ message: 'Resume id is invalid.' });
  }
  if (skills !== undefined && (typeof skills !== 'string' || skills.length > 3000)) {
    return response.status(400).json({ message: 'Enter skills as comma-separated text (up to 3,000 characters).' });
  }

  try {
    const manualSkills = (skills || '').split(',').map((skill) => skill.trim()).filter(Boolean);
    const resumeFilter = { userId: request.userId };
    if (resumeId) resumeFilter._id = resumeId;
    else if (!manualSkills.length) {
      resumeFilter.$or = [
        { 'extractedData.skills.0': { $exists: true } },
        { 'builderData.skills.0': { $exists: true } },
      ];
    }
    const resume = await Resume.findOne(resumeFilter)
      .select('extractedData.skills builderData.skills')
      .sort({ updatedAt: -1 });
    if (resumeId && !resume) return response.status(404).json({ message: 'Resume not found.' });

    const candidateSkills = [...new Set([
      ...(resume?.extractedData?.skills || []),
      ...(resume?.builderData?.skills || []),
      ...manualSkills,
    ])];
    if (!Array.isArray(candidateSkills) || candidateSkills.length === 0) {
      return response.status(400).json({ message: 'Add skills to a resume or enter comma-separated skills to find job matches.' });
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
        applyUrl: job.applyUrl,
        sourceUrl: job.sourceUrl,
        sourceName: job.sourceName,
        verifiedAt: job.verifiedAt,
      },
      ...scoreJobMatch(candidateSkills, job.skills),
    }));

    matches.sort((first, second) => second.matchScore - first.matchScore);
    return response.status(200).json({ resumeId: resume?.id || null, skills: candidateSkills, jobCount: jobs.length, matches });
  } catch (error) {
    return next(error);
  }
}
