import { Router } from 'express';
import { getJobMatches } from '../controllers/jobController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/matches', requireAuth, getJobMatches);

export default router;
