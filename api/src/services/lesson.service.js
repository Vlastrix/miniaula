import { Leccion } from '../db/models.js';
import { ensure } from '../lib/errors.js';
import { withOwnedCourse } from './course-access.service.js';
import { persistOrder } from './lesson-order.service.js';
import { assertQuizEditable } from './quiz-integrity.service.js';

async function courseLesson(id, courseId, transaction) {
  const lesson = await Leccion.findOne({ where: { id, cursoId: courseId }, transaction });
  ensure(lesson, 404, 'LESSON_NOT_FOUND', 'La lección no existe.');
  return lesson;
}

export const createLesson = (courseId, userId, input) =>
  withOwnedCourse(courseId, userId, async (course, transaction) => {
    ensure(
      input.tipo !== 'cuestionario' || course.estado !== 'publicado',
      409,
      'DRAFT_REQUIRED',
      'Pasa el curso a borrador antes de agregar un cuestionario.',
    );
    const max = await Leccion.max('orden', { where: { cursoId: course.id }, transaction });
    return Leccion.create({ ...input, cursoId: course.id, orden: (max || 0) + 1 }, { transaction });
  });

export const updateLesson = (courseId, userId, id, input) =>
  withOwnedCourse(courseId, userId, async (course, transaction) => {
    const lesson = await courseLesson(id, course.id, transaction);
    ensure(
      lesson.tipo === input.tipo,
      409,
      'LESSON_TYPE_IMMUTABLE',
      'El tipo de una lección no se cambia. Crea una lección nueva.',
    );
    if (lesson.tipo === 'cuestionario' && lesson.notaMinima !== input.notaMinima)
      await assertQuizEditable(id, transaction);
    return lesson.update(input, { transaction });
  });

export const deleteLesson = (courseId, userId, id) =>
  withOwnedCourse(courseId, userId, async (course, transaction) => {
    const lesson = await courseLesson(id, course.id, transaction);
    if (lesson.tipo === 'cuestionario') await assertQuizEditable(id, transaction);
    const lessons = await Leccion.findAll({
      where: { cursoId: course.id },
      order: [['orden', 'ASC']],
      transaction,
    });
    ensure(
      course.estado !== 'publicado' || lessons.length > 1,
      409,
      'LAST_PUBLISHED_LESSON',
      'Pasa el curso a borrador antes de eliminar su última lección.',
    );
    await lesson.destroy({ transaction });
    await persistOrder(
      lessons.filter((item) => item.id !== id).map((item) => item.id),
      transaction,
    );
  });
