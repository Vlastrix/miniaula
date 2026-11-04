import { Curso, Usuario } from '../db/models.js';
import { lessonStates } from './progress-state.service.js';
import { withEnrollment } from './enrollment-access.service.js';

export async function progressSnapshot(enrollment, transaction) {
  const curso = await Curso.findByPk(enrollment.cursoId, {
    include: [{ model: Usuario, as: 'instructor', attributes: ['id', 'nombre'] }],
    transaction,
  });
  const lecciones = await lessonStates(enrollment, transaction);
  const completadas = lecciones.filter((lesson) => lesson.completada).length;
  const totalLecciones = lecciones.length;
  return {
    curso,
    lecciones,
    completadas,
    totalLecciones,
    porcentaje: totalLecciones ? Math.floor((completadas / totalLecciones) * 100) : 0,
    completado: totalLecciones > 0 && completadas === totalLecciones,
    siguienteLeccionId:
      lecciones.find((lesson) => lesson.desbloqueada && !lesson.completada)?.id ?? null,
  };
}

export const courseProgress = (courseId, userId) =>
  withEnrollment(courseId, userId, progressSnapshot);
