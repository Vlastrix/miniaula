import { Op } from 'sequelize';
import { Leccion, Progreso } from '../db/models.js';
import { ensure } from '../lib/errors.js';

export async function courseQuiz(courseId, id, transaction) {
  const lesson = await Leccion.findOne({ where: { id, cursoId: courseId }, transaction });
  ensure(lesson, 404, 'LESSON_NOT_FOUND', 'La lección no existe.');
  ensure(lesson.tipo === 'cuestionario', 422, 'NOT_A_QUIZ', 'Esta lección no es un cuestionario.');
  return lesson;
}

export async function assertQuizEditable(id, transaction) {
  const attempts = await Progreso.count({
    where: { leccionId: id, intentos: { [Op.gt]: 0 } },
    transaction,
  });
  ensure(
    !attempts,
    409,
    'QUIZ_HAS_ATTEMPTS',
    'El cuestionario ya tiene intentos. Crea uno nuevo para cambiar su evaluación.',
  );
}
