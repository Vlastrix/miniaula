import ProgressBar from '../learning/ProgressBar';
import EmptyState from '../ui/EmptyState';

export default function LessonCompletion({ lessons, enrolled }) {
  return (
    <section className="panel" aria-labelledby="completion-heading">
      <h2 id="completion-heading">Avance por lección</h2>
      {lessons.length ? (
        <ol className="summary-lessons">
          {lessons.map((lesson) => (
            <li key={lesson.id}>
              <div className="mb-3 flex flex-wrap justify-between gap-2">
                <h3>
                  {lesson.orden}. {lesson.titulo}
                </h3>
                <span className="muted text-sm">
                  {lesson.completados} de {enrolled} completaron
                </span>
              </div>
              <ProgressBar
                value={enrolled ? Math.round((lesson.completados / enrolled) * 100) : 0}
                label={`Completaron ${lesson.titulo}`}
              />
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState title="Todavía no hay lecciones">
          Agrega el primer paso desde el editor del curso.
        </EmptyState>
      )}
    </section>
  );
}
