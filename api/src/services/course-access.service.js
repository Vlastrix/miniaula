import { db, Curso, Leccion } from '../db/models.js';
import { ensure } from '../lib/errors.js';

function assertOwner(course, userId) {
  ensure(course, 404, 'COURSE_NOT_FOUND', 'El curso no existe.');
  ensure(course.instructorId === userId, 403, 'NOT_OWNER', 'No eres dueño de este curso.');
  return course;
}

export async function ownedCourse(id, userId) {
  return assertOwner(await Curso.findByPk(id), userId);
}

export async function ownedLesson(id, userId) {
  const lesson = await Leccion.findByPk(id);
  ensure(lesson, 404, 'LESSON_NOT_FOUND', 'La lección no existe.');
  await ownedCourse(lesson.cursoId, userId);
  return lesson;
}

export async function withOwnedCourse(id, userId, callback) {
  return db.transaction(async (transaction) => {
    // Serializa cambios de estado, lecciones y orden sobre el mismo curso.
    const course = await Curso.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    assertOwner(course, userId);
    return callback(course, transaction);
  });
}
