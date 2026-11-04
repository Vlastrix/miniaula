import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../src/app.js';
import { config } from '../src/config.js';
import { Curso, Leccion, Usuario, Inscripcion, Progreso } from '../src/db/models.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();
const auth = (user) => ({
  Authorization: `Bearer ${jwt.sign({ version: user.sessionVersion }, config.jwtSecret, { subject: String(user.id), issuer: 'miniaula', expiresIn: '1h' })}`,
});

describe('Panel privado del instructor', () => {
  let teacher, otherTeacher, students, course, lessons;
  const ids = [];
  before(async () => {
    teacher = await Usuario.findOne({ where: { email: 'ana@miniaula.test' } });
    otherTeacher = await Usuario.findOne({ where: { email: 'diego@miniaula.test' } });
    students = await Promise.all(
      ['alex', 'sofia', 'mateo'].map((name) =>
        Usuario.findOne({ where: { email: `${name}@miniaula.test` } }),
      ),
    );
  });
  beforeEach(async () => {
    course = await Curso.create({
      titulo: 'Panel de prueba',
      descripcion: 'Curso del panel.',
      categoria: 'Pruebas',
      nivel: 'Inicial',
      instructorId: teacher.id,
    });
    ids.push(course.id);
    lessons = [];
    for (let order = 1; order <= 4; order += 1)
      lessons.push(
        await Leccion.create({
          cursoId: course.id,
          titulo: `Paso ${order}`,
          orden: order,
          tipo: order % 2 ? 'contenido' : 'cuestionario',
          contenido: 'Contenido reservado',
          notaMinima: 70,
        }),
      );
  });
  after(async () => {
    await Curso.destroy({ where: { id: ids } });
  });
  const summary = (query = '', user = teacher) =>
    request(app).get(`/api/instructor/cursos/${course.id}/resumen${query}`).set(auth(user));
  const enroll = (index) =>
    Inscripcion.create({ cursoId: course.id, estudianteId: students[index].id });
  async function saveProgress(enrollment, index, values = {}) {
    return Progreso.create({
      inscripcionId: enrollment.id,
      leccionId: lessons[index].id,
      completada: true,
      ...values,
    });
  }

  it('responde ceros y notas nulas sin estudiantes ni lecciones, también en borrador', async () => {
    await Leccion.destroy({ where: { cursoId: course.id } });
    const data = (await summary().expect(200)).body.data;
    assert.equal(data.curso.estado, 'borrador');
    assert.equal(data.inscritos, 0);
    assert.equal(data.progresoPromedio, 0);
    assert.equal(data.notaPromedio, null);
    assert.equal(data.leccionMayorDetencion, null);
    assert.deepEqual(data.lecciones, []);
    assert.deepEqual(data.estudiantes, {
      data: [],
      meta: { page: 1, limit: 9, total: 0, pages: 1 },
    });
  });

  it('mantiene el orden del temario y no inventa notas ni detenciones sin inscritos', async () => {
    const data = (await summary().expect(200)).body.data;
    assert.deepEqual(
      data.lecciones.map((lesson) => lesson.id),
      lessons.map((lesson) => lesson.id),
    );
    assert.ok(data.lecciones.every((lesson) => lesson.completados === 0 && lesson.detenidos === 0));
    assert.equal(data.leccionMayorDetencion, null);
    assert.equal(data.notaPromedio, null);
  });

  it('exige sesión, rol y propiedad sin revelar datos del curso ajeno', async () => {
    await request(app).get(`/api/instructor/cursos/${course.id}/resumen`).expect(401);
    for (const user of [otherTeacher, ...students]) {
      const response = await summary('', user).expect(403);
      assert.deepEqual(Object.keys(response.body), ['error']);
      assert.doesNotMatch(
        JSON.stringify(response.body),
        /Panel de prueba|Contenido reservado|estudiantes/,
      );
    }
    await request(app)
      .get('/api/instructor/cursos/2147483647/resumen')
      .set(auth(teacher))
      .expect(404);
  });

  it('valida params, query y body antes de consultar el resumen', async () => {
    for (const id of ['0', 'abc', '2147483648'])
      await request(app).get(`/api/instructor/cursos/${id}/resumen`).set(auth(teacher)).expect(422);
    for (const query of [
      '?page=0',
      '?limit=51',
      '?page=1.5',
      '?limit=x',
      `?estudianteId=${students[0].id}`,
      '?page=1&page=2',
    ])
      await summary(query).expect(422);
    await summary().send({ instructorId: otherTeacher.id }).expect(422);
  });

  it('calcula promedios exactos y usa la primera lección pendiente en empates', async () => {
    const first = await enroll(0);
    const second = await enroll(1);
    await enroll(2);
    await saveProgress(first, 0);
    await saveProgress(first, 1, { mejorNota: 80, intentos: 1 });
    await saveProgress(second, 0);
    await saveProgress(second, 1, { mejorNota: 40, intentos: 1, completada: false });
    const data = (await summary().expect(200)).body.data;
    assert.equal(data.inscritos, 3);
    assert.equal(data.progresoPromedio, 25);
    assert.equal(data.notaPromedio, 60);
    assert.deepEqual(
      data.estudiantes.data.map((student) => [student.porcentaje, student.notaPromedio]),
      [
        [50, 80],
        [25, 40],
        [0, null],
      ],
    );
    assert.deepEqual(data.leccionMayorDetencion, {
      id: lessons[0].id,
      titulo: lessons[0].titulo,
      estudiantes: 1,
    });
    assert.deepEqual(
      data.lecciones.map((lesson) => lesson.detenidos),
      [1, 1, 1, 0],
    );
    assert.doesNotMatch(
      JSON.stringify(data),
      /email|passwordHash|sessionVersion|contenido":|indiceCorrecto|preguntas|inscripcionId/,
    );
  });

  it('promedia mejores notas por evaluación rendida, sin promediar promedios de estudiantes', async () => {
    await lessons[1].update({ notaMinima: 50 });
    const first = await enroll(0),
      second = await enroll(1);
    for (let index = 0; index < 4; index += 1)
      await saveProgress(
        first,
        index,
        index % 2 ? { mejorNota: index === 1 ? 80 : 90, intentos: 2 } : {},
      );
    await saveProgress(second, 0);
    await saveProgress(second, 1, { mejorNota: 60, intentos: 1 });
    const data = (await summary().expect(200)).body.data;
    assert.equal(data.notaPromedio, 76.67);
    assert.equal(data.progresoPromedio, 75);
    assert.deepEqual(
      data.estudiantes.data.map((student) => student.notaPromedio),
      [85, 60],
    );
    assert.equal(data.estudiantes.data[0].completado, true);
    assert.equal(data.estudiantes.data[1].completado, false);
  });

  it('incluye un cero real, excluye notas sin intentos y no cuenta un cuestionario reprobado como completado', async () => {
    const first = await enroll(0);
    await saveProgress(first, 0, { mejorNota: 100, intentos: 1 });
    await saveProgress(first, 1, { mejorNota: 0, intentos: 1 });
    await saveProgress(first, 3, { mejorNota: 90, intentos: 0, completada: false });
    const data = (await summary().expect(200)).body.data;
    assert.equal(data.notaPromedio, 0);
    assert.equal(data.progresoPromedio, 25);
    assert.equal(data.lecciones[1].completados, 0);
    assert.equal(data.leccionMayorDetencion.id, lessons[1].id);
  });

  it('agrupa estudiantes por primera lección pendiente y elimina detenciones al completar todos', async () => {
    const first = await enroll(0),
      second = await enroll(1);
    await saveProgress(first, 0);
    await saveProgress(second, 0);
    let data = (await summary().expect(200)).body.data;
    assert.deepEqual(data.leccionMayorDetencion, {
      id: lessons[1].id,
      titulo: lessons[1].titulo,
      estudiantes: 2,
    });
    for (const enrollment of [first, second])
      for (let index = 1; index < 4; index += 1)
        await saveProgress(enrollment, index, index % 2 ? { mejorNota: 100, intentos: 1 } : {});
    data = (await summary().expect(200)).body.data;
    assert.equal(data.progresoPromedio, 100);
    assert.equal(data.leccionMayorDetencion, null);
    assert.ok(data.estudiantes.data.every((student) => student.completado));
  });

  it('pagina estudiantes sin alterar indicadores globales ni el orden estable', async () => {
    for (let index = 0; index < 3; index += 1) await enroll(index);
    const first = (await summary('?page=1&limit=1').expect(200)).body.data;
    const second = (await summary('?page=2&limit=1').expect(200)).body.data;
    const empty = (await summary('?page=99&limit=1').expect(200)).body.data;
    assert.equal(first.estudiantes.data[0].id, students[0].id);
    assert.equal(second.estudiantes.data[0].id, students[1].id);
    assert.deepEqual(second.estudiantes.meta, { page: 2, limit: 1, total: 3, pages: 3 });
    assert.deepEqual(empty.estudiantes.data, []);
    for (const data of [first, second, empty]) {
      assert.equal(data.inscritos, 3);
      assert.equal(data.progresoPromedio, 0);
      assert.equal(data.leccionMayorDetencion.estudiantes, 3);
    }
  });

  it('usa el temario vigente y redondea solo al final del progreso promedio', async () => {
    const first = await enroll(0);
    await saveProgress(first, 0);
    await lessons[3].destroy();
    let data = (await summary().expect(200)).body.data;
    assert.equal(data.progresoPromedio, 33.33);
    assert.equal(data.estudiantes.data[0].porcentaje, 33);
    await Leccion.destroy({ where: { cursoId: course.id } });
    data = (await summary().expect(200)).body.data;
    assert.equal(data.progresoPromedio, 0);
    assert.equal(data.leccionMayorDetencion, null);
    assert.equal(data.estudiantes.data[0].completado, false);
  });
});
