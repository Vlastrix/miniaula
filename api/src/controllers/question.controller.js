import * as questions from '../services/question.service.js';

export async function create(req, res) {
  res.status(201).json({
    data: await questions.createQuestion(
      req.lesson.cursoId,
      req.user.id,
      req.lesson.id,
      req.validated.body,
    ),
  });
}
export async function update(req, res) {
  res.json({
    data: await questions.updateQuestion(
      req.lesson.cursoId,
      req.user.id,
      req.question.id,
      req.validated.body,
    ),
  });
}
export async function remove(req, res) {
  await questions.deleteQuestion(req.lesson.cursoId, req.user.id, req.question.id);
  res.status(204).end();
}
