import { Link } from 'react-router';
import { ArrowRight, BookOpen } from 'lucide-react';
import StatusBadge from './StatusBadge';

export default function CourseCard({ course, instructor = false }) {
  return (
    <article className="panel course-card">
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
        <span>{course.categoria}</span>
        <span aria-hidden="true">·</span>
        <span>{course.nivel}</span>
        {instructor && <StatusBadge status={course.estado} />}
      </div>
      <h2 className="my-4">
        <Link to={instructor ? `/instructor/cursos/${course.id}` : `/cursos/${course.id}`}>
          {course.titulo}
        </Link>
      </h2>
      <p className="muted course-description">{course.descripcion}</p>
      <div className="mt-auto pt-6 text-sm text-slate-500">
        <p>{course.instructor?.nombre}</p>
        <p className="mt-2 flex items-center gap-2">
          <BookOpen size={16} />
          {course.totalLecciones} lecciones{instructor && ` · ${course.inscritos} inscritos`}
        </p>
      </div>
      <Link
        className="mt-5 inline-flex items-center gap-2 font-semibold text-indigo-600"
        to={instructor ? `/instructor/cursos/${course.id}` : `/cursos/${course.id}`}
      >
        {instructor ? 'Editar curso' : 'Ver curso'} <ArrowRight size={17} />
      </Link>
      {instructor && (
        <Link
          className="mt-3 font-semibold text-indigo-600"
          to={`/instructor/cursos/${course.id}/panel`}
        >
          Ver panel
        </Link>
      )}
    </article>
  );
}
