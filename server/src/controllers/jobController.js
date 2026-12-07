import mongoose from 'mongoose';
import Job from '../models/Job.js';
import Resume from '../models/Resume.js';
import { scoreJobMatch } from '../services/jobMatchingService.js';

export async function getJobMatches(request, response, next) {
  const { resumeId } = request.query;
  if (typeof resumeId !== 'string' || !mongoose.isValidObjectId(resumeId)) {
    return response.status(400).json({ message: 'Provide a valid resumeId query parameter.' });
  }

  try {
    const resume = await Resume.findOne({ _id: resumeId, userId: request.userId })
      .select('extractedData.skills');
    if (!resume) return response.status(404).json({ message: 'Resume not found.' });

    const candidateSkills = resume.extractedData?.skills;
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
        applyUrl: job.applyUrl,
        sourceUrl: job.sourceUrl,
        sourceName: job.sourceName,
        verifiedAt: job.verifiedAt,
      },
      ...scoreJobMatch(candidateSkills, job.skills),
    }));

    matches.sort((first, second) => second.matchScore - first.matchScore);
    return response.status(200).json({ matches });
  } catch (error) {
    return next(error);
  }
}
