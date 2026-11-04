import { Leccion } from '../db/models.js';
import { ensure } from '../lib/errors.js';
import { withOwnedCourse } from './course-access.service.js';
import { persistOrder } from './lesson-order.service.js';

async function contentLesson(id, courseId, transaction) {
  const lesson = await Leccion.findOne({ where: { id, cursoId: courseId }, transaction });
  ensure(lesson, 404, 'LESSON_NOT_FOUND', 'La lección no existe.');
  ensure(
    lesson.tipo === 'contenido',
    422,
    'CONTENT_LESSON_REQUIRED',
    'Esta operación admite lecciones de contenido.',
  );
  return lesson;
}

export const createLesson = (courseId, userId, input) =>
  withOwnedCourse(courseId, userId, async (course, transaction) => {
    const max = await Leccion.max('orden', { where: { cursoId: course.id }, transaction });
    return Leccion.create({ ...input, cursoId: course.id, orden: (max || 0) + 1 }, { transaction });
  });

export const updateLesson = (courseId, userId, id, input) =>
  withOwnedCourse(courseId, userId, async (course, transaction) => {
    const lesson = await contentLesson(id, course.id, transaction);
    return lesson.update(input, { transaction });
  });

export const deleteLesson = (courseId, userId, id) =>
  withOwnedCourse(courseId, userId, async (course, transaction) => {
    const lesson = await contentLesson(id, course.id, transaction);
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
