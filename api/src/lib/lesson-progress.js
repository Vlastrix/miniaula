export function isLessonCompleted(lesson, progress) {
  if (!progress?.completada) return false;
  return (
    lesson.tipo !== 'cuestionario' ||
    (progress.mejorNota !== null && progress.mejorNota >= lesson.notaMinima)
  );
}
