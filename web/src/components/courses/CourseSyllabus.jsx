import { LockKeyhole, BookOpen, FileQuestion } from 'lucide-react';

export default function CourseSyllabus({ lessons }) {
  if (!lessons.length)
    return (
      <p role="status" className="muted">
        Este curso todavía no tiene lecciones.
      </p>
    );
  return (
    <ol className="mt-6 divide-y divide-slate-100">
      {lessons.map((lesson) => (
        <li key={lesson.id} className="flex items-center gap-4 py-5">
          {lesson.tipo === 'cuestionario' ? (
            <FileQuestion className="shrink-0 text-indigo-500" size={22} />
          ) : (
            <BookOpen className="shrink-0 text-indigo-500" size={22} />
          )}
          <div className="min-w-0 flex-1">
            <span className="eyebrow">PASO {lesson.orden}</span>
            <h3 className="font-semibold break-words">{lesson.titulo}</h3>
            <p className="muted text-sm">
              {lesson.tipo === 'cuestionario' ? 'Cuestionario' : 'Lección de contenido'}
            </p>
          </div>
          <LockKeyhole
            size={17}
            className="shrink-0 text-slate-400"
            aria-label="Contenido reservado"
          />
        </li>
      ))}
    </ol>
  );
}
