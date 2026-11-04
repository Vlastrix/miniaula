import { attemptQuiz } from '../services/quiz.service.js';

export async function attempt(req, res) {
  res.json({ data: await attemptQuiz(req.user.id, req.lesson.id, req.validated.body.respuestas) });
}
