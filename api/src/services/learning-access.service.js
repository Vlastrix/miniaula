import { Leccion } from '../db/models.js';
import { ensure } from '../lib/errors.js';
import { lessonStates } from './progress-state.service.js';

export async function accessibleLesson(enrollment, id, transaction) {
  const states = await lessonStates(enrollment, transaction);
  const state = states.find((lesson) => lesson.id === id);
  ensure(state, 404, 'LESSON_NOT_FOUND', 'La lección no existe.');
  ensure(
    state.desbloqueada,
    403,
    'LESSON_LOCKED',
    'Completa y aprueba los pasos anteriores para continuar.',
  );
  // El contenido se consulta después de autorizar, dentro del bloqueo del curso.
  const lesson = await Leccion.findOne({ where: { id, cursoId: enrollment.cursoId }, transaction });
  ensure(lesson, 404, 'LESSON_NOT_FOUND', 'La lección no existe.');
  return { lesson, state };
}
