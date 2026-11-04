import { after, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import express from 'express';
import { app } from '../src/app.js';
import { Usuario } from '../src/db/models.js';
import { config } from '../src/config.js';
import { authenticate, role } from '../src/middleware/auth.js';
import { errorHandler } from '../src/lib/errors.js';

import { useTestDatabase } from './helpers/database.js';

useTestDatabase();

const noPrivateFields = (payload) =>
  assert.doesNotMatch(JSON.stringify(payload), /passwordHash|sessionVersion|indiceCorrecto/);
const tokenFor = (user, options = {}, claims = {}) =>
  jwt.sign({ version: user.sessionVersion, ...claims }, config.jwtSecret, {
    subject: String(user.id),
    expiresIn: '1h',
    issuer: 'miniaula',
    ...options,
  });
const authorized = (token) => ({ Authorization: `Bearer ${token}` });

describe('Registro, sesión, permisos y perfil', () => {
  let user;
  let token;
  let sequence = 0;
  const createdIds = new Set();
  after(async () => {
    await Usuario.destroy({ where: { id: [...createdIds] } });
  });
  beforeEach(async () => {
    sequence += 1;
    user = await Usuario.create({
      nombre: 'Usuario de pruebas',
      email: `sesion-${sequence}@miniaula.test`,
      rol: 'estudiante',
      passwordHash: await bcrypt.hash('Pruebas2026!', 4),
    });
    createdIds.add(user.id);
    token = tokenFor(user);
  });

  it('registra ambos roles con email normalizado, bcrypt y JWT con expiración', async () => {
    for (const rol of ['estudiante', 'instructor']) {
      const email = `alta-${rol}@miniaula.test`;
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          nombre: ' Nueva persona ',
          email: ` ${email.toUpperCase()} `,
          password: 'Registro2026!',
          rol,
        })
        .expect(201);
      noPrivateFields(response.body);
      const session = response.body.data;
      createdIds.add(session.user.id);
      assert.equal(session.user.nombre, 'Nueva persona');
      assert.equal(session.user.email, email);
      assert.equal(session.user.rol, rol);
      const stored = await Usuario.findByPk(session.user.id);
      assert.equal(bcrypt.getRounds(stored.passwordHash), 12);
      assert.ok(await bcrypt.compare('Registro2026!', stored.passwordHash));
      const claims = jwt.verify(session.token, config.jwtSecret, {
        algorithms: ['HS256'],
        issuer: 'miniaula',
      });
      assert.equal(claims.sub, String(stored.id));
      assert.ok(claims.exp > claims.iat);
      await request(app).get('/api/users/me').set(authorized(session.token)).expect(200);
    }
  });

  it('rechaza email duplicado, rol inválido y campos internos manipulados', async () => {
    const valid = {
      nombre: 'Duplicado',
      email: user.email.toUpperCase(),
      password: 'Registro2026!',
      rol: 'estudiante',
    };
    await request(app).post('/api/auth/register').send(valid).expect(409);
    await request(app)
      .post('/api/auth/register')
      .send({ ...valid, rol: 'administrador' })
      .expect(422);
    await request(app)
      .post('/api/auth/register')
      .send({ ...valid, passwordHash: 'inyectado', sessionVersion: 9 })
      .expect(422);
  });

  it('valida nombre, email, longitud y bytes UTF-8 de la contraseña', async () => {
    const valid = {
      nombre: 'Nueva persona',
      email: 'validacion@miniaula.test',
      password: 'Registro2026!',
      rol: 'estudiante',
    };
    for (const changes of [
      { nombre: ' ' },
      { email: 'sin-arroba' },
      { password: 'corta' },
      { password: 'á'.repeat(37) },
    ]) {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ ...valid, ...changes })
        .expect(422);
      assert.equal(response.body.error.code, 'VALIDATION_ERROR');
      assert.ok(response.body.error.details.length);
    }
    await request(app).post('/api/auth/register?rol=instructor').send(valid).expect(422);
  });

  it('inicia sesión con email normalizado y oculta los campos privados', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: ` ${user.email.toUpperCase()} `, password: 'Pruebas2026!' })
      .expect(200);
    noPrivateFields(response.body);
    const profile = await request(app)
      .get('/api/users/me')
      .set(authorized(response.body.data.token))
      .expect(200);
    noPrivateFields(profile.body);
    assert.equal(profile.body.data.id, user.id);
  });

  it('usa el mismo error para contraseña incorrecta y usuario inexistente', async () => {
    const wrong = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'Incorrecta2026!' })
      .expect(401);
    const missing = await request(app)
      .post('/api/auth/login')
      .send({ email: 'no-existe@miniaula.test', password: 'Incorrecta2026!' })
      .expect(401);
    assert.deepEqual(wrong.body, missing.body);
    assert.equal(wrong.body.error.code, 'INVALID_CREDENTIALS');
  });

  it('rechaza sesión ausente, token inválido, expirado, emisor incorrecto y claims malformados', async () => {
    await request(app).get('/api/users/me').expect(401);
    const invalid = [
      'no-es-jwt',
      tokenFor(user, { expiresIn: -1 }),
      tokenFor(user, { issuer: 'otra-app' }),
      tokenFor(user, { subject: 'no-es-id' }),
      tokenFor(user, { subject: '2147483648' }),
      tokenFor(user, { algorithm: 'HS384' }),
      tokenFor(user, {}, { version: '0' }),
    ];
    for (const value of invalid)
      await request(app).get('/api/users/me').set(authorized(value)).expect(401);
    await user.destroy();
    await request(app).get('/api/users/me').set(authorized(token)).expect(401);
  });

  it('solo consulta y modifica el perfil propio y no permite cambiar el rol', async () => {
    const response = await request(app)
      .put('/api/users/me')
      .set(authorized(token))
      .send({ nombre: 'Nombre actualizado', email: 'perfil-editado@miniaula.test' })
      .expect(200);
    assert.equal(response.body.data.user.id, user.id);
    noPrivateFields(response.body);
    await request(app)
      .put('/api/users/me')
      .set(authorized(token))
      .send({ nombre: 'Manipulado', email: user.email, id: 1, rol: 'instructor' })
      .expect(422);
    await request(app).get('/api/users/me?userId=1').set(authorized(token)).expect(422);
    const other = await Usuario.findOne({ where: { email: 'ana@miniaula.test' } });
    assert.equal(other.nombre, 'Ana Torres');
  });

  it('rechaza cambiar a un email ya utilizado sin modificar el perfil', async () => {
    await request(app)
      .put('/api/users/me')
      .set(authorized(token))
      .send({ nombre: 'No guardar', email: 'ana@miniaula.test' })
      .expect(409);
    await user.reload();
    assert.equal(user.nombre, 'Usuario de pruebas');
  });

  it('exige la contraseña actual, cambia el hash e invalida los tokens anteriores', async () => {
    const input = { nombre: user.nombre, email: user.email, password: 'NuevaClave2026!' };
    await request(app).put('/api/users/me').set(authorized(token)).send(input).expect(422);
    await request(app)
      .put('/api/users/me')
      .set(authorized(token))
      .send({ ...input, currentPassword: 'Incorrecta2026!' })
      .expect(400);
    const updated = await request(app)
      .put('/api/users/me')
      .set(authorized(token))
      .send({ ...input, currentPassword: 'Pruebas2026!' })
      .expect(200);
    await request(app).get('/api/users/me').set(authorized(token)).expect(401);
    await request(app).get('/api/users/me').set(authorized(updated.body.data.token)).expect(200);
    await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'Pruebas2026!' })
      .expect(401);
    await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'NuevaClave2026!' })
      .expect(200);
  });

  it('cierra sesión sin cuerpo e invalida todas las sesiones anteriores del usuario', async () => {
    const another = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'Pruebas2026!' })
      .expect(200);
    const response = await request(app).post('/api/auth/logout').set(authorized(token)).expect(204);
    assert.equal(response.text, '');
    await request(app).get('/api/users/me').set(authorized(token)).expect(401);
    await request(app).get('/api/users/me').set(authorized(another.body.data.token)).expect(401);
    await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'Pruebas2026!' })
      .expect(200);
  });

  it('el guard de rol utiliza el usuario de la base, no un rol inyectado en el JWT', async () => {
    const protectedApp = express();
    protectedApp.get('/instructor', authenticate, role('instructor'), (req, res) =>
      res.sendStatus(204),
    );
    protectedApp.use(errorHandler);
    const injected = tokenFor(user, {}, { rol: 'instructor' });
    const forbidden = await request(protectedApp)
      .get('/instructor')
      .set(authorized(injected))
      .expect(403);
    assert.equal(forbidden.body.error.code, 'ROLE_FORBIDDEN');
    const teacher = await Usuario.findOne({ where: { email: 'ana@miniaula.test' } });
    await request(protectedApp)
      .get('/instructor')
      .set(authorized(tokenFor(teacher)))
      .expect(204);
  });

  it('limita los intentos de login y conserva el formato de errores en 429', async () => {
    let limited;
    for (let attempt = 0; attempt < 31; attempt += 1) {
      const response = await request(app).post('/api/auth/login').send({});
      if (response.status === 429) {
        limited = response;
        break;
      }
      assert.equal(response.status, 422);
    }
    assert.ok(limited);
    assert.equal(limited.body.error.code, 'RATE_LIMIT');
    assert.equal(limited.body.error.details, null);
    assert.ok(limited.headers['retry-after']);
  });
});
