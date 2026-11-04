import { Pregunta } from '../db/models.js';
import { ensure } from '../lib/errors.js';
import { ownedLesson } from './course-access.service.js';

export async function ownedQuestion(id, userId) {
  const question = await Pregunta.findByPk(id, { attributes: ['id', 'leccionId'] });
  ensure(question, 404, 'QUESTION_NOT_FOUND', 'La pregunta no existe.');
  const lesson = await ownedLesson(question.leccionId, userId);
  return { question, lesson };
}
