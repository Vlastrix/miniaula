import { Router } from 'express';
import { summary } from '../controllers/summary.controller.js';
import { authenticate, role } from '../middleware/auth.js';
import { courseOwner } from '../middleware/courseOwner.js';
import { validate } from '../middleware/validation.js';
import { idParams, paginationQuery } from '../schemas/course.schemas.js';

export const summaryRouter = Router();
summaryRouter.get(
  '/instructor/cursos/:id/resumen',
  authenticate,
  role('instructor'),
  validate({ params: idParams, query: paginationQuery }),
  courseOwner,
  summary,
);
