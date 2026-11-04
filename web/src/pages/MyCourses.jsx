import { Link, useSearchParams } from 'react-router';
import { PageHeading } from '../components/UI';
import RemoteState from '../components/ui/RemoteState';
import EmptyState from '../components/ui/EmptyState';
import Pagination from '../components/ui/Pagination';
import LearningCourseCard from '../components/learning/LearningCourseCard';
import { useRemote } from '../hooks/useRemote';
import { useAuth } from '../hooks/useAuth';
import { learningApi } from '../services/learning.service';

export default function MyCourses() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const page = params.get('page') || '1';
  const resource = useRemote(() => learningApi.myCourses({ page, limit: 9 }), [page, user.id]);
  return (
    <main id="contenido" className="page-wrap">
      <div className="mb-7 flex flex-wrap items-start justify-between gap-5">
        <PageHeading eyebrow="UN POCO MEJOR, CADA DÍA" title="Mis cursos">
          Tu camino de aprendizaje, una lección a la vez.
        </PageHeading>
        <Link className="btn btn-secondary" to="/catalogo">
          Explorar cursos
        </Link>
      </div>
      <RemoteState resource={resource}>
        {({ data, meta }) => (
          <>
            <p className="muted mb-5">{meta.total} cursos en tu camino</p>
            {data.length ? (
              <div className="course-grid">
                {data.map((enrollment) => (
                  <LearningCourseCard key={enrollment.id} enrollment={enrollment} />
                ))}
              </div>
            ) : (
              <EmptyState title="Tu primer paso empieza aquí">
                Explora el catálogo e inscríbete en un curso para empezar.
              </EmptyState>
            )}
            <Pagination meta={meta} onChange={(next) => setParams({ page: next })} />
          </>
        )}
      </RemoteState>
    </main>
  );
}
