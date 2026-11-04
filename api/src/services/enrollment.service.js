import { db, Curso, Inscripcion } from '../db/models.js';
import { ensure } from '../lib/errors.js';
import { pageMeta, pageOptions } from '../lib/pagination.js';
import { courseProgress } from './progress.service.js';

export async function enroll(userId, courseId) {
  return db.transaction(async (transaction) => {
    const course = await Curso.findByPk(courseId, { transaction, lock: transaction.LOCK.UPDATE });
    ensure(course, 404, 'COURSE_NOT_FOUND', 'El curso no existe.');
    ensure(
      course.estado === 'publicado',
      409,
      'COURSE_NOT_PUBLISHED',
      'Solo puedes inscribirte en cursos publicados.',
    );
    const existing = await Inscripcion.findOne({
      where: { cursoId: courseId, estudianteId: userId },
      transaction,
    });
    ensure(!existing, 409, 'ALREADY_ENROLLED', 'Ya estás inscrito en este curso.');
    return Inscripcion.create({ cursoId: courseId, estudianteId: userId }, { transaction });
  });
}

export async function myCourses(userId, query) {
  const { rows, count } = await Inscripcion.findAndCountAll({
    where: { estudianteId: userId },
    ...pageOptions(query),
    order: [['id', 'DESC']],
  });
  const data = await Promise.all(
    rows.map(async (enrollment) => ({
      id: enrollment.id,
      fechaInscripcion: enrollment.fechaInscripcion,
      ...(await courseProgress(enrollment.cursoId, userId)),
    })),
  );
  return { data, meta: pageMeta(count, query) };
}
