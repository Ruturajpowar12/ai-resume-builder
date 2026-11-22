import { Router } from 'express';
import { uploadResume } from '../controllers/resumeController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { resumeUpload } from '../middleware/resumeUpload.js';

const router = Router();

router.post('/upload', requireAuth, resumeUpload.single('resume'), uploadResume);

export default router;
