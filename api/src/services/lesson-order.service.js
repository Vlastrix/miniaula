import { Leccion } from '../db/models.js';
import { ensure } from '../lib/errors.js';
import { withOwnedCourse } from './course-access.service.js';

export async function persistOrder(ids, transaction) {
  // Dos fases evitan colisiones con UNIQUE(cursoId, orden) al intercambiar posiciones.
  for (const [index, id] of ids.entries()) {
    await Leccion.update({ orden: -(index + 1) }, { where: { id }, transaction });
  }
  for (const [index, id] of ids.entries()) {
    await Leccion.update({ orden: index + 1 }, { where: { id }, transaction });
  }
}

export const reorderLessons = (courseId, userId, ids) =>
  withOwnedCourse(courseId, userId, async (course, transaction) => {
    const lessons = await Leccion.findAll({
      where: { cursoId: course.id },
      attributes: ['id'],
      transaction,
    });
    ensure(
      new Set(ids).size === ids.length &&
        lessons.length === ids.length &&
        lessons.every((lesson) => ids.includes(lesson.id)),
      422,
      'INVALID_ORDER',
      'Envía todas las lecciones del curso una sola vez.',
    );
    await persistOrder(ids, transaction);
    return { leccionIds: ids };
  });
