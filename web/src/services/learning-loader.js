import { learningApi } from './learning.service';

export async function loadLearning(courseId, lessonId) {
  const snapshot = await learningApi.progress(courseId);
  const selected = lessonId
    ? Number(lessonId)
    : snapshot.siguienteLeccionId || snapshot.lecciones[0]?.id;
  if (!selected && !lessonId) return { snapshot, lesson: null, blocked: null };
  const state = snapshot.lecciones.find((lesson) => lesson.id === selected);
  if (!Number.isInteger(selected) || !state) throw new Error('Esta lección no pertenece al curso.');
  if (!state.desbloqueada) return { snapshot, lesson: null, blocked: state };
  return { snapshot, lesson: await learningApi.lesson(selected), blocked: null };
}
