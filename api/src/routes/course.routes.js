import { Router } from 'express';
import * as courses from '../controllers/course.controller.js';
import * as lessons from '../controllers/lesson.controller.js';
import { authenticate, role } from '../middleware/auth.js';
import { courseOwner, lessonOwner } from '../middleware/courseOwner.js';
import { validate } from '../middleware/validation.js';
import {
  catalogQuery,
  paginationQuery,
  idParams,
  courseBody,
  stateBody,
} from '../schemas/course.schemas.js';
import { contentLessonBody, orderBody } from '../schemas/lesson.schemas.js';

export const courseRouter = Router();
courseRouter.get('/cursos', validate({ query: catalogQuery }), courses.catalog);
courseRouter.get('/categorias', validate(), courses.categories);
courseRouter.get('/cursos/:id', validate({ params: idParams }), courses.detail);

const instructor = [authenticate, role('instructor')];
courseRouter.get(
  '/instructor/cursos',
  ...instructor,
  validate({ query: paginationQuery }),
  courses.ownCourses,
);
courseRouter.get(
  '/instructor/cursos/:id',
  ...instructor,
  validate({ params: idParams }),
  courseOwner,
  courses.editor,
);
courseRouter.post('/cursos', ...instructor, validate({ body: courseBody }), courses.create);
courseRouter.put(
  '/cursos/:id',
  ...instructor,
  validate({ params: idParams, body: courseBody }),
  courseOwner,
  courses.update,
);
courseRouter.patch(
  '/cursos/:id/estado',
  ...instructor,
  validate({ params: idParams, body: stateBody }),
  courseOwner,
  courses.state,
);
courseRouter.delete(
  '/cursos/:id',
  ...instructor,
  validate({ params: idParams }),
  courseOwner,
  courses.remove,
);
courseRouter.post(
  '/cursos/:id/lecciones',
  ...instructor,
  validate({ params: idParams, body: contentLessonBody }),
  courseOwner,
  lessons.create,
);
courseRouter.patch(
  '/cursos/:id/lecciones/orden',
  ...instructor,
  validate({ params: idParams, body: orderBody }),
  courseOwner,
  lessons.reorder,
);
courseRouter.put(
  '/lecciones/:id',
  ...instructor,
  validate({ params: idParams, body: contentLessonBody }),
  lessonOwner,
  lessons.update,
);
courseRouter.delete(
  '/lecciones/:id',
  ...instructor,
  validate({ params: idParams }),
  lessonOwner,
  lessons.remove,
);
