import { useId } from 'react';
import { Button, ErrorBox } from '../UI';
import { useQuestionForm } from '../../hooks/useQuestionForm';

export default function QuestionForm({ lessonId, question, onSaved, onCancel }) {
  const group = useId();
  const form = useQuestionForm(lessonId, question, onSaved);
  return (
    <form
      className="form-stack mt-5"
      onSubmit={form.submit}
      aria-label={question ? 'Editar pregunta' : 'Nueva pregunta'}
    >
      <label>
        Enunciado de la pregunta
        <textarea
          name="enunciado"
          rows={3}
          required
          maxLength={2000}
          defaultValue={question?.enunciado || ''}
        />
      </label>
      <fieldset className="space-y-4" disabled={form.busy}>
        <legend className="mb-4">Opciones y respuesta correcta</legend>
        {form.options.map((option, index) => (
          <div className="question-option-editor" key={index}>
            <label>
              Opción {String.fromCharCode(65 + index)}
              <input
                required
                maxLength={500}
                value={option}
                onChange={(event) =>
                  form.setOptions((current) =>
                    current.map((value, position) =>
                      position === index ? event.target.value : value,
                    ),
                  )
                }
              />
            </label>
            <label className="correct-choice">
              <input
                type="radio"
                required
                name={group}
                value={index}
                checked={form.correct === String(index)}
                onChange={() => form.setCorrect(String(index))}
                aria-label={`Opción ${String.fromCharCode(65 + index)} correcta`}
              />
              Correcta
            </label>
            <button
              type="button"
              className="text-sm text-rose-700"
              disabled={form.options.length <= 2}
              aria-label={`Quitar opción ${String.fromCharCode(65 + index)}`}
              onClick={() => form.removeOption(index)}
            >
              Quitar
            </button>
          </div>
        ))}
        <Button
          className="btn-secondary"
          type="button"
          disabled={form.options.length >= 6}
          onClick={() => form.setOptions((current) => [...current, ''])}
        >
          Agregar opción
        </Button>
      </fieldset>
      <ErrorBox error={form.error} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" busy={form.busy}>
          Guardar pregunta
        </Button>
        <Button type="button" className="btn-secondary" disabled={form.busy} onClick={onCancel}>
          Cancelar pregunta
        </Button>
      </div>
    </form>
  );
}
