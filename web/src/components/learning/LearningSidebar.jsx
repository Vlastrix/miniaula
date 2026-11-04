import { Link } from 'react-router';
import { Check, LockKeyhole } from 'lucide-react';
import ProgressBar from './ProgressBar';

export default function LearningSidebar({ snapshot, selected }) {
  return (
    <aside className="panel learning-sidebar">
      <p className="eyebrow">TU CAMINO, PASO A PASO</p>
      <h2 className="my-4 break-words">{snapshot.curso.titulo}</h2>
      <p className="mb-3 flex flex-wrap justify-between gap-2 text-sm">
        <span>
          {snapshot.completadas} de {snapshot.totalLecciones} completadas
        </span>
        <strong>{snapshot.porcentaje}%</strong>
      </p>
      <ProgressBar value={snapshot.porcentaje} />
      <nav aria-label="Lecciones del curso" className="mt-6 space-y-2">
        {snapshot.lecciones.map((lesson) => (
          <div
            key={lesson.id}
            className={`learning-step ${lesson.id === selected ? 'learning-current' : ''}`}
          >
            {lesson.desbloqueada ? (
              <Link
                to={`/aprender/${snapshot.curso.id}/${lesson.id}`}
                aria-current={lesson.id === selected ? 'step' : undefined}
              >
                <span className="step-number">
                  {lesson.completada ? <Check size={17} aria-label="Completada" /> : lesson.orden}
                </span>
                <span>
                  <strong>{lesson.titulo}</strong>
                  <small>
                    {lesson.tipo === 'cuestionario' ? 'Cuestionario' : 'Contenido'}
                    {lesson.completada ? ' · Completada' : ''}
                  </small>
                </span>
              </Link>
            ) : (
              <div className="learning-locked" aria-label={`${lesson.titulo}, bloqueada`}>
                <span className="step-number">
                  <LockKeyhole size={17} />
                </span>
                <span>
                  <strong>{lesson.titulo}</strong>
                  <small>Completa el paso anterior</small>
                </span>
              </div>
            )}
          </div>
        ))}
      </nav>
      {snapshot.curso.estado !== 'publicado' && (
        <p className="muted mt-5 text-sm">
          Este curso ya no acepta inscripciones. Tu acceso y avance se conservan.
        </p>
      )}
    </aside>
  );
}
