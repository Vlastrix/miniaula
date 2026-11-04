import { db, Curso, Inscripcion, Leccion } from '../db/models.js';
import { ensure } from '../lib/errors.js';

export async function enrollmentFor(courseId, userId, options = {}) {
  const course = await Curso.findByPk(courseId, { attributes: ['id'], ...options });
  ensure(course, 404, 'COURSE_NOT_FOUND', 'El curso no existe.');
  const enrollment = await Inscripcion.findOne({
    where: { cursoId: courseId, estudianteId: userId },
    ...options,
  });
  ensure(enrollment, 403, 'NOT_ENROLLED', 'Debes estar inscrito en este curso.');
  return enrollment;
}

export async function lessonReference(id) {
  const lesson = await Leccion.findByPk(id, { attributes: ['id', 'cursoId'] });
  ensure(lesson, 404, 'LESSON_NOT_FOUND', 'La lección no existe.');
  return lesson;
}

export async function withEnrollment(courseId, userId, callback) {
  return db.transaction(async (transaction) => {
    // Mismo orden de bloqueo que edición e inscripción: curso, después inscripción.
    const course = await Curso.findByPk(courseId, { transaction, lock: transaction.LOCK.UPDATE });
    ensure(course, 404, 'COURSE_NOT_FOUND', 'El curso no existe.');
    const enrollment = await enrollmentFor(courseId, userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    return callback(enrollment, transaction);
  });
}
