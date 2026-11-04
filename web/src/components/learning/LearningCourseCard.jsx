import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import ProgressBar from './ProgressBar';
import StatusBadge from '../courses/StatusBadge';

export default function LearningCourseCard({ enrollment }) {
  const { curso, porcentaje, completadas, totalLecciones, completado } = enrollment;
  return (
    <article className="panel course-card">
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
        <span>
          {curso.categoria} · {curso.nivel}
        </span>
        {curso.estado !== 'publicado' && <StatusBadge status={curso.estado} />}
      </div>
      <h2 className="my-4">
        <Link to={`/aprender/${curso.id}`}>{curso.titulo}</Link>
      </h2>
      <p className="muted course-description">{curso.descripcion}</p>
      <p className="muted mt-auto pt-5 text-sm">Por {curso.instructor.nombre}</p>
      <div className="mt-5 flex justify-between gap-3 text-sm">
        <span>
          {completadas} de {totalLecciones} completadas
        </span>
        <strong>{porcentaje}%</strong>
      </div>
      <div className="mt-3">
        <ProgressBar value={porcentaje} label={`Avance de ${curso.titulo}`} />
      </div>
      <Link
        className="mt-5 inline-flex items-center gap-2 font-semibold text-indigo-600"
        to={`/aprender/${curso.id}`}
      >
        {completado ? 'Repasar curso' : 'Continuar aprendiendo'}
        <ArrowRight size={17} />
      </Link>
    </article>
  );
}
