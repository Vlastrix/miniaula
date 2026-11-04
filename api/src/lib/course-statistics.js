import { isLessonCompleted } from './lesson-progress.js';

const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const average = (values) =>
  values.length ? round(values.reduce((sum, value) => sum + value, 0) / values.length) : null;

function studentStatistics(lessons, enrollment) {
  const progress = new Map(enrollment.progresos.map((state) => [state.leccionId, state]));
  const completed = new Set(
    lessons
      .filter((lesson) => isLessonCompleted(lesson, progress.get(lesson.id)))
      .map((lesson) => lesson.id),
  );
  const grades = lessons
    .filter((lesson) => lesson.tipo === 'cuestionario')
    .map((lesson) => progress.get(lesson.id))
    .filter((state) => state?.intentos > 0 && state.mejorNota !== null)
    .map((state) => state.mejorNota);
  return {
    id: enrollment.estudiante.id,
    nombre: enrollment.estudiante.nombre,
    porcentaje: lessons.length ? Math.floor((completed.size / lessons.length) * 100) : 0,
    completado: lessons.length > 0 && completed.size === lessons.length,
    notaPromedio: average(grades),
    completed,
    grades,
    nextId: lessons.find((lesson) => !completed.has(lesson.id))?.id ?? null,
  };
}

export function courseStatistics(lessons, enrollments) {
  const students = enrollments.map((enrollment) => studentStatistics(lessons, enrollment));
  const completed = students.reduce((sum, student) => sum + student.completed.size, 0);
  const total = students.length * lessons.length;
  const stops = new Map();
  for (const student of students)
    if (student.nextId !== null) stops.set(student.nextId, (stops.get(student.nextId) || 0) + 1);
  const lessonStats = lessons.map((lesson) => ({
    id: lesson.id,
    titulo: lesson.titulo,
    tipo: lesson.tipo,
    orden: lesson.orden,
    completados: students.filter((student) => student.completed.has(lesson.id)).length,
    detenidos: stops.get(lesson.id) || 0,
  }));
  // En empates se conserva la primera lección del temario actual.
  const bottleneck = lessonStats.reduce(
    (best, lesson) => (lesson.detenidos > (best?.detenidos || 0) ? lesson : best),
    null,
  );
  return {
    inscritos: students.length,
    progresoPromedio: total ? round((completed / total) * 100) : 0,
    notaPromedio: average(students.flatMap((student) => student.grades)),
    leccionMayorDetencion: bottleneck
      ? { id: bottleneck.id, titulo: bottleneck.titulo, estudiantes: bottleneck.detenidos }
      : null,
    lecciones: lessonStats,
    estudiantes: students.map(({ id, nombre, porcentaje, notaPromedio, completado }) => ({
      id,
      nombre,
      porcentaje,
      notaPromedio,
      completado,
    })),
  };
}
