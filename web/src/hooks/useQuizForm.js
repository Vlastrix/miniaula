import { useState } from 'react';

export function useQuizForm(lesson, onSubmit) {
  const [answers, setAnswers] = useState({});
  const [error, setError] = useState(null);
  async function submit(event) {
    event.preventDefault();
    if (lesson.preguntas.some((question) => answers[question.id] === undefined)) {
      setError({ message: 'Responde todas las preguntas antes de enviar.' });
      return;
    }
    setError(null);
    await onSubmit(
      lesson.id,
      lesson.preguntas.map((question) => ({
        preguntaId: question.id,
        opcion: Number(answers[question.id]),
      })),
    );
  }
  return { answers, setAnswers, error, submit };
}
