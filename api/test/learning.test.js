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
const noContent = (payload) =>
  assert.doesNotMatch(
    JSON.stringify(payload),
    /contenido":|videoUrl|preguntas|opciones|indiceCorrecto|passwordHash|sessionVersion/,
  );

describe('Inscripción, acceso y progreso propio', () => {
  let teacher, student, other, course, lessons;
  const ids = [];
  before(async () => {
    teacher = await Usuario.findOne({ where: { email: 'ana@miniaula.test' } });
    student = await Usuario.findOne({ where: { email: 'alex@miniaula.test' } });
    other = await Usuario.findOne({ where: { email: 'sofia@miniaula.test' } });
  });
  beforeEach(async () => {
    course = await Curso.create({
      titulo: 'Aprendizaje protegido',
      descripcion: 'Descripción pública.',
      categoria: 'Pruebas',
      nivel: 'Inicial',
      estado: 'publicado',
      instructorId: teacher.id,
    });
    ids.push(course.id);
    lessons = [];
    for (let order = 1; order <= 3; order += 1)
      lessons.push(
        await Leccion.create({
          cursoId: course.id,
          titulo: `Paso ${order}`,
          orden: order,
          tipo: 'contenido',
          contenido: `Texto reservado ${order}`,
          videoUrl: 'https://example.com/video',
        }),
      );
  });
  after(async () => {
    await Curso.destroy({ where: { id: ids } });
  });
  const enroll = (user = student) =>
    request(app).post(`/api/cursos/${course.id}/inscripcion`).set(auth(user));
  const progress = (user = student) =>
    request(app).get(`/api/cursos/${course.id}/progreso`).set(auth(user));
  const read = (id, user = student) => request(app).get(`/api/lecciones/${id}`).set(auth(user));
  const complete = (id, user = student) =>
    request(app).post(`/api/lecciones/${id}/completar`).set(auth(user));

  it('inscribe al usuario autenticado y rechaza duplicados con 409', async () => {
    const created = await enroll().expect(201);
    assert.equal(created.body.data.estudianteId, student.id);
    assert.equal(created.body.data.cursoId, course.id);
    assert.equal(created.body.data.completado, false);
    const duplicate = await enroll().expect(409);
    assert.equal(duplicate.body.error.code, 'ALREADY_ENROLLED');
    assert.equal(
      await Inscripcion.count({ where: { cursoId: course.id, estudianteId: student.id } }),
      1,
    );
  });

  it('solo admite cursos publicados y distingue recursos inexistentes', async () => {
    for (const estado of ['borrador', 'archivado']) {
      await course.update({ estado });
      const response = await enroll().expect(409);
      assert.equal(response.body.error.code, 'COURSE_NOT_PUBLISHED');
    }
    assert.equal(await Inscripcion.count({ where: { cursoId: course.id } }), 0);
    await request(app).post('/api/cursos/2147483647/inscripcion').set(auth(student)).expect(404);
    await request(app).get('/api/cursos/2147483647/progreso').set(auth(student)).expect(404);
    await read(2147483647).expect(404);
  });

  it('exige sesión y rol de estudiante en cada endpoint del flujo', async () => {
    for (const [method, path] of [
      ['post', `/api/cursos/${course.id}/inscripcion`],
      ['get', '/api/inscripciones/mias'],
      ['get', `/api/cursos/${course.id}/progreso`],
      ['get', `/api/lecciones/${lessons[0].id}`],
      ['post', `/api/lecciones/${lessons[0].id}/completar`],
    ]) {
      await request(app)[method](path).expect(401);
      await request(app)[method](path).set(auth(teacher)).expect(403);
    }
  });

  it('valida params, query y cuerpos y no acepta identidad, progreso o notas del cliente', async () => {
    await enroll().expect(201);
    for (const path of [
      '/api/cursos/0/progreso',
      '/api/lecciones/abc',
      '/api/inscripciones/mias?page=0',
      '/api/inscripciones/mias?limit=51',
      `/api/cursos/${course.id}/progreso?estudianteId=${other.id}`,
    ]) {
      await request(app).get(path).set(auth(student)).expect(422);
    }
    await enroll(other).send({ estudianteId: student.id }).expect(422);
    for (const input of [
      { completada: true },
      { mejorNota: 100 },
      { intentos: 0 },
      { inscripcionId: 1 },
    ]) {
      await complete(lessons[0].id).send(input).expect(422);
    }
    await request(app)
      .get(`/api/lecciones/${lessons[0].id}?cursoId=${course.id}`)
      .set(auth(student))
      .expect(422);
    assert.equal(await Progreso.count({ where: { leccionId: lessons[0].id } }), 0);
  });

  it('rechaza contenido y progreso sin inscripción y no utiliza la inscripción del compañero', async () => {
    await enroll().expect(201);
    for (const response of [
      await progress(other).expect(403),
      await read(lessons[0].id, other).expect(403),
      await complete(lessons[0].id, other).expect(403),
    ]) {
      assert.equal(response.body.error.code, 'NOT_ENROLLED');
      noContent(response.body);
    }
    await enroll(other).expect(201);
    await complete(lessons[0].id).expect(200);
    const snapshot = await progress(other).expect(200);
    assert.equal(snapshot.body.data.porcentaje, 0);
    assert.equal(snapshot.body.data.lecciones[0].completada, false);
    assert.equal(snapshot.body.data.lecciones[0].mejorNota, null);
  });

  it('entrega temario y estados sin contenido y bloquea leer o completar los pasos posteriores', async () => {
    await enroll().expect(201);
    const response = await progress().expect(200);
    noContent(response.body);
    const snapshot = response.body.data;
    assert.deepEqual(
      snapshot.lecciones.map((lesson) => lesson.desbloqueada),
      [true, false, false],
    );
    assert.equal(snapshot.siguienteLeccionId, lessons[0].id);
    assert.equal(snapshot.porcentaje, 0);
    for (const lesson of lessons.slice(1)) {
      const blocked = await read(lesson.id).expect(403);
      assert.equal(blocked.body.error.code, 'LESSON_LOCKED');
      noContent(blocked.body);
      await complete(lesson.id).expect(403);
    }
    const available = await read(lessons[0].id).expect(200);
    assert.equal(available.body.data.contenido, lessons[0].contenido);
    assert.equal(available.body.data.videoUrl, lessons[0].videoUrl);
    assert.doesNotMatch(JSON.stringify(available.body), /preguntas|indiceCorrecto|passwordHash/);
  });

  it('completa en orden, actualiza porcentajes y persiste el curso terminado', async () => {
    await enroll().expect(201);
    for (const [index, lesson] of lessons.entries()) {
      const response = await complete(lesson.id).expect(200);
      noContent(response.body);
      assert.equal(response.body.data.completada, true);
      assert.equal(response.body.data.progreso.porcentaje, [33, 66, 100][index]);
      assert.equal(response.body.data.progreso.completadas, index + 1);
      await read(lesson.id).expect(200);
    }
    const enrollment = await Inscripcion.findOne({
      where: { cursoId: course.id, estudianteId: student.id },
    });
    assert.equal(enrollment.completado, true);
    const snapshot = (await progress().expect(200)).body.data;
    assert.equal(snapshot.completado, true);
    assert.equal(snapshot.siguienteLeccionId, null);
  });

  it('completar varias veces o simultáneamente es idempotente y no duplica progreso', async () => {
    await enroll().expect(201);
    const responses = await Promise.all([1, 2, 3].map(() => complete(lessons[0].id)));
    assert.ok(responses.every((response) => response.status === 200));
    assert.ok(responses.every((response) => response.body.data.progreso.completadas === 1));
    assert.equal(await Progreso.count({ where: { leccionId: lessons[0].id } }), 1);
    assert.equal((await progress().expect(200)).body.data.porcentaje, 33);
  });

  it('dos inscripciones simultáneas conservan una sola inscripción y responden 201/409', async () => {
    const results = await Promise.all([enroll(), enroll()]);
    assert.deepEqual(results.map((response) => response.status).sort(), [201, 409]);
    assert.equal(
      await Inscripcion.count({ where: { cursoId: course.id, estudianteId: student.id } }),
      1,
    );
  });

  it('no completa cuestionarios como contenido y exige aprobación real para desbloquear', async () => {
    await lessons[1].update({ tipo: 'cuestionario', notaMinima: 70 });
    await enroll().expect(201);
    await complete(lessons[0].id).expect(200);
    const response = await complete(lessons[1].id).expect(422);
    assert.equal(response.body.error.code, 'QUIZ_REQUIRES_PASS');
    const enrollment = await Inscripcion.findOne({
      where: { cursoId: course.id, estudianteId: student.id },
    });
    const quizState = await Progreso.create({
      inscripcionId: enrollment.id,
      leccionId: lessons[1].id,
      intentos: 1,
      mejorNota: 60,
      completada: true,
    });
    await read(lessons[2].id).expect(403);
    const snapshot = await progress().expect(200);
    assert.equal(snapshot.body.data.lecciones[1].completada, false);
    assert.equal(snapshot.body.data.lecciones[1].mejorNota, 60);
    await quizState.update({ mejorNota: 70 });
    await read(lessons[2].id).expect(200);
    await quizState.update({ completada: false });
    await read(lessons[2].id).expect(403);
  });

  it('un cuestionario aprobado de otro estudiante no desbloquea ni revela sus notas', async () => {
    await lessons[0].update({ tipo: 'cuestionario' });
    const first = (await enroll().expect(201)).body.data;
    await enroll(other).expect(201);
    await Progreso.create({
      inscripcionId: first.id,
      leccionId: lessons[0].id,
      completada: true,
      mejorNota: 90,
      intentos: 2,
    });
    await read(lessons[1].id).expect(200);
    await read(lessons[1].id, other).expect(403);
    const snapshot = (await progress(other).expect(200)).body.data;
    assert.equal(snapshot.lecciones[0].mejorNota, null);
    assert.equal(snapshot.lecciones[0].intentos, 0);
  });

  it('lista solo cursos propios con paginación, porcentajes y temarios sin contenido', async () => {
    await enroll().expect(201);
    await complete(lessons[0].id).expect(200);
    const response = await request(app)
      .get('/api/inscripciones/mias?page=1&limit=1')
      .set(auth(student))
      .expect(200);
    assert.equal(response.body.meta.limit, 1);
    assert.ok(response.body.meta.total >= 2);
    assert.equal(response.body.data[0].curso.id, course.id);
    assert.equal(response.body.data[0].porcentaje, 33);
    noContent(response.body);
    const otherCourses = await request(app)
      .get('/api/inscripciones/mias?limit=50')
      .set(auth(other))
      .expect(200);
    assert.ok(!otherCourses.body.data.some((item) => item.curso.id === course.id));
    await request(app)
      .get(`/api/inscripciones/mias?estudianteId=${student.id}`)
      .set(auth(other))
      .expect(422);
  });

  it('archivar conserva acceso y progreso para inscritos y cierra nuevas inscripciones', async () => {
    await enroll().expect(201);
    await complete(lessons[0].id).expect(200);
    await request(app)
      .patch(`/api/cursos/${course.id}/estado`)
      .set(auth(teacher))
      .send({ estado: 'archivado' })
      .expect(200);
    await enroll(other).expect(409);
    await read(lessons[1].id).expect(200);
    assert.equal((await progress().expect(200)).body.data.porcentaje, 33);
    await request(app).delete(`/api/cursos/${course.id}`).set(auth(teacher)).expect(409);
  });

  it('recalcula estados tras reordenar o agregar lecciones y admite temarios vacíos', async () => {
    await enroll().expect(201);
    await complete(lessons[0].id).expect(200);
    await request(app)
      .patch(`/api/cursos/${course.id}/lecciones/orden`)
      .set(auth(teacher))
      .send({ leccionIds: [lessons[2].id, lessons[0].id, lessons[1].id] })
      .expect(200);
    await read(lessons[0].id).expect(403);
    await read(lessons[2].id).expect(200);
    await complete(lessons[2].id).expect(200);
    await complete(lessons[1].id).expect(200);
    await request(app)
      .post(`/api/cursos/${course.id}/lecciones`)
      .set(auth(teacher))
      .send({ titulo: 'Un paso más', contenido: 'Nuevo contenido.' })
      .expect(201);
    const snapshot = (await progress().expect(200)).body.data;
    assert.equal(snapshot.porcentaje, 75);
    assert.equal(snapshot.completado, false);
    await course.update({ estado: 'borrador' });
    await Leccion.destroy({ where: { cursoId: course.id } });
    const empty = (await progress().expect(200)).body.data;
    assert.equal(empty.porcentaje, 0);
    assert.equal(empty.completado, false);
    assert.equal(empty.siguienteLeccionId, null);
    assert.deepEqual(empty.lecciones, []);
  });
});
