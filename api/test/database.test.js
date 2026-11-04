import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { db, Usuario, Curso, Leccion, Pregunta, Inscripcion, Progreso } from '../src/db/models.js';
import { migrate } from '../src/db/migrate.js';
import { seed } from '../src/db/seed.js';
import { useTestDatabase } from './helpers/database.js';

useTestDatabase();

describe('Migración y datos de demostración', () => {
  it('se puede repetir la migración y el seed sin duplicar información', async () => {
    const models = [Usuario, Curso, Leccion, Pregunta, Inscripcion, Progreso];
    const counts = await Promise.all(models.map((model) => model.count()));
    await migrate();
    await seed();
    assert.deepEqual(await Promise.all(models.map((model) => model.count())), counts);
    const [migrations] = await db.query('SELECT name FROM __migrations');
    assert.deepEqual(
      migrations.map(({ name }) => name),
      ['001-initial.sql'],
    );
  });

  it('incluye dos instructores, tres estudiantes y tres cursos publicados con cinco lecciones y cuestionario', async () => {
    assert.equal(await Usuario.count({ where: { rol: 'instructor' } }), 2);
    assert.equal(await Usuario.count({ where: { rol: 'estudiante' } }), 3);
    const courses = await Curso.findAll({
      where: { estado: 'publicado' },
      include: [
        { model: Leccion, as: 'lecciones', include: [{ model: Pregunta, as: 'preguntas' }] },
      ],
    });
    assert.equal(courses.length, 3);
    for (const course of courses) {
      assert.equal(course.lecciones.length, 5);
      assert.deepEqual(course.lecciones.map(({ orden }) => orden).sort(), [1, 2, 3, 4, 5]);
      assert.ok(
        course.lecciones.some(
          (lesson) => lesson.tipo === 'cuestionario' && lesson.preguntas.length > 0,
        ),
      );
    }
    for (const user of await Usuario.findAll()) {
      assert.notEqual(user.passwordHash, 'MiniAula2026!');
      assert.ok(await bcrypt.compare('MiniAula2026!', user.passwordHash));
    }
  });

  it('la base de datos impide repetir inscripción y progreso', async () => {
    const enrollment = await Inscripcion.findOne();
    await assert.rejects(
      Inscripcion.create({ estudianteId: enrollment.estudianteId, cursoId: enrollment.cursoId }),
      { name: 'SequelizeUniqueConstraintError' },
    );
    const progress = await Progreso.findOne();
    await assert.rejects(
      Progreso.create({ inscripcionId: progress.inscripcionId, leccionId: progress.leccionId }),
      { name: 'SequelizeUniqueConstraintError' },
    );
  });

  it('impide intentos o notas fuera del rango y conserva relaciones válidas', async () => {
    const progress = await Progreso.findOne();
    await assert.rejects(progress.update({ intentos: 4 }), { name: 'SequelizeDatabaseError' });
    await assert.rejects(progress.update({ mejorNota: 101 }), { name: 'SequelizeDatabaseError' });
    await assert.rejects(
      Curso.create({
        titulo: 'Curso huérfano',
        descripcion: 'Sin instructor',
        categoria: 'Pruebas',
        nivel: 'Inicial',
        instructorId: 999999,
      }),
      { name: 'SequelizeForeignKeyConstraintError' },
    );
  });
});
