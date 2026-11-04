import { Button, ErrorBox } from '../UI';
import { useLessonForm } from '../../hooks/useLessonForm';

export default function LessonForm({ courseId, lesson, onSaved, onCancel }) {
  const form = useLessonForm(courseId, lesson, onSaved);
  return (
    <form className="form-stack mt-5" onSubmit={form.submit}>
      <div>
        <label htmlFor="lesson-type">Tipo de lección</label>
        <select
          id="lesson-type"
          value={form.tipo}
          disabled={Boolean(lesson)}
          onChange={(event) => form.setTipo(event.target.value)}
        >
          <option value="contenido">Contenido</option>
          <option value="cuestionario">Cuestionario</option>
        </select>
      </div>
      <label>
        Título de la lección
        <input name="titulo" required maxLength={160} defaultValue={lesson?.titulo || ''} />
      </label>
      {form.tipo === 'cuestionario' && (
        <label>
          Nota mínima de aprobación
          <input
            name="notaMinima"
            type="number"
            min={1}
            max={100}
            step={1}
            required
            disabled={lesson?.tieneIntentos}
            defaultValue={lesson?.notaMinima ?? 70}
          />
        </label>
      )}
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
        {form.tipo === 'cuestionario'
          ? 'Guarda el cuestionario y agrega sus preguntas antes de publicar.'
          : 'Incluye texto, un enlace a video o ambos. El texto se muestra sin interpretar HTML.'}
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
