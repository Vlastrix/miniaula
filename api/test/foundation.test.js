import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import express from 'express';
import { errorHandler } from '../src/lib/errors.js';
import { app } from '../src/app.js';
import { useTestDatabase } from './helpers/database.js';
import { minimumEndpoints } from './helpers/minimum-endpoints.js';

useTestDatabase();

describe('Base de la API', () => {
  it('oculta el detalle interno de un error inesperado con respuesta 500 consistente', async () => {
    const isolated = express();
    const internal = new Error('Detalle privado de infraestructura');
    isolated.get('/', () => {
      throw internal;
    });
    isolated.use(errorHandler);
    const original = console.error;
    const logs = [];
    console.error = (...values) => logs.push(values);
    try {
      const response = await request(isolated).get('/').expect(500);
      assert.deepEqual(response.body, {
        error: { code: 'INTERNAL_ERROR', message: 'Ocurrió un error inesperado.', details: null },
      });
      assert.equal(logs.length, 1);
    } finally {
      console.error = original;
    }
  });
  it('comprueba PostgreSQL sin entregar usuarios ni respuestas de cuestionarios', async () => {
    const response = await request(app).get('/api/health').expect(200);
    assert.deepEqual(response.body, { data: { status: 'ok', database: 'connected' } });
    assert.equal(response.headers['x-powered-by'], undefined);
    assert.equal(response.headers['x-content-type-options'], 'nosniff');
  });

  it('expone Swagger y los contratos de los endpoints disponibles', async () => {
    await request(app).get('/api/docs/').expect(200);
    const response = await request(app).get('/api/openapi.json').expect(200);
    assert.deepEqual(Object.keys(response.body.paths).sort(), [
      '/auth/login',
      '/auth/logout',
      '/auth/register',
      '/categorias',
      '/cursos',
      '/cursos/{id}',
      '/cursos/{id}/estado',
      '/cursos/{id}/inscripcion',
      '/cursos/{id}/lecciones',
      '/cursos/{id}/lecciones/orden',
      '/cursos/{id}/progreso',
      '/health',
      '/inscripciones/mias',
      '/instructor/cursos',
      '/instructor/cursos/{id}',
      '/instructor/cursos/{id}/resumen',
      '/lecciones/{id}',
      '/lecciones/{id}/completar',
      '/lecciones/{id}/intentos',
      '/lecciones/{id}/preguntas',
      '/preguntas/{id}',
      '/users/me',
    ]);
    assert.ok(response.body.paths['/health'].get.responses['503']);
    assert.equal(response.body.components.securitySchemes.bearerAuth.scheme, 'bearer');
    assert.ok(response.body.paths['/users/me'].put.security.length);
    assert.ok(response.body.paths['/cursos/{id}/lecciones/orden'].patch.security.length);
    assert.ok(
      response.body.paths['/cursos'].get.parameters.some((parameter) => parameter.name === 'page'),
    );
    assert.ok(response.body.paths['/cursos/{id}'].delete.responses['409']);
    assert.ok(response.body.paths['/lecciones/{id}'].get.responses['403']);
    assert.ok(response.body.paths['/cursos/{id}/inscripcion'].post.responses['201']);
    assert.ok(response.body.paths['/lecciones/{id}/intentos'].post.responses['409']);
    assert.ok(response.body.paths['/preguntas/{id}'].put.security.length);
    assert.ok(response.body.paths['/instructor/cursos/{id}/resumen'].get.responses['403']);
  });

  it('documenta todos los métodos mínimos del PDF y conserva GET, PUT y DELETE de lecciones', async () => {
    const response = await request(app).get('/api/openapi.json').expect(200);
    const { paths } = response.body;
    const missing = minimumEndpoints.filter(([method, path]) => !paths[path]?.[method]);
    assert.deepEqual(missing, [], 'Faltan operaciones mínimas del PDF en Swagger.');
    const lesson = paths['/lecciones/{id}'];
    assert.deepEqual(Object.keys(lesson).sort(), ['delete', 'get', 'put']);
    for (const method of ['get', 'put', 'delete']) {
      assert.deepEqual(lesson[method].security, [{ bearerAuth: [] }]);
      assert.ok(lesson[method].responses['401']);
      assert.ok(lesson[method].responses['403']);
    }
    assert.equal(
      lesson.put.requestBody.content['application/json'].schema.$ref,
      '#/components/schemas/LessonInput',
    );
    assert.ok(lesson.put.responses['200']);
    assert.ok(lesson.delete.responses['204']);
    assert.equal(lesson.delete.responses['204'].content, undefined);
  });

  it('devuelve el formato centralizado para rutas inexistentes y JSON inválido', async () => {
    const missing = await request(app).get('/api/no-existe').expect(404);
    assert.deepEqual(missing.body, {
      error: { code: 'NOT_FOUND', message: 'La ruta no existe.', details: null },
    });
    const invalid = await request(app)
      .post('/api/no-existe')
      .set('Content-Type', 'application/json')
      .send('{')
      .expect(400);
    assert.equal(invalid.body.error.code, 'INVALID_JSON');
  });

  it('permite el origen configurado y no autoriza un origen ajeno', async () => {
    const allowed = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:8080')
      .expect(200);
    assert.equal(allowed.headers['access-control-allow-origin'], 'http://localhost:8080');
    const foreign = await request(app)
      .get('/api/health')
      .set('Origin', 'https://example.invalid')
      .expect(200);
    assert.equal(foreign.headers['access-control-allow-origin'], undefined);
  });
});
