import { enroll, myCourses } from '../services/enrollment.service.js';
import { courseProgress } from '../services/progress.service.js';

export async function create(req, res) {
  res.status(201).json({ data: await enroll(req.user.id, req.validated.params.id) });
}
export async function mine(req, res) {
  res.json(await myCourses(req.user.id, req.validated.query));
}
export async function progress(req, res) {
  res.json({ data: await courseProgress(req.enrollment.cursoId, req.user.id) });
}
