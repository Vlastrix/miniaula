import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import express from 'express';
import { app } from '../src/app.js';
import { db, Usuario, Curso, Leccion, Pregunta, Inscripcion, Progreso } from '../src/db/models.js';
import { migrate } from '../src/db/migrate.js';
import { seed } from '../src/db/seed.js';
import { config } from '../src/config.js';
import { authenticate, role } from '../src/middleware/auth.js';
import { errorHandler } from '../src/lib/errors.js';

if (!process.env.TEST_DATABASE_URL || process.env.TEST_DATABASE_URL !== process.env.DATABASE_URL) {
  throw new Error('Usa npm test con una base exclusiva de pruebas.');
}

before(async () => { await migrate(); await seed(); });
after(async () => { await db.close(); });

describe('Base de la API', () => {
  it('comprueba PostgreSQL sin entregar usuarios ni respuestas de cuestionarios', async () => {
    const response = await request(app).get('/api/health').expect(200);
    assert.deepEqual(response.body, { data: { status: 'ok', database: 'connected' } });
    assert.equal(response.headers['x-powered-by'], undefined);
    assert.equal(response.headers['x-content-type-options'], 'nosniff');
  });

  it('expone Swagger y los contratos de los endpoints disponibles', async () => {
    await request(app).get('/api/docs/').expect(200);
    const response = await request(app).get('/api/openapi.json').expect(200);
    assert.deepEqual(Object.keys(response.body.paths).sort(), ['/auth/login', '/auth/logout', '/auth/register', '/health', '/users/me']);
    assert.ok(response.body.paths['/health'].get.responses['503']);
    assert.equal(response.body.components.securitySchemes.bearerAuth.scheme, 'bearer');
    assert.ok(response.body.paths['/users/me'].put.security.length);
  });

  it('devuelve el formato centralizado para rutas inexistentes y JSON inválido', async () => {
    const missing = await request(app).get('/api/no-existe').expect(404);
    assert.deepEqual(missing.body, { error: { code: 'NOT_FOUND', message: 'La ruta no existe.', details: null } });
    const invalid = await request(app).post('/api/no-existe').set('Content-Type', 'application/json').send('{').expect(400);
    assert.equal(invalid.body.error.code, 'INVALID_JSON');
  });

  it('permite el origen configurado y no autoriza un origen ajeno', async () => {
    const allowed = await request(app).get('/api/health').set('Origin', 'http://localhost:8080').expect(200);
    assert.equal(allowed.headers['access-control-allow-origin'], 'http://localhost:8080');
    const foreign = await request(app).get('/api/health').set('Origin', 'https://example.invalid').expect(200);
    assert.equal(foreign.headers['access-control-allow-origin'], undefined);
  });
});

const noPrivateFields = (payload) => assert.doesNotMatch(JSON.stringify(payload), /passwordHash|sessionVersion|indiceCorrecto/);
const tokenFor = (user, options = {}, claims = {}) => jwt.sign({ version: user.sessionVersion, ...claims }, config.jwtSecret, {
  subject: String(user.id), expiresIn: '1h', issuer: 'miniaula', ...options,
});
const authorized = (token) => ({ Authorization: `Bearer ${token}` });

describe('Registro, sesión, permisos y perfil', () => {
  let user;
  let token;
  let sequence = 0;
  const createdIds = new Set();
  after(async () => { await Usuario.destroy({ where: { id: [...createdIds] } }); });
  beforeEach(async () => {
    sequence += 1;
    user = await Usuario.create({ nombre: 'Usuario de pruebas', email: `sesion-${sequence}@miniaula.test`, rol: 'estudiante', passwordHash: await bcrypt.hash('Pruebas2026!', 4) });
    createdIds.add(user.id);
    token = tokenFor(user);
  });

  it('registra ambos roles con email normalizado, bcrypt y JWT con expiración', async () => {
    for (const rol of ['estudiante', 'instructor']) {
      const email = `alta-${rol}@miniaula.test`;
      const response = await request(app).post('/api/auth/register').send({ nombre: ' Nueva persona ', email: ` ${email.toUpperCase()} `, password: 'Registro2026!', rol }).expect(201);
      noPrivateFields(response.body);
      const session = response.body.data;
      createdIds.add(session.user.id);
      assert.equal(session.user.nombre, 'Nueva persona');
      assert.equal(session.user.email, email);
      assert.equal(session.user.rol, rol);
      const stored = await Usuario.findByPk(session.user.id);
      assert.equal(bcrypt.getRounds(stored.passwordHash), 12);
      assert.ok(await bcrypt.compare('Registro2026!', stored.passwordHash));
      const claims = jwt.verify(session.token, config.jwtSecret, { algorithms: ['HS256'], issuer: 'miniaula' });
      assert.equal(claims.sub, String(stored.id));
      assert.ok(claims.exp > claims.iat);
      await request(app).get('/api/users/me').set(authorized(session.token)).expect(200);
    }
  });

  it('rechaza email duplicado, rol inválido y campos internos manipulados', async () => {
    const valid = { nombre: 'Duplicado', email: user.email.toUpperCase(), password: 'Registro2026!', rol: 'estudiante' };
    await request(app).post('/api/auth/register').send(valid).expect(409);
    await request(app).post('/api/auth/register').send({ ...valid, rol: 'administrador' }).expect(422);
    await request(app).post('/api/auth/register').send({ ...valid, passwordHash: 'inyectado', sessionVersion: 9 }).expect(422);
  });

  it('valida nombre, email, longitud y bytes UTF-8 de la contraseña', async () => {
    const valid = { nombre: 'Nueva persona', email: 'validacion@miniaula.test', password: 'Registro2026!', rol: 'estudiante' };
    for (const changes of [{ nombre: ' ' }, { email: 'sin-arroba' }, { password: 'corta' }, { password: 'á'.repeat(37) }]) {
      const response = await request(app).post('/api/auth/register').send({ ...valid, ...changes }).expect(422);
      assert.equal(response.body.error.code, 'VALIDATION_ERROR');
      assert.ok(response.body.error.details.length);
    }
    await request(app).post('/api/auth/register?rol=instructor').send(valid).expect(422);
  });

  it('inicia sesión con email normalizado y oculta los campos privados', async () => {
    const response = await request(app).post('/api/auth/login').send({ email: ` ${user.email.toUpperCase()} `, password: 'Pruebas2026!' }).expect(200);
    noPrivateFields(response.body);
    const profile = await request(app).get('/api/users/me').set(authorized(response.body.data.token)).expect(200);
    noPrivateFields(profile.body);
    assert.equal(profile.body.data.id, user.id);
  });

  it('usa el mismo error para contraseña incorrecta y usuario inexistente', async () => {
    const wrong = await request(app).post('/api/auth/login').send({ email: user.email, password: 'Incorrecta2026!' }).expect(401);
    const missing = await request(app).post('/api/auth/login').send({ email: 'no-existe@miniaula.test', password: 'Incorrecta2026!' }).expect(401);
    assert.deepEqual(wrong.body, missing.body);
    assert.equal(wrong.body.error.code, 'INVALID_CREDENTIALS');
  });

  it('rechaza sesión ausente, token inválido, expirado, emisor incorrecto y claims malformados', async () => {
    await request(app).get('/api/users/me').expect(401);
    const invalid = ['no-es-jwt', tokenFor(user, { expiresIn: -1 }), tokenFor(user, { issuer: 'otra-app' }),
      tokenFor(user, { subject: 'no-es-id' }), tokenFor(user, { algorithm: 'HS384' }), tokenFor(user, {}, { version: '0' })];
    for (const value of invalid) await request(app).get('/api/users/me').set(authorized(value)).expect(401);
    await user.destroy();
    await request(app).get('/api/users/me').set(authorized(token)).expect(401);
  });

  it('solo consulta y modifica el perfil propio y no permite cambiar el rol', async () => {
    const response = await request(app).put('/api/users/me').set(authorized(token)).send({ nombre: 'Nombre actualizado', email: 'perfil-editado@miniaula.test' }).expect(200);
    assert.equal(response.body.data.user.id, user.id);
    noPrivateFields(response.body);
    await request(app).put('/api/users/me').set(authorized(token)).send({ nombre: 'Manipulado', email: user.email, id: 1, rol: 'instructor' }).expect(422);
    await request(app).get('/api/users/me?userId=1').set(authorized(token)).expect(422);
    const other = await Usuario.findOne({ where: { email: 'ana@miniaula.test' } });
    assert.equal(other.nombre, 'Ana Torres');
  });

  it('rechaza cambiar a un email ya utilizado sin modificar el perfil', async () => {
    await request(app).put('/api/users/me').set(authorized(token)).send({ nombre: 'No guardar', email: 'ana@miniaula.test' }).expect(409);
    await user.reload();
    assert.equal(user.nombre, 'Usuario de pruebas');
  });

  it('exige la contraseña actual, cambia el hash e invalida los tokens anteriores', async () => {
    const input = { nombre: user.nombre, email: user.email, password: 'NuevaClave2026!' };
    await request(app).put('/api/users/me').set(authorized(token)).send(input).expect(422);
    await request(app).put('/api/users/me').set(authorized(token)).send({ ...input, currentPassword: 'Incorrecta2026!' }).expect(400);
    const updated = await request(app).put('/api/users/me').set(authorized(token)).send({ ...input, currentPassword: 'Pruebas2026!' }).expect(200);
    await request(app).get('/api/users/me').set(authorized(token)).expect(401);
    await request(app).get('/api/users/me').set(authorized(updated.body.data.token)).expect(200);
    await request(app).post('/api/auth/login').send({ email: user.email, password: 'Pruebas2026!' }).expect(401);
    await request(app).post('/api/auth/login').send({ email: user.email, password: 'NuevaClave2026!' }).expect(200);
  });

  it('cierra sesión sin cuerpo e invalida todas las sesiones anteriores del usuario', async () => {
    const another = await request(app).post('/api/auth/login').send({ email: user.email, password: 'Pruebas2026!' }).expect(200);
    const response = await request(app).post('/api/auth/logout').set(authorized(token)).expect(204);
    assert.equal(response.text, '');
    await request(app).get('/api/users/me').set(authorized(token)).expect(401);
    await request(app).get('/api/users/me').set(authorized(another.body.data.token)).expect(401);
    await request(app).post('/api/auth/login').send({ email: user.email, password: 'Pruebas2026!' }).expect(200);
  });

  it('el guard de rol utiliza el usuario de la base, no un rol inyectado en el JWT', async () => {
    const protectedApp = express();
    protectedApp.get('/instructor', authenticate, role('instructor'), (req, res) => res.sendStatus(204));
    protectedApp.use(errorHandler);
    const injected = tokenFor(user, {}, { rol: 'instructor' });
    const forbidden = await request(protectedApp).get('/instructor').set(authorized(injected)).expect(403);
    assert.equal(forbidden.body.error.code, 'ROLE_FORBIDDEN');
    const teacher = await Usuario.findOne({ where: { email: 'ana@miniaula.test' } });
    await request(protectedApp).get('/instructor').set(authorized(tokenFor(teacher))).expect(204);
  });

  it('limita los intentos de login y conserva el formato de errores en 429', async () => {
    let limited;
    for (let attempt = 0; attempt < 31; attempt += 1) {
      const response = await request(app).post('/api/auth/login').send({});
      if (response.status === 429) { limited = response; break; }
      assert.equal(response.status, 422);
    }
    assert.ok(limited);
    assert.equal(limited.body.error.code, 'RATE_LIMIT');
    assert.equal(limited.body.error.details, null);
    assert.ok(limited.headers['retry-after']);
  });
});

describe('Migración y datos de demostración', () => {
  it('se puede repetir la migración y el seed sin duplicar información', async () => {
    const models = [Usuario, Curso, Leccion, Pregunta, Inscripcion, Progreso];
    const counts = await Promise.all(models.map((model) => model.count()));
    await migrate();
    await seed();
    assert.deepEqual(await Promise.all(models.map((model) => model.count())), counts);
    const [migrations] = await db.query('SELECT name FROM __migrations');
    assert.deepEqual(migrations.map(({ name }) => name), ['001-initial.sql']);
  });

  it('incluye dos instructores, tres estudiantes y tres cursos publicados con cinco lecciones y cuestionario', async () => {
    assert.equal(await Usuario.count({ where: { rol: 'instructor' } }), 2);
    assert.equal(await Usuario.count({ where: { rol: 'estudiante' } }), 3);
    const courses = await Curso.findAll({ where: { estado: 'publicado' }, include: [{ model: Leccion, as: 'lecciones', include: [{ model: Pregunta, as: 'preguntas' }] }] });
    assert.equal(courses.length, 3);
    for (const course of courses) {
      assert.equal(course.lecciones.length, 5);
      assert.deepEqual(course.lecciones.map(({ orden }) => orden).sort(), [1, 2, 3, 4, 5]);
      assert.ok(course.lecciones.some((lesson) => lesson.tipo === 'cuestionario' && lesson.preguntas.length > 0));
    }
    for (const user of await Usuario.findAll()) {
      assert.notEqual(user.passwordHash, 'MiniAula2026!');
      assert.ok(await bcrypt.compare('MiniAula2026!', user.passwordHash));
    }
  });

  it('la base de datos impide repetir inscripción y progreso', async () => {
    const enrollment = await Inscripcion.findOne();
    await assert.rejects(Inscripcion.create({ estudianteId: enrollment.estudianteId, cursoId: enrollment.cursoId }), { name: 'SequelizeUniqueConstraintError' });
    const progress = await Progreso.findOne();
    await assert.rejects(Progreso.create({ inscripcionId: progress.inscripcionId, leccionId: progress.leccionId }), { name: 'SequelizeUniqueConstraintError' });
  });

  it('impide intentos o notas fuera del rango y conserva relaciones válidas', async () => {
    const progress = await Progreso.findOne();
    await assert.rejects(progress.update({ intentos: 4 }), { name: 'SequelizeDatabaseError' });
    await assert.rejects(progress.update({ mejorNota: 101 }), { name: 'SequelizeDatabaseError' });
    await assert.rejects(Curso.create({ titulo: 'Curso huérfano', descripcion: 'Sin instructor', categoria: 'Pruebas', nivel: 'Inicial', instructorId: 999999 }), { name: 'SequelizeForeignKeyConstraintError' });
  });
});
