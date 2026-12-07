import { Router } from 'express';
import { generateQuestions } from '../controllers/prepController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/:category/questions', requireAuth, generateQuestions);

export default router;
