import { useNavigate } from 'react-router';
import { useAuth } from './useAuth';
import { useRemote } from './useRemote';
import { useAction } from './useAction';
import { learningApi } from '../services/learning.service';

export function useCourseEnrollment(courseId) {
  const auth = useAuth();
  const action = useAction();
  const navigate = useNavigate();
  const resource = useRemote(async () => {
    if (!auth.user || auth.user.rol !== 'estudiante' || auth.loading || auth.error)
      return { enrolled: false };
    try {
      return { enrolled: true, snapshot: await learningApi.progress(courseId) };
    } catch (failure) {
      if (failure.status === 403 && failure.code === 'NOT_ENROLLED') return { enrolled: false };
      throw failure;
    }
  }, [courseId, auth.user?.id, auth.loading, Boolean(auth.error)]);

  async function enroll() {
    const enrollment = await action.run(async () => {
      try {
        return await learningApi.enroll(courseId);
      } catch (failure) {
        if (failure.status === 409 && failure.code === 'ALREADY_ENROLLED')
          return { enrolled: true };
        throw failure;
      }
    }, 'Ya formas parte de este curso.');
    if (enrollment) navigate(`/aprender/${courseId}`);
  }
  return { auth, action, resource, enroll };
}
