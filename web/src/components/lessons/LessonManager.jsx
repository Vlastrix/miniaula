import { useState } from 'react';
import { Button } from '../UI';
import EmptyState from '../ui/EmptyState';
import LessonList from './LessonList';
import LessonForm from './LessonForm';
import QuestionEditor from '../questions/QuestionEditor';

export default function LessonManager({
  course,
  busy,
  onReload,
  onReorder,
  onDelete,
  selected,
  onSelect,
}) {
  const [adding, setAdding] = useState(false);
  const lesson = course.lecciones.find((item) => item.id === selected) || course.lecciones[0];
  function saved(item) {
    setAdding(false);
    onSelect(item.id);
    onReload();
  }
  return (
    <section className="mt-10" aria-label="Gestión de lecciones">
      <div className="mb-5 flex flex-wrap justify-between items-center gap-4">
        <h2 className="text-2xl font-bold">El camino de tus estudiantes</h2>
        <Button type="button" disabled={busy} onClick={() => setAdding(true)}>
          Agregar lección
        </Button>
      </div>
      {!adding && !lesson && (
        <EmptyState title="Empieza con un primer paso">
          Agrega una lección de contenido o un cuestionario para empezar.
        </EmptyState>
      )}
      <div className="lesson-layout">
        {!!course.lecciones.length && (
          <LessonList
            lessons={course.lecciones}
            selected={adding ? null : lesson?.id}
            busy={busy}
            onSelect={(id) => {
              setAdding(false);
              onSelect(id);
            }}
            onReorder={onReorder}
          />
        )}
        {(adding || lesson) && (
          <div className="panel">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2>{adding ? 'Nueva lección' : 'Editar lección'}</h2>
              {!adding && (
                <button
                  type="button"
                  className="text-rose-700 font-semibold"
                  disabled={busy || lesson.tieneIntentos}
                  onClick={() => onDelete(lesson)}
                >
                  Eliminar lección
                </button>
              )}
            </div>
            <LessonForm
              key={adding ? 'new' : `${lesson.id}-${lesson.actualizadoEn}`}
              courseId={course.id}
              lesson={adding ? null : lesson}
              onSaved={saved}
              onCancel={adding ? () => setAdding(false) : undefined}
            />
            {!adding && lesson.tipo === 'cuestionario' && (
              <QuestionEditor key={lesson.id} lesson={lesson} onReload={onReload} />
            )}
          </div>
        )}
      </div>
    </section>
  );
}
