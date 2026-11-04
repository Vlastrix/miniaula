import { useState } from 'react';
import { Button } from '../UI';
import ConfirmDialog from '../ui/ConfirmDialog';
import QuestionForm from './QuestionForm';
import QuestionCard from './QuestionCard';
import { useAction } from '../../hooks/useAction';
import { questionApi } from '../../services/question.service';

export default function QuestionEditor({ lesson, onReload }) {
  const action = useAction();
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const questions = lesson.preguntas || [];
  function saved() {
    setEditing(null);
    setCreating(false);
    onReload();
  }
  async function remove() {
    if (await action.run(() => questionApi.remove(deleting.id), 'Pregunta eliminada.')) {
      setDeleting(null);
      onReload();
    }
  }
  return (
    <section className="mt-8 border-t border-slate-200 pt-6" aria-label="Editor de preguntas">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2>Preguntas ({questions.length})</h2>
        <Button
          type="button"
          className="btn-secondary"
          disabled={
            lesson.tieneIntentos ||
            action.busy ||
            questions.length >= 100 ||
            creating ||
            Boolean(editing)
          }
          onClick={() => setCreating(true)}
        >
          Agregar pregunta
        </Button>
      </div>
      {lesson.tieneIntentos && (
        <p className="muted my-4">
          Este cuestionario ya tiene intentos. Sus preguntas y nota mínima se conservan para
          mantener válidas las evaluaciones.
        </p>
      )}
      {(creating || editing) && (
        <QuestionForm
          key={editing?.id || 'new'}
          lessonId={lesson.id}
          question={editing}
          onSaved={saved}
          onCancel={() => {
            setCreating(false);
            setEditing(null);
          }}
        />
      )}
      {questions.length ? (
        <div className="mt-5 space-y-4">
          {questions.map((question, index) => (
            <QuestionCard
              key={question.id}
              question={question}
              index={index}
              disabled={lesson.tieneIntentos || action.busy}
              onEdit={(question) => {
                setCreating(false);
                setEditing(question);
              }}
              onDelete={setDeleting}
            />
          ))}
        </div>
      ) : (
        <p role="status" className="muted mt-5">
          Agrega al menos una pregunta antes de publicar el curso.
        </p>
      )}
      {deleting && (
        <ConfirmDialog
          title="¿Eliminar pregunta?"
          busy={action.busy}
          error={action.error}
          onClose={() => setDeleting(null)}
          onConfirm={remove}
        >
          Se eliminará «{deleting.enunciado}».
        </ConfirmDialog>
      )}
    </section>
  );
}
