import { unlink } from 'node:fs/promises';
import mongoose from 'mongoose';
import Resume from '../models/Resume.js';
import { extractResumeText } from '../services/resumeParsingService.js';
import { extractResumeData } from '../services/resumeExtractionService.js';
import { improveResumeSection } from '../services/sectionImprovementService.js';
import { analyzeAts } from '../services/atsService.js';
import { getResumeFilePath, saveUploadedResume } from '../services/resumeService.js';
import { fillProfileFromResume, profileResponse } from '../services/profileService.js';

export async function uploadResume(request, response, next) {
  if (!request.file) {
    return response.status(400).json({ message: 'Choose a PDF or DOCX resume to upload.' });
  }

  try {
    const resume = await saveUploadedResume(request.userId, request.file);
    return response.status(201).json({ resume });
  } catch (error) {
    try {
      await unlink(getResumeFilePath(request.file.filename));
    } catch {
      // The file may already be gone; keep the original database error.
    }
    return next(error);
  }
}

export async function parseResume(request, response, next) {
  if (!mongoose.isValidObjectId(request.params.resumeId)) {
    return response.status(400).json({ message: 'Resume id is invalid.' });
  }

  try {
    const resume = await Resume.findOne({ _id: request.params.resumeId, userId: request.userId });
    if (!resume) return response.status(404).json({ message: 'Resume not found.' });

    resume.rawText = await extractResumeText(
      getResumeFilePath(resume.storedName),
      resume.mimeType,
    );
    await resume.save();
    return response.status(200).json({ resume });
  } catch (error) {
    return next(error);
  }
}

export async function extractResume(request, response, next) {
  if (!mongoose.isValidObjectId(request.params.resumeId)) {
    return response.status(400).json({ message: 'Resume id is invalid.' });
  }

  try {
    const resume = await Resume.findOne({ _id: request.params.resumeId, userId: request.userId });
    if (!resume) return response.status(404).json({ message: 'Resume not found.' });
    if (!resume.rawText.trim()) {
      return response.status(400).json({ message: 'Parse the resume before requesting AI extraction.' });
    }

    const result = await extractResumeData(resume.rawText);
    if (!result.success) {
      return response.status(502).json({ message: result.error, data: result.data });
    }

    resume.extractedData = result.data;
    await resume.save();
    const user = await fillProfileFromResume(request.userId, result.data.personalInfo);
    return response.status(200).json({ resume, profile: user ? profileResponse(user) : null, user: user?.toJSON() });
  } catch (error) {
    return next(error);
  }
}

export async function improveResume(request, response, next) {
  if (!mongoose.isValidObjectId(request.params.resumeId)) {
    return response.status(400).json({ message: 'Resume id is invalid.' });
  }

  const body = request.body ?? {};
  const allowedSections = ['summary', 'skills', 'education', 'projects', 'experience'];
  if (typeof body.section !== 'string' || !allowedSections.includes(body.section)) {
    return response.status(400).json({ message: 'Choose summary, skills, education, projects, or experience.' });
  }
  if (body.jobDescription !== undefined && (typeof body.jobDescription !== 'string' || body.jobDescription.length > 10_000)) {
    return response.status(400).json({ message: 'Job description must be 10,000 characters or less.' });
  }

  try {
    const resume = await Resume.findOne({ _id: request.params.resumeId, userId: request.userId });
    if (!resume) return response.status(404).json({ message: 'Resume not found.' });

    const content = body.content ?? resume.extractedData?.[body.section];
    const result = await improveResumeSection(
      body.section,
      content,
      body.jobDescription || '',
      body.resumeContext || {},
    );
    if (!result.success) {
      const statusCode = result.error.startsWith('Add content') || result.error.includes('characters or less') ? 400 : 502;
      return response.status(statusCode).json({ message: result.error });
    }

    resume.set(`improvedSections.${body.section}`, {
      ...result.data,
      updatedAt: new Date(),
    });
    await resume.save();
    return response.status(200).json({ section: body.section, improvement: resume.improvedSections[body.section] });
  } catch (error) {
    return next(error);
  }
}

export async function analyzeResumeAts(request, response, next) {
  if (!mongoose.isValidObjectId(request.params.resumeId)) {
    return response.status(400).json({ message: 'Resume id is invalid.' });
  }

  const jobDescription = request.body?.jobDescription;
  if (typeof jobDescription !== 'string' || !jobDescription.trim() || jobDescription.length > 30_000) {
    return response.status(400).json({ message: 'Provide a job description of 30,000 characters or less.' });
  }
  const targetRole = request.body?.targetRole ?? '';
  if (typeof targetRole !== 'string' || targetRole.length > 160) {
    return response.status(400).json({ message: 'Target role must be 160 characters or less.' });
  }

  try {
    const resume = await Resume.findOne({ _id: request.params.resumeId, userId: request.userId });
    if (!resume) return response.status(404).json({ message: 'Resume not found.' });
    const result = analyzeAts({
      resume,
      jobDescription: `${targetRole.trim()}\n${jobDescription.trim()}`,
    });
    if (!result.success) return response.status(400).json({ message: result.error });

    resume.atsReports.push({ ...result.data, targetRole: targetRole.trim(), jobDescription: jobDescription.trim() });
    await resume.save();
    return response.status(201).json({ report: resume.atsReports[resume.atsReports.length - 1] });
  } catch (error) {
    return next(error);
  }
}

export async function getAtsReports(request, response, next) {
  if (!mongoose.isValidObjectId(request.params.resumeId)) {
    return response.status(400).json({ message: 'Resume id is invalid.' });
  }

  try {
    const resume = await Resume.findOne({ _id: request.params.resumeId, userId: request.userId })
      .select('atsReports');
    if (!resume) return response.status(404).json({ message: 'Resume not found.' });
    return response.status(200).json({ reports: resume.atsReports });
  } catch (error) {
    return next(error);
  }
}
