import { useState } from 'react';
import { useAction } from './useAction';
import { questionApi } from '../services/question.service';

export function useQuestionForm(lessonId, question, onSaved) {
  const action = useAction();
  const [options, setOptions] = useState(question?.opciones || ['', '']);
  const [correct, setCorrect] = useState(question ? String(question.indiceCorrecto) : '');
  const [clientError, setClientError] = useState(null);
  function removeOption(index) {
    setOptions((current) => current.filter((_, position) => position !== index));
    setCorrect((current) =>
      current === String(index)
        ? ''
        : current !== '' && Number(current) > index
          ? String(Number(current) - 1)
          : current,
    );
  }
  async function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const input = {
      enunciado: values.get('enunciado').trim(),
      opciones: options.map((option) => option.trim()),
      indiceCorrecto: Number(correct),
    };
    let message;
    if (!input.enunciado || input.opciones.some((option) => !option))
      message = 'Completa el enunciado y todas las opciones.';
    else if (new Set(input.opciones).size !== input.opciones.length)
      message = 'Las opciones no pueden repetirse.';
    else if (correct === '' || input.indiceCorrecto >= options.length)
      message = 'Selecciona la respuesta correcta.';
    if (message) {
      setClientError({ message });
      return;
    }
    setClientError(null);
    const result = await action.run(
      () =>
        question ? questionApi.update(question.id, input) : questionApi.create(lessonId, input),
      'Pregunta guardada.',
    );
    if (result) onSaved(result);
  }
  return {
    options,
    setOptions,
    correct,
    setCorrect,
    removeOption,
    submit,
    busy: action.busy,
    error: clientError || action.error,
  };
}
