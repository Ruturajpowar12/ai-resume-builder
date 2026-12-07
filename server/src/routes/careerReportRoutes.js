import { Router } from 'express';
import { createCareerReport, getLatestCareerReport } from '../controllers/careerReportController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/latest', requireAuth, getLatestCareerReport);
router.post('/generate', requireAuth, createCareerReport);

export default router;
