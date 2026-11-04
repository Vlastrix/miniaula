import { ArrowUp, ArrowDown, BookOpen, FileQuestion } from 'lucide-react';

export default function LessonList({ lessons, selected, busy, onSelect, onReorder }) {
  return (
    <ol className="space-y-3" aria-label="Orden de las lecciones">
      {lessons.map((lesson, index) => (
        <li
          key={lesson.id}
          className={`lesson-row ${selected === lesson.id ? 'lesson-selected' : ''}`}
        >
          <button
            className="lesson-select"
            type="button"
            onClick={() => onSelect(lesson.id)}
            aria-pressed={selected === lesson.id}
          >
            {lesson.tipo === 'cuestionario' ? (
              <FileQuestion size={20} className="shrink-0" />
            ) : (
              <BookOpen size={20} className="shrink-0" />
            )}
            <span>
              <small className="eyebrow">PASO {index + 1}</small>
              <strong className="block break-words">{lesson.titulo}</strong>
            </span>
          </button>
          <div className="flex gap-1">
            <button
              className="icon-button"
              type="button"
              aria-label={`Subir ${lesson.titulo}`}
              disabled={busy || index === 0}
              onClick={() => onReorder(index, -1)}
            >
              <ArrowUp size={17} />
            </button>
            <button
              className="icon-button"
              type="button"
              aria-label={`Bajar ${lesson.titulo}`}
              disabled={busy || index === lessons.length - 1}
              onClick={() => onReorder(index, 1)}
            >
              <ArrowDown size={17} />
            </button>
          </div>
        </li>
      ))}
    </ol>
  );
}
