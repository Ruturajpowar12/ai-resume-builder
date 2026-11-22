import { unlink } from 'node:fs/promises';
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
