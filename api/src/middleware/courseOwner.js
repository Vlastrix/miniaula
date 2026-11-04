import { ownedCourse, ownedLesson } from '../services/course-access.service.js';

export async function courseOwner(req, res, next) {
  req.course = await ownedCourse(req.validated.params.id, req.user.id);
  next();
}

export async function lessonOwner(req, res, next) {
  req.lesson = await ownedLesson(req.validated.params.id, req.user.id);
  next();
}
