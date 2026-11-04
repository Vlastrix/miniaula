import { Button, ErrorBox } from '../UI';
import EmptyState from '../ui/EmptyState';
import QuizSummary from '../learning/QuizSummary';
import QuizQuestion from './QuizQuestion';
import QuizResult from './QuizResult';
import { useQuizForm } from '../../hooks/useQuizForm';

export default function Quiz({ lesson, result, busy, onSubmit }) {
  const form = useQuizForm(lesson, onSubmit);
  const exhausted = lesson.intentos >= 3;
  return (
    <div className="mt-7">
      <QuizSummary lesson={lesson} />
      <QuizResult result={result} completed={lesson.completada} />
      {lesson.preguntas?.length ? (
        <form className="mt-7" aria-label="Responder cuestionario" onSubmit={form.submit}>
          <fieldset disabled={busy || exhausted}>
            <legend className="sr-only">Preguntas del cuestionario</legend>
            {lesson.preguntas.map((question, index) => (
              <QuizQuestion
                key={question.id}
                question={question}
                index={index}
                value={form.answers[question.id]}
                onChange={(value) =>
                  form.setAnswers((current) => ({ ...current, [question.id]: value }))
                }
              />
            ))}
          </fieldset>
          <ErrorBox error={form.error} />
          <p className="muted my-5 text-sm">
            {exhausted
              ? 'Has utilizado tus tres intentos. Conservamos tu mejor nota.'
              : 'Tu mejor nota siempre se conserva. Revisa tus respuestas antes de enviar.'}
          </p>
          <Button type="submit" busy={busy} disabled={exhausted}>
            Enviar respuestas
          </Button>
        </form>
      ) : (
        <div className="mt-5">
          <EmptyState title="El cuestionario todavía no tiene preguntas">
            El instructor está preparando esta actividad.
          </EmptyState>
        </div>
      )}
    </div>
  );
}
