import { useSearchParams } from 'react-router';
import { useAuth } from './useAuth';
import { useRemote } from './useRemote';
import { summaryApi } from '../services/summary.service';

export function useInstructorSummary(id) {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const page = params.get('page') || '1';
  const resource = useRemote(() => summaryApi.course(id, { page, limit: 9 }), [id, page, user.id]);
  return { resource, changePage: (next) => setParams({ page: next }) };
}
