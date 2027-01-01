import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import multer from 'multer';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const uploadDirectory = fileURLToPath(new URL('../../uploads/resumes/', import.meta.url));
mkdirSync(uploadDirectory, { recursive: true });

const allowedTypes = new Map([
  ['.pdf', 'application/pdf'],
  ['.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
]);

const storage = multer.diskStorage({
  destination: uploadDirectory,
  filename(request, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${randomUUID()}${extension}`);
  },
});

function fileFilter(_request, file, callback) {
  const extension = path.extname(file.originalname).toLowerCase();
  if (allowedTypes.get(extension) !== file.mimetype) {
    const error = new Error('Upload a PDF, DOCX, JPG, PNG, or WebP resume.');
    error.statusCode = 400;
    return callback(error);
  }
  return callback(null, true);
}

export const resumeUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

export { uploadDirectory };
