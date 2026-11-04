import { useRemote } from '../../hooks/useRemote';
import { courseApi } from '../../services/course.service';
import { Button, ErrorBox } from '../UI';
import CategoryFilter from './CategoryFilter';

export default function CatalogFilters({ query, onSearch }) {
  const categories = useRemote(courseApi.categories);
  return (
    <section aria-label="Filtros del catálogo" className="mb-8">
      <form
        className="form-stack catalog-filters"
        onSubmit={(event) => {
          event.preventDefault();
          const values = new FormData(event.currentTarget);
          onSearch({ q: values.get('q').trim(), categoria: values.get('categoria') });
        }}
        key={`${query.q}-${query.categoria}`}
      >
        <label>
          Buscar por título
          <input
            name="q"
            type="search"
            maxLength={160}
            defaultValue={query.q}
            placeholder="¿Qué quieres aprender?"
          />
        </label>
        <CategoryFilter
          key={query.categoria}
          initial={query.categoria}
          categories={categories.data || []}
        />
        <Button type="submit">Buscar cursos</Button>
      </form>
      {categories.loading && (
        <p className="muted mt-2" role="status">
          Cargando categorías…
        </p>
      )}
      {categories.error && (
        <div className="mt-3">
          <ErrorBox error={categories.error} />
          <button type="button" className="text-indigo-600 mt-2" onClick={categories.reload}>
            Reintentar categorías
          </button>
        </div>
      )}
    </section>
  );
}
