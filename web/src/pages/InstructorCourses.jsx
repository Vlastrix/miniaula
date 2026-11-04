import { Link, useSearchParams } from 'react-router';
import { PageHeading } from '../components/UI';
import RemoteState from '../components/ui/RemoteState';
import EmptyState from '../components/ui/EmptyState';
import Pagination from '../components/ui/Pagination';
import CourseCard from '../components/courses/CourseCard';
import { useRemote } from '../hooks/useRemote';
import { courseApi } from '../services/course.service';

export default function InstructorCourses() {
  const [params, setParams] = useSearchParams();
  const page = params.get('page') || '1';
  const resource = useRemote(() => courseApi.ownCourses({ page, limit: 9 }), [page]);
  return (
    <main id="contenido" className="page-wrap">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-5">
        <PageHeading eyebrow="ESPACIO DEL INSTRUCTOR" title="Mis cursos">
          Cada lección empieza con algo que quieres compartir.
        </PageHeading>
        <Link className="btn" to="/instructor/cursos/nuevo">
          Crear curso
        </Link>
      </div>
      <RemoteState resource={resource}>
        {({ data, meta }) => (
          <>
            {data.length ? (
              <div className="course-grid">
                {data.map((course) => (
                  <CourseCard key={course.id} course={course} instructor />
                ))}
              </div>
            ) : (
              <EmptyState title="Tu primera idea está por llegar">
                Crea un borrador y empieza a darle forma a tu curso.
              </EmptyState>
            )}
            <Pagination meta={meta} onChange={(next) => setParams({ page: next })} />
          </>
        )}
      </RemoteState>
    </main>
  );
}
