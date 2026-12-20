import CareerReport from '../models/CareerReport.js';
import Job from '../models/Job.js';
import PrepSession from '../models/PrepSession.js';
import Resume from '../models/Resume.js';
import { scoreJobMatch } from '../services/jobMatchingService.js';

export async function getProgress(request, response, next) {
  try {
    const [resumes, resumeCount, sessions, latestReport] = await Promise.all([
      Resume.find({ userId: request.userId }).sort({ updatedAt: -1 }).limit(10)
        .select('originalName isBuilderOnly builderData extractedData.skills atsReports createdAt updatedAt'),
      Resume.countDocuments({ userId: request.userId }),
      PrepSession.find({ userId: request.userId }).sort({ createdAt: -1 }).limit(10)
        .select('category status finalScore createdAt'),
      CareerReport.findOne({ userId: request.userId }).sort({ generatedAt: -1 })
        .select('summary generatedAt roadmap'),
    ]);

    const latestResume = resumes[0] || null;
    const latestAtsReport = resumes.flatMap((resume) => resume.atsReports || [])
      .sort((first, second) => new Date(second.analyzedAt) - new Date(first.analyzedAt))[0] || null;
    const completedSessions = sessions.filter((session) => session.status === 'evaluated');
    const averagePracticeScore = completedSessions.length
      ? Math.round(completedSessions.reduce((total, session) => total + session.finalScore, 0) / completedSessions.length)
      : null;

    let jobMatches = [];
    const skills = [...new Set([
      ...(latestResume?.extractedData?.skills || []),
      ...(latestResume?.builderData?.skills || []),
    ])];
    if (skills.length) {
      const jobs = await Job.find({ isActive: true }).sort({ verifiedAt: -1 }).limit(200).lean();
      jobMatches = jobs.map((job) => ({
        externalId: job.externalId,
        title: job.title,
        company: job.company,
        applyUrl: job.applyUrl,
        ...scoreJobMatch(skills, job.skills),
      })).sort((first, second) => second.matchScore - first.matchScore).slice(0, 3);
    }

    return response.status(200).json({
      metrics: {
        resumeCount,
        estimatedAtsScore: latestAtsReport?.score ?? null,
        completedPracticeSessions: completedSessions.length,
        averagePracticeScore,
        latestJobMatchScore: jobMatches[0]?.matchScore ?? null,
      },
      latestResume: latestResume ? {
        id: latestResume.id,
        originalName: latestResume.originalName || latestResume.builderData?.personalInfo?.fullName || 'Untitled resume',
        updatedAt: latestResume.updatedAt,
        skills: skills.slice(0, 12),
        createdAt: latestResume.createdAt,
      } : null,
      recentResumes: resumes.map((resume) => ({
        id: resume.id,
        title: resume.builderData?.personalInfo?.fullName || resume.originalName || 'Untitled resume',
        profession: resume.builderData?.personalInfo?.profession || '',
        template: resume.builderData?.template || 'modern',
        updatedAt: resume.updatedAt,
        isBuilderOnly: resume.isBuilderOnly,
      })),
      milestones: {
        resumeUploaded: resumeCount > 0,
        skillsExtracted: skills.length > 0,
        atsAnalyzed: Boolean(latestAtsReport),
        practiceCompleted: completedSessions.length > 0,
        careerReportGenerated: Boolean(latestReport),
      },
      recentPractice: sessions.slice(0, 4).map((session) => ({
        id: session.id,
        category: session.category,
        status: session.status,
        score: session.finalScore,
        createdAt: session.createdAt,
      })),
      jobMatches,
      latestReport: latestReport ? { summary: latestReport.summary, generatedAt: latestReport.generatedAt } : null,
    });
  } catch (error) {
    return next(error);
  }
}
