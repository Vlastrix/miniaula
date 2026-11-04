import { Op, fn, col } from 'sequelize';
import { Curso, Usuario, Leccion, Inscripcion } from '../db/models.js';
import { pageMeta, pageOptions } from '../lib/pagination.js';
import { ensure } from '../lib/errors.js';

const instructorInclude = { model: Usuario, as: 'instructor', attributes: ['id', 'nombre'] };
const syllabusFields = ['id', 'titulo', 'tipo', 'orden', 'notaMinima'];

async function countsByCourse(model, ids) {
  if (!ids.length) return new Map();
  const rows = await model.findAll({
    attributes: ['cursoId', [fn('COUNT', col('id')), 'total']],
    where: { cursoId: ids },
    group: ['cursoId'],
    raw: true,
  });
  return new Map(rows.map((row) => [row.cursoId, Number(row.total)]));
}

async function list(where, query, own = false) {
  const { rows, count } = await Curso.findAndCountAll({
    where,
    ...pageOptions(query),
    include: [instructorInclude],
    order: [['id', own ? 'DESC' : 'ASC']],
  });
  const ids = rows.map((course) => course.id);
  const lessons = await countsByCourse(Leccion, ids);
  const enrolled = own ? await countsByCourse(Inscripcion, ids) : null;
  const data = rows.map((course) => ({
    ...course.toJSON(),
    totalLecciones: lessons.get(course.id) || 0,
    ...(own ? { inscritos: enrolled.get(course.id) || 0 } : {}),
  }));
  return { data, meta: pageMeta(count, query) };
}

export function catalog(query) {
  const where = { estado: 'publicado' };
  if (query.q) where.titulo = { [Op.iLike]: `%${query.q.replace(/[\\%_]/g, '\\$&')}%` };
  if (query.categoria) where.categoria = query.categoria;
  return list(where, query);
}

export const ownCourses = (userId, query) => list({ instructorId: userId }, query, true);

export async function categories() {
  const rows = await Curso.findAll({
    attributes: ['categoria'],
    where: { estado: 'publicado' },
    group: ['categoria'],
    order: [['categoria', 'ASC']],
  });
  return rows.map((row) => row.categoria);
}

export async function courseDetail(id) {
  const course = await Curso.findOne({
    where: { id, estado: 'publicado' },
    include: [instructorInclude],
  });
  ensure(course, 404, 'COURSE_NOT_FOUND', 'El curso no está disponible.');
  const lecciones = await Leccion.findAll({
    where: { cursoId: id },
    attributes: syllabusFields,
    order: [['orden', 'ASC']],
  });
  return { ...course.toJSON(), lecciones };
}
