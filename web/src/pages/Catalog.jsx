import { Link } from 'react-router';
import { PageHeading } from '../components/UI';
import RemoteState from '../components/ui/RemoteState';
import EmptyState from '../components/ui/EmptyState';
import Pagination from '../components/ui/Pagination';
import CatalogFilters from '../components/courses/CatalogFilters';
import CourseCard from '../components/courses/CourseCard';
import { useCatalog } from '../hooks/useCatalog';

export default function Catalog() {
  const { query, resource, search, setPage } = useCatalog();
  return (
    <main id="contenido" className="page-wrap">
      <PageHeading eyebrow="UN NUEVO CAMINO" title="Encuentra tu próximo paso">
        Explora cursos para aprender algo nuevo, a tu ritmo.
      </PageHeading>
      <CatalogFilters query={query} onSearch={search} />
      <RemoteState resource={resource}>
        {({ data, meta }) => (
          <>
            <p className="muted mb-5" aria-live="polite">
              {meta.total} cursos encontrados
            </p>
            {data.length ? (
              <div className="course-grid">
                {data.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            ) : (
              <EmptyState title="No encontramos cursos con estos filtros">
                Prueba otra búsqueda o{' '}
                <Link className="text-indigo-600 underline" to="/catalogo">
                  limpia los filtros
                </Link>
                .
              </EmptyState>
            )}
            <Pagination meta={meta} onChange={setPage} />
          </>
        )}
      </RemoteState>
    </main>
  );
}
