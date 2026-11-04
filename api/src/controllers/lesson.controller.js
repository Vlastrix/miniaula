import * as lessons from '../services/lesson.service.js';
import { reorderLessons } from '../services/lesson-order.service.js';

export async function create(req, res) {
  res
    .status(201)
    .json({ data: await lessons.createLesson(req.course.id, req.user.id, req.validated.body) });
}
export async function update(req, res) {
  res.json({
    data: await lessons.updateLesson(
      req.lesson.cursoId,
      req.user.id,
      req.lesson.id,
      req.validated.body,
    ),
  });
}
export async function remove(req, res) {
  await lessons.deleteLesson(req.lesson.cursoId, req.user.id, req.lesson.id);
  res.status(204).end();
}
export async function reorder(req, res) {
  res.json({
    data: await reorderLessons(req.course.id, req.user.id, req.validated.body.leccionIds),
  });
}
