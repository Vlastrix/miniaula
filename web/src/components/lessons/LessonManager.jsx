import { useState } from 'react';
import { Button } from '../UI';
import EmptyState from '../ui/EmptyState';
import LessonList from './LessonList';
import LessonForm from './LessonForm';

export default function LessonManager({ course, busy, onReload, onReorder, onDelete }) {
  const [selected, setSelected] = useState(null);
  const [adding, setAdding] = useState(false);
  const lesson = course.lecciones.find((item) => item.id === selected) || course.lecciones[0];
  function saved(item) {
    setAdding(false);
    setSelected(item.id);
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
          Agrega una lección de contenido para empezar.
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
              setSelected(id);
            }}
            onReorder={onReorder}
          />
        )}
        {(adding || lesson) && (
          <div className="panel">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2>{adding ? 'Nueva lección de contenido' : 'Editar lección'}</h2>
              {!adding && lesson.tipo === 'contenido' && (
                <button
                  type="button"
                  className="text-rose-700 font-semibold"
                  disabled={busy}
                  onClick={() => onDelete(lesson)}
                >
                  Eliminar lección
                </button>
              )}
            </div>
            {adding || lesson.tipo === 'contenido' ? (
              <LessonForm
                key={adding ? 'new' : `${lesson.id}-${lesson.actualizadoEn}`}
                courseId={course.id}
                lesson={adding ? null : lesson}
                onSaved={saved}
                onCancel={adding ? () => setAdding(false) : undefined}
              />
            ) : (
              <p className="muted mt-5">
                Esta lección es un cuestionario. Puedes cambiar su posición en el temario.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
