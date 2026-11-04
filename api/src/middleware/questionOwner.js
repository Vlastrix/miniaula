import { ownedQuestion } from '../services/question-access.service.js';

export async function questionOwner(req, res, next) {
  const { question, lesson } = await ownedQuestion(req.validated.params.id, req.user.id);
  req.question = question;
  req.lesson = lesson;
  next();
}
