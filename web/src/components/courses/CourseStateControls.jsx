import { Button } from '../UI';
import StatusBadge from './StatusBadge';

const states = {
  borrador: 'Pasar a borrador',
  publicado: 'Publicar curso',
  archivado: 'Archivar curso',
};

export default function CourseStateControls({ course, busy, onChange }) {
  return (
    <section
      aria-label="Publicación del curso"
      className="panel mb-7 flex flex-wrap items-center justify-between gap-5"
    >
      <div>
        <StatusBadge status={course.estado} />
        <p className="muted mt-2 text-sm">
          {course.lecciones.length} lecciones · Guarda cada sección antes de publicar.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        {Object.entries(states)
          .filter(([state]) => state !== course.estado)
          .map(([state, label]) => (
            <Button
              type="button"
              key={state}
              busy={busy}
              className={state === 'publicado' ? '' : 'btn-secondary'}
              onClick={() => onChange(state)}
            >
              {label}
            </Button>
          ))}
      </div>
    </section>
  );
}
