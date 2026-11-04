import { Curso, Leccion, Inscripcion, Pregunta } from '../db/models.js';
import { editorLessons } from './editor-lessons.service.js';
import { ensure } from '../lib/errors.js';
import { withOwnedCourse } from './course-access.service.js';

export const createCourse = (userId, input) =>
  Curso.create({ ...input, instructorId: userId, estado: 'borrador' });

export const updateCourse = (id, userId, input) =>
  withOwnedCourse(id, userId, (course, transaction) => course.update(input, { transaction }));

export const editorDetail = (id, userId) =>
  withOwnedCourse(id, userId, async (course, transaction) => {
    const lecciones = await editorLessons(id, transaction);
    return { ...course.toJSON(), lecciones };
  });

export const changeState = (id, userId, estado) =>
  withOwnedCourse(id, userId, async (course, transaction) => {
    if (estado === 'publicado') {
      const count = await Leccion.count({ where: { cursoId: id }, transaction });
      ensure(count > 0, 422, 'EMPTY_COURSE', 'Agrega al menos una lección antes de publicar.');
      const quizzes = await Leccion.findAll({
        where: { cursoId: id, tipo: 'cuestionario' },
        transaction,
      });
      for (const quiz of quizzes) {
        const questions = await Pregunta.count({ where: { leccionId: quiz.id }, transaction });
        ensure(
          questions > 0,
          422,
          'EMPTY_QUIZ',
          'Cada cuestionario debe tener al menos una pregunta antes de publicar.',
        );
      }
    }
    return course.update({ estado }, { transaction });
  });

export const deleteCourse = (id, userId) =>
  withOwnedCourse(id, userId, async (course, transaction) => {
    const enrolled = await Inscripcion.count({ where: { cursoId: id }, transaction });
    ensure(
      !enrolled,
      409,
      'COURSE_HAS_STUDENTS',
      'El curso tiene inscritos. Archívalo en lugar de eliminarlo.',
    );
    await course.destroy({ transaction });
  });
