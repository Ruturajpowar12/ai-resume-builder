import path from 'node:path';
import Resume from '../models/Resume.js';
import { uploadDirectory } from '../middleware/resumeUpload.js';

export async function saveUploadedResume(userId, file) {
  return Resume.create({
    userId,
    originalName: path.basename(file.originalname).slice(0, 255),
    storedName: file.filename,
    mimeType: file.mimetype,
    fileSize: file.size,
  });
}

export function getResumeFilePath(storedName) {
  return path.join(uploadDirectory, storedName);
}
