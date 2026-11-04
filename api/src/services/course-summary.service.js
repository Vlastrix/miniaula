import { Leccion, Inscripcion, Usuario, Progreso } from '../db/models.js';
import { withOwnedCourse } from './course-access.service.js';
import { courseStatistics } from '../lib/course-statistics.js';
import { pageMeta, pageOptions } from '../lib/pagination.js';

export const courseSummary = (id, userId, query) =>
  withOwnedCourse(id, userId, async (course, transaction) => {
    const lessons = await Leccion.findAll({
      where: { cursoId: id },
      attributes: ['id', 'titulo', 'tipo', 'orden', 'notaMinima'],
      order: [['orden', 'ASC']],
      transaction,
    });
    const enrollments = await Inscripcion.findAll({
      where: { cursoId: id },
      attributes: ['id'],
      order: [['id', 'ASC']],
      include: [
        { model: Usuario, as: 'estudiante', attributes: ['id', 'nombre'] },
        {
          model: Progreso,
          as: 'progresos',
          attributes: ['leccionId', 'completada', 'intentos', 'mejorNota'],
        },
      ],
      transaction,
    });
    const { estudiantes, ...summary } = courseStatistics(lessons, enrollments);
    const { offset, limit } = pageOptions(query);
    return {
      curso: { id: course.id, titulo: course.titulo, estado: course.estado },
      ...summary,
      estudiantes: {
        data: estudiantes.slice(offset, offset + limit),
        meta: pageMeta(estudiantes.length, query),
      },
    };
  });
