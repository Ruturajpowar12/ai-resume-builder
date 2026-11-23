import { unlink } from 'node:fs/promises';
import mongoose from 'mongoose';
import Resume from '../models/Resume.js';
import { extractResumeText } from '../services/resumeParsingService.js';
import { extractResumeData } from '../services/resumeExtractionService.js';
import { getResumeFilePath, saveUploadedResume } from '../services/resumeService.js';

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
    return response.status(200).json({ resume });
  } catch (error) {
    return next(error);
  }
}
