import { Button, ErrorBox } from '../UI';
import { useLessonForm } from '../../hooks/useLessonForm';

export default function LessonForm({ courseId, lesson, onSaved, onCancel }) {
  const form = useLessonForm(courseId, lesson, onSaved);
  return (
    <form className="form-stack mt-5" onSubmit={form.submit}>
      <label>
        Título de la lección
        <input name="titulo" required maxLength={160} defaultValue={lesson?.titulo || ''} />
      </label>
      <label>
        Texto de la lección
        <textarea
          name="contenido"
          rows={8}
          maxLength={50000}
          defaultValue={lesson?.contenido || ''}
        />
      </label>
      <label>
        Enlace a video
        <input
          name="videoUrl"
          type="url"
          maxLength={2000}
          defaultValue={lesson?.videoUrl || ''}
          placeholder="https://…"
        />
      </label>
      <p className="muted text-sm">
        Incluye texto, un enlace a video o ambos. El texto se muestra sin interpretar HTML.
      </p>
      <ErrorBox error={form.error} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" busy={form.busy}>
          Guardar lección
        </Button>
        {onCancel && (
          <Button type="button" className="btn-secondary" disabled={form.busy} onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
