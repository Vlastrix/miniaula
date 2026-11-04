import { enrollmentFor, lessonReference } from '../services/enrollment-access.service.js';

export async function courseEnrollment(req, res, next) {
  req.enrollment = await enrollmentFor(req.validated.params.id, req.user.id);
  next();
}

export async function lessonEnrollment(req, res, next) {
  req.lesson = await lessonReference(req.validated.params.id);
  req.enrollment = await enrollmentFor(req.lesson.cursoId, req.user.id);
  next();
}
