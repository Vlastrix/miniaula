import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcrypt';
import { app } from '../src/app.js';
import { db, Usuario, Curso, Leccion, Pregunta, Inscripcion, Progreso } from '../src/db/models.js';
import { migrate } from '../src/db/migrate.js';
import { seed } from '../src/db/seed.js';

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

  it('expone Swagger y el contrato del único endpoint disponible', async () => {
    await request(app).get('/api/docs/').expect(200);
    const response = await request(app).get('/api/openapi.json').expect(200);
    assert.deepEqual(Object.keys(response.body.paths), ['/health']);
    assert.ok(response.body.paths['/health'].get.responses['503']);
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
