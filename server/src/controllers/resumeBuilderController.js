import { randomBytes } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import mongoose from 'mongoose';
import CareerReport from '../models/CareerReport.js';
import PrepSession from '../models/PrepSession.js';
import Resume from '../models/Resume.js';
import { validateBuilderData } from '../services/resumeBuilderService.js';
import { getResumeFilePath } from '../services/resumeService.js';

export function applyVisibility(resume, visibility) {
  const wasPublic = resume.visibility === 'public';
  resume.visibility = visibility;
  if (visibility === 'public' && (!wasPublic || !resume.publicShareId)) {
    resume.publicShareId = randomBytes(24).toString('hex');
  } else if (visibility === 'private') {
    resume.publicShareId = undefined;
  }
}

export async function createBuilderResume(request, response, next) {
  try {
    const resume = await Resume.create({
      userId: request.userId,
      isBuilderOnly: true,
      storedName: `builder-${randomBytes(18).toString('hex')}`,
    });
    return response.status(201).json({ resume });
  } catch (error) {
    return next(error);
  }
}

export async function getBuilderResume(request, response, next) {
  if (!mongoose.isValidObjectId(request.params.resumeId)) {
    return response.status(400).json({ message: 'Resume id is invalid.' });
  }
  try {
    const resume = await Resume.findOne({ _id: request.params.resumeId, userId: request.userId })
      .select('builderData visibility publicShareId originalName extractedData rawText');
    if (!resume) return response.status(404).json({ message: 'Resume not found.' });
    return response.status(200).json({ resume });
  } catch (error) {
    return next(error);
  }
}

export async function saveBuilderResume(request, response, next) {
  if (!mongoose.isValidObjectId(request.params.resumeId)) {
    return response.status(400).json({ message: 'Resume id is invalid.' });
  }
  const normalized = validateBuilderData(request.body?.data);
  if (!normalized.success) return response.status(400).json({ message: normalized.error });
  const visibility = request.body?.visibility ?? 'private';
  if (!['private', 'public'].includes(visibility)) {
    return response.status(400).json({ message: 'Visibility must be private or public.' });
  }

  try {
    const resume = await Resume.findOne({ _id: request.params.resumeId, userId: request.userId });
    if (!resume) return response.status(404).json({ message: 'Resume not found.' });
    resume.builderData = normalized.data;
    applyVisibility(resume, visibility);
    await resume.save();
    return response.status(200).json({
      resume,
      shareId: resume.visibility === 'public' ? resume.publicShareId : null,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateResumeVisibility(request, response, next) {
  if (!mongoose.isValidObjectId(request.params.resumeId)) {
    return response.status(400).json({ message: 'Resume id is invalid.' });
  }
  const visibility = request.body?.visibility;
  if (!['private', 'public'].includes(visibility)) {
    return response.status(400).json({ message: 'Visibility must be private or public.' });
  }

  try {
    const resume = await Resume.findOne({ _id: request.params.resumeId, userId: request.userId });
    if (!resume) return response.status(404).json({ message: 'Resume not found.' });
    applyVisibility(resume, visibility);
    await resume.save();
    return response.status(200).json({
      visibility: resume.visibility,
      shareId: resume.visibility === 'public' ? resume.publicShareId : null,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteResume(request, response, next) {
  if (!mongoose.isValidObjectId(request.params.resumeId)) {
    return response.status(400).json({ message: 'Resume id is invalid.' });
  }

  try {
    const resume = await Resume.findOne({ _id: request.params.resumeId, userId: request.userId });
    if (!resume) return response.status(404).json({ message: 'Resume not found.' });

    await Promise.all([
      CareerReport.deleteMany({ resumeId: resume._id, userId: request.userId }),
      PrepSession.deleteMany({ resumeId: resume._id, userId: request.userId }),
    ]);
    await resume.deleteOne();

    if (!resume.isBuilderOnly && resume.storedName) {
      try {
        await unlink(getResumeFilePath(resume.storedName));
      } catch (error) {
        if (error.code !== 'ENOENT') return next(error);
      }
    }

    return response.status(200).json({ message: 'Resume deleted.' });
  } catch (error) {
    return next(error);
  }
}

export async function getPublicResume(request, response, next) {
  const { shareId } = request.params;
  if (!/^[a-f0-9]{48}$/.test(shareId)) {
    return response.status(404).json({ message: 'Public resume not found.' });
  }
  try {
    const resume = await Resume.findOne({ publicShareId: shareId, visibility: 'public' })
      .select('builderData');
    if (!resume) return response.status(404).json({ message: 'Public resume not found.' });
    return response.status(200).json({ resume: { builderData: resume.builderData } });
  } catch (error) {
    return next(error);
  }
}
