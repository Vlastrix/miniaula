import { useState } from 'react';
import { useAction } from './useAction';
import { lessonApi } from '../services/lesson.service';

export function useLessonForm(courseId, lesson, onSaved) {
  const action = useAction();
  const [clientError, setClientError] = useState(null);
  async function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const input = Object.fromEntries(
      ['titulo', 'contenido', 'videoUrl'].map((key) => [key, values.get(key).trim()]),
    );
    let message;
    if (!input.titulo) message = 'Ingresa el título de la lección.';
    else if (!input.contenido && !input.videoUrl) message = 'Agrega texto o un enlace a video.';
    else if (input.videoUrl && !/^https?:\/\//i.test(input.videoUrl))
      message = 'Usa un enlace HTTP o HTTPS.';
    if (message) {
      setClientError({ message });
      return;
    }
    setClientError(null);
    const saved = await action.run(
      () => (lesson ? lessonApi.update(lesson.id, input) : lessonApi.create(courseId, input)),
      'Lección guardada.',
    );
    if (saved) onSaved(saved);
  }
  return { submit, busy: action.busy, error: clientError || action.error };
}
