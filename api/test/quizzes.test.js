import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../src/app.js';
import { config } from '../src/config.js';
import { Curso, Leccion, Pregunta, Usuario, Progreso, Inscripcion } from '../src/db/models.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();
const auth = (user) => ({
  Authorization: `Bearer ${jwt.sign({ version: user.sessionVersion }, config.jwtSecret, { subject: String(user.id), issuer: 'miniaula', expiresIn: '1h' })}`,
});
const questionInput = {
  enunciado: '¿Qué opción es correcta?',
  opciones: ['Primera', 'Segunda', 'Tercera'],
  indiceCorrecto: 1,
};
const quizInput = {
  titulo: 'Evaluación',
  tipo: 'cuestionario',
  notaMinima: 70,
  contenido: 'Lee las preguntas.',
};
const noAnswers = (payload) =>
  assert.doesNotMatch(
    JSON.stringify(payload),
    /indiceCorrecto|correcta":|passwordHash|sessionVersion/,
  );

describe('Cuestionarios, preguntas y calificación', () => {
  let teacher, otherTeacher, student, otherStudent, course, intro, quiz, next, questions;
  const ids = [];
  before(async () => {
    const find = (email) => Usuario.findOne({ where: { email } });
    [teacher, otherTeacher, student, otherStudent] = await Promise.all(
      ['ana@miniaula.test', 'diego@miniaula.test', 'alex@miniaula.test', 'sofia@miniaula.test'].map(
        find,
      ),
    );
  });
  beforeEach(async () => {
    course = await Curso.create({
      titulo: 'Curso con evaluación',
      descripcion: 'Descripción.',
      categoria: 'Pruebas',
      nivel: 'Inicial',
      estado: 'publicado',
      instructorId: teacher.id,
    });
    ids.push(course.id);
    intro = await Leccion.create({
      titulo: 'Introducción',
      contenido: 'Texto inicial.',
      tipo: 'contenido',
      orden: 1,
      cursoId: course.id,
    });
    quiz = await Leccion.create({ ...quizInput, orden: 2, cursoId: course.id });
    next = await Leccion.create({
      titulo: 'Después del cuestionario',
      contenido: 'Texto final reservado.',
      tipo: 'contenido',
      orden: 3,
      cursoId: course.id,
    });
    questions = [];
    for (const [index, correct] of [1, 0, 2].entries())
      questions.push(
        await Pregunta.create({
          ...questionInput,
          enunciado: `Pregunta ${index + 1}`,
          indiceCorrecto: correct,
          leccionId: quiz.id,
        }),
      );
  });
  after(async () => {
    await Curso.destroy({ where: { id: ids } });
  });
  const answers = (correct = true) =>
    questions.map((question) => ({
      preguntaId: question.id,
      opcion: correct
        ? question.indiceCorrecto
        : (question.indiceCorrecto + 1) % question.opciones.length,
    }));
  const attempt = (respuestas = answers(), user = student, id = quiz.id) =>
    request(app).post(`/api/lecciones/${id}/intentos`).set(auth(user)).send({ respuestas });
  const createQuestion = (input = questionInput, user = teacher, id = quiz.id) =>
    request(app).post(`/api/lecciones/${id}/preguntas`).set(auth(user)).send(input);
  async function ready(user = student) {
    await request(app).post(`/api/cursos/${course.id}/inscripcion`).set(auth(user)).expect(201);
    await request(app).post(`/api/lecciones/${intro.id}/completar`).set(auth(user)).expect(200);
  }

  it('crea y edita un cuestionario en borrador y rechaza notas inválidas o cambios de tipo', async () => {
    await course.update({ estado: 'borrador' });
    const created = await request(app)
      .post(`/api/cursos/${course.id}/lecciones`)
      .set(auth(teacher))
      .send(quizInput)
      .expect(201);
    assert.equal(created.body.data.tipo, 'cuestionario');
    assert.equal(created.body.data.notaMinima, 70);
    await request(app)
      .put(`/api/lecciones/${created.body.data.id}`)
      .set(auth(teacher))
      .send({ ...quizInput, notaMinima: 80 })
      .expect(200);
    for (const notaMinima of [0, 101, 70.5, '70'])
      await request(app)
        .put(`/api/lecciones/${quiz.id}`)
        .set(auth(teacher))
        .send({ ...quizInput, notaMinima })
        .expect(422);
    await request(app)
      .put(`/api/lecciones/${intro.id}`)
      .set(auth(teacher))
      .send(quizInput)
      .expect(409);
    await course.update({ estado: 'publicado' });
    const rejected = await request(app)
      .post(`/api/cursos/${course.id}/lecciones`)
      .set(auth(teacher))
      .send(quizInput)
      .expect(409);
    assert.equal(rejected.body.error.code, 'DRAFT_REQUIRED');
  });

  it('el instructor dueño crea, edita y elimina preguntas y consulta su clave en el editor', async () => {
    const created = await createQuestion().expect(201);
    assert.equal(created.body.data.indiceCorrecto, 1);
    const id = created.body.data.id;
    await request(app)
      .put(`/api/preguntas/${id}`)
      .set(auth(teacher))
      .send({ ...questionInput, enunciado: 'Pregunta editada', indiceCorrecto: 2 })
      .expect(200);
    const editor = (
      await request(app).get(`/api/instructor/cursos/${course.id}`).set(auth(teacher)).expect(200)
    ).body.data;
    const edited = editor.lecciones
      .find((lesson) => lesson.id === quiz.id)
      .preguntas.find((question) => question.id === id);
    assert.equal(edited.indiceCorrecto, 2);
    assert.equal(edited.enunciado, 'Pregunta editada');
    const removed = await request(app)
      .delete(`/api/preguntas/${id}`)
      .set(auth(teacher))
      .expect(204);
    assert.equal(removed.text, '');
  });

  it('protege preguntas por sesión, rol y propiedad y devuelve 404 para IDs inexistentes', async () => {
    for (const [method, path, input] of [
      ['post', `/api/lecciones/${quiz.id}/preguntas`, questionInput],
      ['put', `/api/preguntas/${questions[0].id}`, questionInput],
      ['delete', `/api/preguntas/${questions[0].id}`],
    ]) {
      for (const [user, status] of [
        [null, 401],
        [student, 403],
        [otherTeacher, 403],
      ]) {
        const operation = request(app)[method](path);
        if (user) operation.set(auth(user));
        if (input) operation.send(input);
        await operation.expect(status);
      }
    }
    await request(app).delete('/api/preguntas/2147483647').set(auth(teacher)).expect(404);
    await createQuestion(questionInput, teacher, 2147483647).expect(404);
    await createQuestion(questionInput, teacher, intro.id).expect(422);
  });

  it('valida opciones, respuesta correcta, campos internos y límites de entrada', async () => {
    for (const changes of [
      { enunciado: ' ' },
      { opciones: ['Única'] },
      { opciones: ['A', ' A '] },
      { opciones: Array(7).fill('A') },
      { opciones: ['A', 'B'], indiceCorrecto: 2 },
      { indiceCorrecto: -1 },
      { indiceCorrecto: 1.5 },
      { leccionId: intro.id },
    ]) {
      const response = await createQuestion({ ...questionInput, ...changes }).expect(422);
      assert.equal(response.body.error.code, 'VALIDATION_ERROR');
    }
    await request(app)
      .post('/api/lecciones/abc/preguntas')
      .set(auth(teacher))
      .send(questionInput)
      .expect(422);
    await request(app)
      .delete(`/api/preguntas/${questions[0].id}?cursoId=${course.id}`)
      .set(auth(teacher))
      .expect(422);
  });

  it('no publica cuestionarios vacíos ni elimina su última pregunta si están publicados', async () => {
    await Pregunta.destroy({ where: { leccionId: quiz.id } });
    await course.update({ estado: 'borrador' });
    const response = await request(app)
      .patch(`/api/cursos/${course.id}/estado`)
      .set(auth(teacher))
      .send({ estado: 'publicado' })
      .expect(422);
    assert.equal(response.body.error.code, 'EMPTY_QUIZ');
    const question = (await createQuestion().expect(201)).body.data;
    await request(app)
      .patch(`/api/cursos/${course.id}/estado`)
      .set(auth(teacher))
      .send({ estado: 'publicado' })
      .expect(200);
    await request(app).delete(`/api/preguntas/${question.id}`).set(auth(teacher)).expect(409);
    await request(app)
      .patch(`/api/cursos/${course.id}/estado`)
      .set(auth(teacher))
      .send({ estado: 'borrador' })
      .expect(200);
    await request(app).delete(`/api/preguntas/${question.id}`).set(auth(teacher)).expect(204);
  });

  it('limita el banco a cien preguntas', async () => {
    await Pregunta.bulkCreate(
      Array.from({ length: 97 }, (_, index) => ({
        ...questionInput,
        enunciado: `Extra ${index}`,
        leccionId: quiz.id,
      })),
    );
    const response = await createQuestion().expect(422);
    assert.equal(response.body.error.code, 'QUESTION_LIMIT');
    assert.equal(await Pregunta.count({ where: { leccionId: quiz.id } }), 100);
  });

  it('solo entrega preguntas sin claves a estudiantes inscritos con el cuestionario desbloqueado', async () => {
    await request(app).get(`/api/lecciones/${quiz.id}`).expect(401);
    await request(app).get(`/api/lecciones/${quiz.id}`).set(auth(otherStudent)).expect(403);
    await request(app).get(`/api/instructor/cursos/${course.id}`).set(auth(student)).expect(403);
    await ready();
    const response = await request(app)
      .get(`/api/lecciones/${quiz.id}`)
      .set(auth(student))
      .expect(200);
    noAnswers(response.body);
    assert.equal(response.body.data.preguntas.length, 3);
    assert.deepEqual(Object.keys(response.body.data.preguntas[0]).sort(), [
      'enunciado',
      'id',
      'opciones',
    ]);
    const publicDetail = await request(app).get(`/api/cursos/${course.id}`).expect(200);
    assert.doesNotMatch(
      JSON.stringify(publicDetail.body),
      /preguntas|opciones|indiceCorrecto|contenido":/,
    );
    const progress = await request(app)
      .get(`/api/cursos/${course.id}/progreso`)
      .set(auth(student))
      .expect(200);
    assert.doesNotMatch(JSON.stringify(progress.body), /preguntas|opciones|indiceCorrecto/);
  });

  it('rechaza intentos sin sesión, con otro rol, sin inscripción o con el cuestionario bloqueado', async () => {
    await request(app)
      .post(`/api/lecciones/${quiz.id}/intentos`)
      .send({ respuestas: answers() })
      .expect(401);
    await attempt(answers(), teacher).expect(403);
    await attempt(answers(), student).expect(403);
    await request(app).post(`/api/cursos/${course.id}/inscripcion`).set(auth(student)).expect(201);
    const blocked = await attempt().expect(403);
    assert.equal(blocked.body.error.code, 'LESSON_LOCKED');
    noAnswers(blocked.body);
    assert.equal(await Progreso.count({ where: { leccionId: quiz.id } }), 0);
  });

  it('valida respuestas incompletas, duplicadas, ajenas y fuera de rango sin consumir intentos', async () => {
    await ready();
    const valid = answers();
    for (const respuestas of [
      [],
      valid.slice(1),
      [valid[0], valid[0], valid[2]],
      [{ preguntaId: 2147483647, opcion: 0 }, ...valid.slice(1)],
      valid.map((answer) => ({ ...answer, opcion: 5 })),
      [...valid, valid[0]],
    ]) {
      await attempt(respuestas).expect(422);
    }
    for (const extra of [
      { nota: 100 },
      { aprobada: true },
      { estudianteId: otherStudent.id },
      { intentos: 0 },
    ]) {
      await request(app)
        .post(`/api/lecciones/${quiz.id}/intentos`)
        .set(auth(student))
        .send({ respuestas: valid, ...extra })
        .expect(422);
    }
    await attempt(valid.map((answer) => ({ ...answer, opcion: -1 }))).expect(422);
    await attempt(valid.map((answer) => ({ ...answer, opcion: '0' }))).expect(422);
    await attempt([{ ...valid[0], indiceCorrecto: 1 }, ...valid.slice(1)]).expect(422);
    assert.equal(await Progreso.count({ where: { leccionId: quiz.id } }), 0);
    assert.equal((await attempt().expect(200)).body.data.intentos, 1);
  });

  it('califica en servidor, reprueba, aprueba y conserva la mejor nota tras un intento peor', async () => {
    await ready();
    const partly = answers();
    partly[2].opcion = 0;
    const failed = (await attempt(partly).expect(200)).body.data;
    assert.equal(failed.nota, 66.67);
    assert.equal(failed.aprobada, false);
    assert.equal(failed.intentosRestantes, 2);
    noAnswers(failed);
    await request(app).get(`/api/lecciones/${next.id}`).set(auth(student)).expect(403);
    const passed = (await attempt().expect(200)).body.data;
    assert.equal(passed.nota, 100);
    assert.equal(passed.aprobada, true);
    assert.equal(passed.progreso.lecciones[1].completada, true);
    await request(app).get(`/api/lecciones/${next.id}`).set(auth(student)).expect(200);
    const worse = (await attempt(answers(false)).expect(200)).body.data;
    assert.equal(worse.nota, 0);
    assert.equal(worse.aprobada, false);
    assert.equal(worse.mejorNota, 100);
    assert.equal(worse.progreso.lecciones[1].completada, true);
    assert.equal(worse.intentosRestantes, 0);
    const fourth = await attempt().expect(409);
    assert.equal(fourth.body.error.code, 'ATTEMPTS_EXHAUSTED');
    const saved = await Progreso.findOne({ where: { leccionId: quiz.id } });
    assert.equal(saved.intentos, 3);
    assert.equal(saved.mejorNota, 100);
  });

  it('aplica la nota mínima incluso exactamente en el umbral', async () => {
    await ready();
    await Pregunta.destroy({ where: { id: questions[2].id } });
    questions = questions.slice(0, 2);
    await quiz.update({ notaMinima: 50 });
    const input = answers();
    input[1].opcion = 1;
    const response = (await attempt(input).expect(200)).body.data;
    assert.equal(response.nota, 50);
    assert.equal(response.aprobada, true);
  });

  it('serializa intentos simultáneos y jamás supera tres ni pierde la mejor nota', async () => {
    await ready();
    const responses = await Promise.all(Array.from({ length: 6 }, () => attempt()));
    assert.equal(responses.filter((response) => response.status === 200).length, 3);
    assert.equal(responses.filter((response) => response.status === 409).length, 3);
    const state = await Progreso.findOne({ where: { leccionId: quiz.id } });
    assert.equal(state.intentos, 3);
    assert.equal(state.mejorNota, 100);
    assert.equal(state.completada, true);
  });

  it('agota tres intentos reprobados y mantiene bloqueada la siguiente lección', async () => {
    await ready();
    for (let count = 1; count <= 3; count += 1) {
      const response = (await attempt(answers(false)).expect(200)).body.data;
      assert.equal(response.nota, 0);
      assert.equal(response.intentos, count);
    }
    await attempt().expect(409);
    await request(app).get(`/api/lecciones/${next.id}`).set(auth(student)).expect(403);
  });

  it('aísla intentos y notas entre estudiantes y permite completar el curso tras aprobar', async () => {
    await ready();
    await ready(otherStudent);
    await attempt().expect(200);
    const other = (
      await request(app).get(`/api/lecciones/${quiz.id}`).set(auth(otherStudent)).expect(200)
    ).body.data;
    assert.equal(other.intentos, 0);
    assert.equal(other.mejorNota, null);
    await request(app).get(`/api/lecciones/${next.id}`).set(auth(otherStudent)).expect(403);
    const completed = (
      await request(app).post(`/api/lecciones/${next.id}/completar`).set(auth(student)).expect(200)
    ).body.data;
    assert.equal(completed.progreso.porcentaje, 100);
    assert.equal(
      (await Inscripcion.findOne({ where: { cursoId: course.id, estudianteId: student.id } }))
        .completado,
      true,
    );
  });

  it('conserva la evaluación después de empezar y permite editar solo su presentación', async () => {
    await ready();
    await attempt(answers(false)).expect(200);
    for (const operation of [
      createQuestion(),
      request(app).put(`/api/preguntas/${questions[0].id}`).set(auth(teacher)).send(questionInput),
      request(app).delete(`/api/preguntas/${questions[0].id}`).set(auth(teacher)),
      request(app)
        .put(`/api/lecciones/${quiz.id}`)
        .set(auth(teacher))
        .send({ ...quizInput, notaMinima: 20 }),
      request(app).delete(`/api/lecciones/${quiz.id}`).set(auth(teacher)),
    ]) {
      const response = await operation.expect(409);
      assert.equal(response.body.error.code, 'QUIZ_HAS_ATTEMPTS');
    }
    await request(app)
      .put(`/api/lecciones/${quiz.id}`)
      .set(auth(teacher))
      .send({ ...quizInput, titulo: 'Título aclarado', contenido: 'Instrucciones actualizadas.' })
      .expect(200);
    const editor = (
      await request(app).get(`/api/instructor/cursos/${course.id}`).set(auth(teacher)).expect(200)
    ).body.data;
    assert.equal(editor.lecciones.find((lesson) => lesson.id === quiz.id).tieneIntentos, true);
    await quiz.reload();
    assert.equal(quiz.notaMinima, 70);
  });

  it('rechaza contenido o cuestionarios vacíos sin consumir intentos', async () => {
    await ready();
    await attempt(answers(), student, intro.id).expect(422);
    await Pregunta.destroy({ where: { leccionId: quiz.id } });
    const response = await attempt().expect(422);
    assert.equal(response.body.error.code, 'EMPTY_QUIZ');
    assert.equal(await Progreso.count({ where: { leccionId: quiz.id } }), 0);
    await request(app)
      .post('/api/lecciones/2147483647/intentos')
      .set(auth(student))
      .send({ respuestas: answers() })
      .expect(404);
  });
});
