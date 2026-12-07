import { Router } from 'express';
import { evaluateAnswers, generateQuestions } from '../controllers/prepController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/:category/questions', requireAuth, generateQuestions);
router.post('/:sessionId/evaluate', requireAuth, evaluateAnswers);

export default router;
