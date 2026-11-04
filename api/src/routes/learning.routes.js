import { Router } from 'express';
import * as enrollment from '../controllers/enrollment.controller.js';
import * as learning from '../controllers/learning.controller.js';
import { authenticate, role } from '../middleware/auth.js';
import { courseEnrollment, lessonEnrollment } from '../middleware/enrollment.js';
import { validate } from '../middleware/validation.js';
import { idParams, paginationQuery } from '../schemas/course.schemas.js';

export const learningRouter = Router();
const student = [authenticate, role('estudiante')];
const withId = validate({ params: idParams });
learningRouter.post('/cursos/:id/inscripcion', ...student, withId, enrollment.create);
learningRouter.get(
  '/inscripciones/mias',
  ...student,
  validate({ query: paginationQuery }),
  enrollment.mine,
);
learningRouter.get(
  '/cursos/:id/progreso',
  ...student,
  withId,
  courseEnrollment,
  enrollment.progress,
);
learningRouter.get('/lecciones/:id', ...student, withId, lessonEnrollment, learning.lesson);
learningRouter.post(
  '/lecciones/:id/completar',
  ...student,
  withId,
  lessonEnrollment,
  learning.complete,
);
