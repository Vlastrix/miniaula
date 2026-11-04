import { courseSummary } from '../services/course-summary.service.js';

export async function summary(req, res) {
  res.json({ data: await courseSummary(req.course.id, req.user.id, req.validated.query) });
}
