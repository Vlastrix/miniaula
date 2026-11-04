import { Link } from 'react-router';

export default function LessonNavigation({ snapshot, lesson }) {
  const index = snapshot.lecciones.findIndex((item) => item.id === lesson.id);
  const previous = snapshot.lecciones[index - 1];
  const next = snapshot.lecciones[index + 1];
  return (
    <nav
      aria-label="Avanzar entre lecciones"
      className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6"
    >
      {previous?.desbloqueada ? (
        <Link
          className="text-indigo-600 font-semibold"
          to={`/aprender/${snapshot.curso.id}/${previous.id}`}
        >
          ← Lección anterior
        </Link>
      ) : (
        <span />
      )}
      {next?.desbloqueada ? (
        <Link className="btn" to={`/aprender/${snapshot.curso.id}/${next.id}`}>
          Siguiente lección →
        </Link>
      ) : snapshot.completado ? (
        <Link className="btn" to="/mis-cursos">
          Volver a Mis cursos
        </Link>
      ) : next ? (
        <p className="muted text-sm">Completa este paso para continuar.</p>
      ) : null}
    </nav>
  );
}
