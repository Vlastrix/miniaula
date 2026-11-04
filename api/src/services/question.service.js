import { Pregunta } from '../db/models.js';
import { ensure } from '../lib/errors.js';
import { instructorQuestion } from '../serializers/question.js';
import { withOwnedCourse } from './course-access.service.js';
import { courseQuiz, assertQuizEditable } from './quiz-integrity.service.js';

async function editableQuestion(courseId, id, transaction) {
  const question = await Pregunta.findByPk(id, { transaction });
  ensure(question, 404, 'QUESTION_NOT_FOUND', 'La pregunta no existe.');
  const lesson = await courseQuiz(courseId, question.leccionId, transaction);
  await assertQuizEditable(lesson.id, transaction);
  return { question, lesson };
}

export const createQuestion = (courseId, userId, lessonId, input) =>
  withOwnedCourse(courseId, userId, async (course, transaction) => {
    await courseQuiz(course.id, lessonId, transaction);
    await assertQuizEditable(lessonId, transaction);
    const count = await Pregunta.count({ where: { leccionId: lessonId }, transaction });
    ensure(count < 100, 422, 'QUESTION_LIMIT', 'El cuestionario admite hasta 100 preguntas.');
    return instructorQuestion(
      await Pregunta.create({ ...input, leccionId: lessonId }, { transaction }),
    );
  });

export const updateQuestion = (courseId, userId, id, input) =>
  withOwnedCourse(courseId, userId, async (course, transaction) => {
    const { question } = await editableQuestion(course.id, id, transaction);
    return instructorQuestion(await question.update(input, { transaction }));
  });

export const deleteQuestion = (courseId, userId, id) =>
  withOwnedCourse(courseId, userId, async (course, transaction) => {
    const { question, lesson } = await editableQuestion(course.id, id, transaction);
    const count = await Pregunta.count({ where: { leccionId: lesson.id }, transaction });
    ensure(
      course.estado !== 'publicado' || count > 1,
      409,
      'LAST_QUIZ_QUESTION',
      'Pasa el curso a borrador antes de eliminar la última pregunta.',
    );
    await question.destroy({ transaction });
  });
