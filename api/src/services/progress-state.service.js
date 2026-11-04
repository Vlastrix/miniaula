import { Leccion, Progreso } from '../db/models.js';

function completedLesson(lesson, progress) {
  if (!progress?.completada) return false;
  return (
    lesson.tipo !== 'cuestionario' ||
    (progress.mejorNota !== null && progress.mejorNota >= lesson.notaMinima)
  );
}

export async function lessonStates(enrollment, transaction) {
  const lessons = await Leccion.findAll({
    where: { cursoId: enrollment.cursoId },
    transaction,
    attributes: ['id', 'titulo', 'tipo', 'orden', 'notaMinima'],
    order: [['orden', 'ASC']],
  });
  const progress = await Progreso.findAll({
    where: { inscripcionId: enrollment.id },
    transaction,
    attributes: ['leccionId', 'completada', 'intentos', 'mejorNota'],
  });
  const byLesson = new Map(progress.map((state) => [state.leccionId, state]));
  let previousDone = true;
  return lessons.map((lesson) => {
    const state = byLesson.get(lesson.id);
    const unlocked = previousDone;
    const completed = completedLesson(lesson, state);
    previousDone = previousDone && completed;
    return {
      ...lesson.toJSON(),
      desbloqueada: unlocked,
      completada: completed,
      intentos: state?.intentos || 0,
      mejorNota: state?.mejorNota ?? null,
    };
  });
}
