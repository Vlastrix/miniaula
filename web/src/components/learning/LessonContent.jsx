import { ExternalLink, CheckCircle2 } from 'lucide-react';
import { Button, ErrorBox } from '../UI';
import Quiz from '../quizzes/Quiz';
import LessonNavigation from './LessonNavigation';

export default function LessonContent({
  snapshot,
  lesson,
  busy,
  error,
  onComplete,
  onAttempt,
  quizResult,
}) {
  const safeVideo = /^https?:\/\//i.test(lesson.videoUrl) ? lesson.videoUrl : null;
  return (
    <article className="panel learning-content">
      <p className="eyebrow">
        PASO {lesson.orden} DE {snapshot.totalLecciones}
      </p>
      <h1 className="my-5 text-3xl font-extrabold break-words">{lesson.titulo}</h1>
      <div className="lesson-text whitespace-pre-wrap break-words">{lesson.contenido}</div>
      {safeVideo && (
        <a
          className="my-6 inline-flex items-center gap-2 text-indigo-600 font-semibold"
          href={safeVideo}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ver video de la lección <ExternalLink size={17} />
        </a>
      )}
      {lesson.tipo === 'cuestionario' ? (
        <Quiz
          key={lesson.id}
          lesson={lesson}
          busy={busy}
          result={quizResult}
          onSubmit={onAttempt}
        />
      ) : (
        <div className="mt-8 border-t border-slate-200 pt-6">
          {lesson.completada ? (
            <p role="status" className="flex items-center gap-2 text-emerald-700 font-semibold">
              <CheckCircle2 size={21} />
              Lección completada.
            </p>
          ) : (
            <Button type="button" busy={busy} onClick={() => onComplete(lesson.id)}>
              Marcar como completada
            </Button>
          )}
        </div>
      )}
      <div className="mt-4">
        <ErrorBox error={error} />
      </div>
      <LessonNavigation snapshot={snapshot} lesson={lesson} />
    </article>
  );
}
