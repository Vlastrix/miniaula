import { Progreso } from '../db/models.js';
import { ensure } from '../lib/errors.js';
import { withEnrollment, lessonReference } from './enrollment-access.service.js';
import { accessibleLesson } from './learning-access.service.js';
import { progressSnapshot } from './progress.service.js';

export async function lessonContent(userId, id) {
  const reference = await lessonReference(id);
  return withEnrollment(reference.cursoId, userId, async (enrollment, transaction) => {
    const { lesson, state } = await accessibleLesson(enrollment, id, transaction);
    return {
      ...state,
      cursoId: lesson.cursoId,
      contenido: lesson.contenido,
      videoUrl: lesson.videoUrl,
    };
  });
}

export async function withLearningLock(userId, id, callback) {
  const reference = await lessonReference(id);
  return withEnrollment(reference.cursoId, userId, async (enrollment, transaction) => {
    const { lesson } = await accessibleLesson(enrollment, id, transaction);
    const [state] = await Progreso.findOrCreate({
      where: { inscripcionId: enrollment.id, leccionId: id },
      defaults: { completada: false, intentos: 0 },
      transaction,
    });
    const result = await callback(lesson, state, transaction);
    const progreso = await progressSnapshot(enrollment, transaction);
    await enrollment.update({ completado: progreso.completado }, { transaction });
    return { ...result, progreso };
  });
}

export const completeLesson = (userId, id) =>
  withLearningLock(userId, id, async (lesson, state, transaction) => {
    ensure(
      lesson.tipo === 'contenido',
      422,
      'QUIZ_REQUIRES_PASS',
      'Para completar un cuestionario debes aprobarlo.',
    );
    await state.update({ completada: true }, { transaction });
    return { completada: true };
  });
