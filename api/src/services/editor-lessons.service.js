import { Op } from 'sequelize';
import { Leccion, Pregunta, Progreso } from '../db/models.js';
import { instructorQuestion } from '../serializers/question.js';

export async function editorLessons(courseId, transaction) {
  const lessons = await Leccion.findAll({
    where: { cursoId: courseId },
    order: [['orden', 'ASC']],
    transaction,
  });
  const ids = lessons.map((lesson) => lesson.id);
  const questions = await Pregunta.findAll({
    where: { leccionId: ids },
    attributes: ['id', 'leccionId', 'enunciado', 'opciones', 'indiceCorrecto'],
    order: [['id', 'ASC']],
    transaction,
  });
  const attempted = await Progreso.findAll({
    where: { leccionId: ids, intentos: { [Op.gt]: 0 } },
    attributes: ['leccionId'],
    group: ['leccionId'],
    transaction,
  });
  const started = new Set(attempted.map((progress) => progress.leccionId));
  return lessons.map((lesson) => ({
    ...lesson.toJSON(),
    tieneIntentos: started.has(lesson.id),
    // Esta representación solo sale por el editor protegido del instructor dueño.
    preguntas: questions
      .filter((question) => question.leccionId === lesson.id)
      .map(instructorQuestion),
  }));
}
