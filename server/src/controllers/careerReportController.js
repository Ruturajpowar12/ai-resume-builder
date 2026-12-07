import mongoose from 'mongoose';
import CareerReport from '../models/CareerReport.js';
import PrepSession from '../models/PrepSession.js';
import Resume from '../models/Resume.js';
import { buildCareerReport } from '../services/careerReportService.js';

export async function createCareerReport(request, response, next) {
  const { resumeId } = request.body ?? {};
  if (resumeId !== undefined && (typeof resumeId !== 'string' || !mongoose.isValidObjectId(resumeId))) {
    return response.status(400).json({ message: 'Resume id is invalid.' });
  }

  try {
    const resumeFilter = { userId: request.userId };
    if (resumeId) resumeFilter._id = resumeId;
    const resume = await Resume.findOne(resumeFilter).sort({ createdAt: -1 });
    if (!resume) return response.status(404).json({ message: 'Upload a resume before generating a career report.' });

    const practiceSessions = await PrepSession.find({
      userId: request.userId,
      resumeId: resume.id,
      status: 'evaluated',
    }).sort({ evaluatedAt: -1 }).limit(10).select('category finalScore questions.topic questions.weakAreas');
    const atsReport = resume.atsReports?.[resume.atsReports.length - 1];
    const skills = Array.isArray(resume.extractedData?.skills) ? resume.extractedData.skills : [];
    const weakAreas = [...new Set(practiceSessions.flatMap((session) =>
      session.questions.flatMap((question) => question.weakAreas || [])))].slice(0, 30);

    const generated = await buildCareerReport({
      skills: skills.slice(0, 40),
      projects: (resume.extractedData?.projects || []).slice(0, 10).map((project) => ({
        name: project.name,
        technologies: project.technologies,
      })),
      latestAts: atsReport ? {
        estimatedScore: atsReport.score,
        missingKeywords: (atsReport.missingKeywords || []).slice(0, 30),
      } : null,
      practice: practiceSessions.map((session) => ({ category: session.category, score: session.finalScore })),
      weakAreas,
    });
    if (!generated.success) return response.status(502).json({ message: generated.error });

    const report = await CareerReport.create({
      userId: request.userId,
      resumeId: resume.id,
      ...generated.data,
      inputSummary: {
        skillCount: skills.length,
        atsReportCount: resume.atsReports?.length || 0,
        practiceSessionCount: practiceSessions.length,
      },
    });
    return response.status(201).json({ report });
  } catch (error) {
    if (error.statusCode === 503) return response.status(503).json({ message: error.message });
    return next(error);
  }
}

export async function getLatestCareerReport(request, response, next) {
  try {
    const report = await CareerReport.findOne({ userId: request.userId }).sort({ generatedAt: -1 });
    return response.status(200).json({ report });
  } catch (error) {
    return next(error);
  }
}
