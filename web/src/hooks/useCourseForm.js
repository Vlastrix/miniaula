import { useState } from 'react';
import { useAction } from './useAction';
import { courseApi } from '../services/course.service';

export function useCourseForm(course, onSaved) {
  const action = useAction();
  const [clientError, setClientError] = useState(null);
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = Object.fromEntries(
      ['titulo', 'descripcion', 'categoria', 'nivel'].map((key) => [key, form.get(key).trim()]),
    );
    if (Object.values(input).some((value) => !value)) {
      setClientError({ message: 'Completa todos los campos del curso.' });
      return;
    }
    setClientError(null);
    const result = await action.run(
      () => (course ? courseApi.update(course.id, input) : courseApi.create(input)),
      course ? 'Información del curso actualizada.' : 'Borrador creado.',
    );
    if (result) onSaved(result);
  }
  return { submit, busy: action.busy, error: clientError || action.error };
}
