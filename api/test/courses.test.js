import { before, beforeEach, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../src/app.js';
import { Curso, Leccion, Usuario, Inscripcion } from '../src/db/models.js';
import { config } from '../src/config.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();
const courseInput = {
  titulo: 'Curso de pruebas',
  descripcion: 'Una descripción.',
  categoria: 'Pruebas',
  nivel: 'Inicial',
};
const lessonInput = {
  titulo: 'Primer paso',
  contenido: 'Contenido reservado',
  videoUrl: 'https://example.com/video',
};
const tokenFor = (user) =>
  jwt.sign({ version: user.sessionVersion }, config.jwtSecret, {
    subject: String(user.id),
    issuer: 'miniaula',
    expiresIn: '1h',
  });
const auth = (user) => ({ Authorization: `Bearer ${tokenFor(user)}` });

describe('Cursos, catálogo y lecciones de contenido', () => {
  let teacher, other, student, course;
  const createdIds = [];
  before(async () => {
    teacher = await Usuario.findOne({ where: { email: 'ana@miniaula.test' } });
    other = await Usuario.findOne({ where: { email: 'diego@miniaula.test' } });
    student = await Usuario.findOne({ where: { email: 'alex@miniaula.test' } });
  });
  beforeEach(async () => {
    course = await Curso.create({ ...courseInput, instructorId: teacher.id });
    createdIds.push(course.id);
  });
  after(async () => {
    await Curso.destroy({ where: { id: createdIds } });
  });
  const addLesson = (extra = {}) =>
    Leccion.create({ ...lessonInput, tipo: 'contenido', orden: 1, cursoId: course.id, ...extra });

  it('crea en borrador y rechaza propietario o estado inyectados', async () => {
    const response = await request(app)
      .post('/api/cursos')
      .set(auth(teacher))
      .send(courseInput)
      .expect(201);
    createdIds.push(response.body.data.id);
    assert.equal(response.body.data.estado, 'borrador');
    assert.equal(response.body.data.instructorId, teacher.id);
    for (const extra of [{ estado: 'publicado' }, { instructorId: other.id }]) {
      await request(app)
        .post('/api/cursos')
        .set(auth(teacher))
        .send({ ...courseInput, ...extra })
        .expect(422);
    }
  });

  it('exige sesión y rol de instructor en las operaciones privadas', async () => {
    for (const headers of [null, auth(student)]) {
      const expected = headers ? 403 : 401;
      for (const [method, path, body] of [
        ['post', '/api/cursos', courseInput],
        ['get', '/api/instructor/cursos'],
        ['get', `/api/instructor/cursos/${course.id}`],
        ['patch', `/api/cursos/${course.id}/estado`, { estado: 'publicado' }],
        ['delete', `/api/cursos/${course.id}`],
        ['post', `/api/cursos/${course.id}/lecciones`, lessonInput],
      ]) {
        const operation = request(app)[method](path);
        if (headers) operation.set(headers);
        if (body) operation.send(body);
        await operation.expect(expected);
      }
    }
  });

  it('valida params, query, campos de curso y cuerpo antes del controlador', async () => {
    for (const query of [
      'page=0',
      'limit=51',
      'page=1.5',
      'estado=borrador',
      'q=' + 'a'.repeat(161),
    ]) {
      await request(app).get(`/api/cursos?${query}`).expect(422);
    }
    for (const id of ['abc', '0', '-1', '2147483648'])
      await request(app).get(`/api/cursos/${id}`).expect(422);
    for (const changes of [
      { titulo: ' ' },
      { descripcion: '' },
      { categoria: '' },
      { nivel: 'Experto' },
    ]) {
      const response = await request(app)
        .put(`/api/cursos/${course.id}`)
        .set(auth(teacher))
        .send({ ...courseInput, ...changes })
        .expect(422);
      assert.equal(response.body.error.code, 'VALIDATION_ERROR');
      assert.ok(response.body.error.details.length);
    }
  });

  it('solo publica con una lección y oculta borradores y archivados del catálogo y detalle', async () => {
    await request(app)
      .patch(`/api/cursos/${course.id}/estado`)
      .set(auth(teacher))
      .send({ estado: 'publicado' })
      .expect(422);
    await request(app).get(`/api/cursos/${course.id}`).expect(404);
    await addLesson();
    await request(app)
      .patch(`/api/cursos/${course.id}/estado`)
      .set(auth(teacher))
      .send({ estado: 'publicado' })
      .expect(200);
    const found = await request(app).get('/api/cursos?categoria=Pruebas').expect(200);
    assert.ok(found.body.data.some((item) => item.id === course.id));
    await request(app)
      .patch(`/api/cursos/${course.id}/estado`)
      .set(auth(teacher))
      .send({ estado: 'archivado' })
      .expect(200);
    await request(app).get(`/api/cursos/${course.id}`).expect(404);
    const hidden = await request(app).get('/api/cursos?categoria=Pruebas').expect(200);
    assert.ok(!hidden.body.data.some((item) => item.id === course.id));
  });

  it('busca títulos sin distinguir mayúsculas, filtra categoría y pagina con metadatos', async () => {
    const ids = [];
    for (const titulo of ['Sonda Única A', 'Sonda Única B', 'Sonda 100% literal']) {
      const item = await Curso.create({
        ...courseInput,
        titulo,
        estado: 'publicado',
        instructorId: teacher.id,
      });
      createdIds.push(item.id);
      ids.push(item.id);
    }
    const response = await request(app)
      .get('/api/cursos')
      .query({ q: 'sonda única', categoria: 'Pruebas', limit: 1, page: 2 })
      .expect(200);
    assert.deepEqual(response.body.meta, { total: 2, page: 2, limit: 1, pages: 2 });
    assert.equal(response.body.data[0].id, ids[1]);
    assert.equal(response.body.data[0].instructor.nombre, teacher.nombre);
    assert.equal(response.body.data[0].totalLecciones, 0);
    const literal = await request(app).get('/api/cursos').query({ q: '100%' }).expect(200);
    assert.equal(literal.body.meta.total, 1);
    const empty = await request(app).get('/api/cursos?categoria=inexistente').expect(200);
    assert.deepEqual(empty.body.data, []);
    assert.equal(empty.body.meta.pages, 1);
  });

  it('el temario público nunca entrega texto, video, preguntas ni datos privados', async () => {
    await addLesson();
    await course.update({ estado: 'publicado' });
    const response = await request(app).get(`/api/cursos/${course.id}`).expect(200);
    assert.equal(response.body.data.lecciones[0].titulo, lessonInput.titulo);
    assert.doesNotMatch(
      JSON.stringify(response.body),
      /contenido":|videoUrl|preguntas|indiceCorrecto|passwordHash|sessionVersion|email/,
    );
    assert.equal(response.body.data.lecciones[0].orden, 1);
  });

  it('lista solo cursos propios y categorías de cursos publicados', async () => {
    const result = await request(app)
      .get('/api/instructor/cursos?limit=50')
      .set(auth(teacher))
      .expect(200);
    assert.ok(result.body.data.some((item) => item.id === course.id));
    assert.ok(result.body.data.every((item) => item.instructorId === teacher.id));
    assert.equal(typeof result.body.data[0].inscritos, 'number');
    await course.update({ categoria: 'Categoría privada' });
    const categories = await request(app).get('/api/categorias').expect(200);
    assert.ok(!categories.body.data.includes('Categoría privada'));
  });

  it('impide leer el editor y modificar cursos y lecciones del otro instructor', async () => {
    const lesson = await addLesson();
    for (const [method, path, body] of [
      ['get', `/api/instructor/cursos/${course.id}`],
      ['put', `/api/cursos/${course.id}`, courseInput],
      ['delete', `/api/cursos/${course.id}`],
      ['patch', `/api/cursos/${course.id}/estado`, { estado: 'archivado' }],
      ['post', `/api/cursos/${course.id}/lecciones`, lessonInput],
      ['patch', `/api/cursos/${course.id}/lecciones/orden`, { leccionIds: [lesson.id] }],
      ['put', `/api/lecciones/${lesson.id}`, lessonInput],
      ['delete', `/api/lecciones/${lesson.id}`],
    ]) {
      const operation = request(app)[method](path).set(auth(other));
      if (body) operation.send(body);
      await operation.expect(403);
    }
    assert.ok(await Leccion.findByPk(lesson.id));
  });

  it('edita metadatos y responde 404 para recursos inexistentes', async () => {
    const result = await request(app)
      .put(`/api/cursos/${course.id}`)
      .set(auth(teacher))
      .send({ ...courseInput, titulo: ' Título nuevo ' })
      .expect(200);
    assert.equal(result.body.data.titulo, 'Título nuevo');
    await request(app).get('/api/instructor/cursos/2147483647').set(auth(teacher)).expect(404);
    await request(app).delete('/api/lecciones/2147483647').set(auth(teacher)).expect(404);
  });

  it('crea y edita texto o video, y rechaza enlaces inseguros y campos internos', async () => {
    const created = await request(app)
      .post(`/api/cursos/${course.id}/lecciones`)
      .set(auth(teacher))
      .send(lessonInput)
      .expect(201);
    const lesson = created.body.data;
    assert.equal(lesson.orden, 1);
    await request(app)
      .put(`/api/lecciones/${lesson.id}`)
      .set(auth(teacher))
      .send({ titulo: 'Solo video', videoUrl: 'https://example.com/video' })
      .expect(200);
    for (const changes of [
      { contenido: '', videoUrl: '' },
      { videoUrl: 'javascript:alert(1)' },
      { videoUrl: 'ftp://example.com' },
      { orden: 99 },
      { cursoId: 1 },
      { notaMinima: 70 },
    ]) {
      await request(app)
        .put(`/api/lecciones/${lesson.id}`)
        .set(auth(teacher))
        .send({ ...lessonInput, ...changes })
        .expect(422);
    }
    const editor = await request(app)
      .get(`/api/instructor/cursos/${course.id}`)
      .set(auth(teacher))
      .expect(200);
    assert.equal(editor.body.data.lecciones[0].videoUrl, lessonInput.videoUrl);
  });

  it('reordena todas las lecciones sin colisiones y rechaza duplicados, faltantes y ajenas', async () => {
    const first = await addLesson();
    const second = await addLesson({ titulo: 'Segundo', orden: 2 });
    const path = `/api/cursos/${course.id}/lecciones/orden`;
    for (const ids of [[first.id], [first.id, first.id], [first.id, 2147483647]]) {
      await request(app).patch(path).set(auth(teacher)).send({ leccionIds: ids }).expect(422);
    }
    await request(app)
      .patch(path)
      .set(auth(teacher))
      .send({ leccionIds: [second.id, first.id] })
      .expect(200);
    const lessons = await Leccion.findAll({
      where: { cursoId: course.id },
      order: [['orden', 'ASC']],
    });
    assert.deepEqual(
      lessons.map((item) => [item.id, item.orden]),
      [
        [second.id, 1],
        [first.id, 2],
      ],
    );
    const failed = await request(app)
      .patch(path)
      .set(auth(teacher))
      .send({ leccionIds: [first.id, first.id] })
      .expect(422);
    assert.equal(failed.body.error.code, 'INVALID_ORDER');
    await second.reload();
    assert.equal(second.orden, 1);
  });

  it('serializa altas concurrentes y mantiene posiciones consecutivas al eliminar', async () => {
    const responses = await Promise.all(
      [1, 2, 3].map((index) =>
        request(app)
          .post(`/api/cursos/${course.id}/lecciones`)
          .set(auth(teacher))
          .send({ ...lessonInput, titulo: `Paso ${index}` }),
      ),
    );
    assert.ok(responses.every((response) => response.status === 201));
    assert.deepEqual(responses.map((response) => response.body.data.orden).sort(), [1, 2, 3]);
    const second = responses.find((response) => response.body.data.orden === 2).body.data;
    await request(app).delete(`/api/lecciones/${second.id}`).set(auth(teacher)).expect(204);
    const remaining = await Leccion.findAll({
      where: { cursoId: course.id },
      order: [['orden', 'ASC']],
    });
    assert.deepEqual(
      remaining.map((item) => item.orden),
      [1, 2],
    );
  });

  it('protege la última lección publicada e impide convertir un cuestionario en contenido', async () => {
    const lesson = await addLesson();
    await course.update({ estado: 'publicado' });
    await request(app).delete(`/api/lecciones/${lesson.id}`).set(auth(teacher)).expect(409);
    await course.update({ estado: 'borrador' });
    await request(app).delete(`/api/lecciones/${lesson.id}`).set(auth(teacher)).expect(204);
    const quiz = await addLesson({ tipo: 'cuestionario' });
    await request(app)
      .put(`/api/lecciones/${quiz.id}`)
      .set(auth(teacher))
      .send(lessonInput)
      .expect(409);
    await request(app).delete(`/api/lecciones/${quiz.id}`).set(auth(teacher)).expect(204);
  });

  it('elimina sin inscritos y exige archivar cuando existen, conservando sus datos', async () => {
    const lesson = await addLesson();
    const enrollment = await Inscripcion.create({ cursoId: course.id, estudianteId: student.id });
    await request(app).delete(`/api/cursos/${course.id}`).set(auth(teacher)).expect(409);
    await request(app)
      .patch(`/api/cursos/${course.id}/estado`)
      .set(auth(teacher))
      .send({ estado: 'archivado' })
      .expect(200);
    assert.ok(await Inscripcion.findByPk(enrollment.id));
    await enrollment.destroy();
    const response = await request(app)
      .delete(`/api/cursos/${course.id}`)
      .set(auth(teacher))
      .expect(204);
    assert.equal(response.text, '');
    assert.equal(await Leccion.findByPk(lesson.id), null);
  });
});
