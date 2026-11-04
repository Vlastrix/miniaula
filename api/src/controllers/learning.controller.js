import { lessonContent, completeLesson } from '../services/learning.service.js';

export async function lesson(req, res) {
  res.json({ data: await lessonContent(req.user.id, req.lesson.id) });
}
export async function complete(req, res) {
  res.json({ data: await completeLesson(req.user.id, req.lesson.id) });
}
