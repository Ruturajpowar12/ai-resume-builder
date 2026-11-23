import { Router } from 'express';
import { extractResume, parseResume, uploadResume } from '../controllers/resumeController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { resumeUpload } from '../middleware/resumeUpload.js';

const router = Router();

router.post('/upload', requireAuth, resumeUpload.single('resume'), uploadResume);
router.post('/:resumeId/parse', requireAuth, parseResume);
router.post('/:resumeId/extract', requireAuth, extractResume);

export default router;
