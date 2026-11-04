import { useSearchParams } from 'react-router';
import { courseApi } from '../services/course.service';
import { useRemote } from './useRemote';

export function useCatalog() {
  const [params, setParams] = useSearchParams();
  const query = {
    q: params.get('q') || '',
    categoria: params.get('categoria') || '',
    page: params.get('page') || '1',
    limit: 9,
  };
  const resource = useRemote(
    () => courseApi.catalog(query),
    [query.q, query.categoria, query.page],
  );
  function change(next) {
    const values = { ...query, ...next };
    setParams(
      Object.fromEntries(Object.entries(values).filter(([key, value]) => key !== 'limit' && value)),
    );
  }
  return {
    query,
    resource,
    search: (filters) => change({ ...filters, page: 1 }),
    setPage: (page) => change({ page }),
  };
}
