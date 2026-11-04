import { Router } from 'express';
import { health } from '../controllers/health.controller.js';
import { authRouter } from './auth.routes.js';
import { courseRouter } from './course.routes.js';
import { learningRouter } from './learning.routes.js';
import { quizRouter } from './quiz.routes.js';
import { summaryRouter } from './summary.routes.js';
import { validate } from '../middleware/validation.js';

export const router = Router();
router.get('/health', validate(), health);
router.use(authRouter);
router.use(courseRouter);
router.use(learningRouter);
router.use(quizRouter);
router.use(summaryRouter);
