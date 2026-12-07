import { Router } from 'express';
import { analyzeResumeAts, extractResume, getAtsReports, improveResume, parseResume, uploadResume } from '../controllers/resumeController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { resumeUpload } from '../middleware/resumeUpload.js';

const router = Router();

router.post('/upload', requireAuth, resumeUpload.single('resume'), uploadResume);
router.post('/:resumeId/parse', requireAuth, parseResume);
router.post('/:resumeId/extract', requireAuth, extractResume);
router.post('/:resumeId/improve', requireAuth, improveResume);
router.post('/:resumeId/ats', requireAuth, analyzeResumeAts);
router.get('/:resumeId/ats', requireAuth, getAtsReports);

export default router;
