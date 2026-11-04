import { Router } from 'express';
import * as questions from '../controllers/question.controller.js';
import { attempt } from '../controllers/quiz.controller.js';
import { authenticate, role } from '../middleware/auth.js';
import { lessonOwner } from '../middleware/courseOwner.js';
import { questionOwner } from '../middleware/questionOwner.js';
import { lessonEnrollment } from '../middleware/enrollment.js';
import { validate } from '../middleware/validation.js';
import { idParams } from '../schemas/course.schemas.js';
import { questionBody, attemptBody } from '../schemas/quiz.schemas.js';

export const quizRouter = Router();
const instructor = [authenticate, role('instructor')];
quizRouter.post(
  '/lecciones/:id/preguntas',
  ...instructor,
  validate({ params: idParams, body: questionBody }),
  lessonOwner,
  questions.create,
);
quizRouter.put(
  '/preguntas/:id',
  ...instructor,
  validate({ params: idParams, body: questionBody }),
  questionOwner,
  questions.update,
);
quizRouter.delete(
  '/preguntas/:id',
  ...instructor,
  validate({ params: idParams }),
  questionOwner,
  questions.remove,
);
quizRouter.post(
  '/lecciones/:id/intentos',
  authenticate,
  role('estudiante'),
  validate({ params: idParams, body: attemptBody }),
  lessonEnrollment,
  attempt,
);
