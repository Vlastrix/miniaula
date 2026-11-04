import { courses } from './seeds/demo-courses.js';
import bcrypt from 'bcrypt';
import { pathToFileURL } from 'node:url';
import { db, Usuario, Curso, Leccion, Pregunta, Inscripcion, Progreso } from './models.js';
import { migrate } from './migrate.js';

export async function seed() {
  await db.transaction(async (transaction) => {
    await db.query('SELECT pg_advisory_xact_lock(728105)', { transaction });
    if (await Usuario.findOne({ where: { email: 'ana@miniaula.test' }, transaction })) return;
    const passwordHash = await bcrypt.hash('MiniAula2026!', 12);
    const users = [];
    for (const [nombre, email, rol] of [
      ['Ana Torres', 'ana@miniaula.test', 'instructor'],
      ['Diego Mendoza', 'diego@miniaula.test', 'instructor'],
      ['Alex Rivera', 'alex@miniaula.test', 'estudiante'],
      ['Sofía López', 'sofia@miniaula.test', 'estudiante'],
      ['Mateo Vargas', 'mateo@miniaula.test', 'estudiante'],
    ])
      users.push(await Usuario.create({ nombre, email, rol, passwordHash }, { transaction }));
    const created = [];
    for (const [index, template] of courses.entries()) {
      const course = await Curso.create(
        {
          titulo: template.titulo,
          descripcion: template.descripcion,
          categoria: template.categoria,
          nivel: template.nivel,
          estado: 'publicado',
          instructorId: users[index === 1 ? 1 : 0].id,
        },
        { transaction },
      );
      const lessons = [];
      for (const [position, [titulo, contenido]] of template.lecciones.entries()) {
        const lesson = await Leccion.create(
          {
            cursoId: course.id,
            titulo,
            contenido,
            tipo: position === 2 ? 'cuestionario' : 'contenido',
            orden: position + 1,
            notaMinima: 70,
          },
          { transaction },
        );
        lessons.push(lesson);
        if (position === 2)
          for (const [enunciado, opciones] of template.preguntas)
            await Pregunta.create(
              { leccionId: lesson.id, enunciado, opciones, indiceCorrecto: 0 },
              { transaction },
            );
      }
      created.push({ course, lessons });
    }
    const first = await Inscripcion.create(
      { estudianteId: users[2].id, cursoId: created[0].course.id },
      { transaction },
    );
    for (const lesson of created[0].lessons.slice(0, 2))
      await Progreso.create(
        { inscripcionId: first.id, leccionId: lesson.id, completada: true },
        { transaction },
      );
    await Progreso.create(
      { inscripcionId: first.id, leccionId: created[0].lessons[2].id, intentos: 1, mejorNota: 0 },
      { transaction },
    );
    const second = await Inscripcion.create(
      { estudianteId: users[3].id, cursoId: created[1].course.id },
      { transaction },
    );
    await Progreso.create(
      { inscripcionId: second.id, leccionId: created[1].lessons[0].id, completada: true },
      { transaction },
    );
    console.log('Seed de demostración aplicado.');
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await migrate();
    await seed();
  } finally {
    await db.close();
  }
}
