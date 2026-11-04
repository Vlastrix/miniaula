import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from './useAuth';
import { useRemote } from './useRemote';
import { useAction } from './useAction';
import { loadLearning } from '../services/learning-loader';
import { learningApi } from '../services/learning.service';

export function useLearning(courseId, lessonId) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const action = useAction();
  const [actionLessonId, setActionLessonId] = useState(null);
  const resource = useRemote(() => loadLearning(courseId, lessonId), [courseId, lessonId, user.id]);
  const selected = resource.data?.lesson?.id || resource.data?.blocked?.id;
  useEffect(() => {
    if (!lessonId && !resource.loading && selected)
      navigate(`/aprender/${courseId}/${selected}`, { replace: true });
  }, [courseId, lessonId, selected, resource.loading, navigate]);

  async function complete(id) {
    setActionLessonId(id);
    const response = await action.run(
      () => learningApi.complete(id),
      'Lección completada. ¡Sigue así!',
    );
    if (!response) return;
    resource.updateData((current) => {
      if (!current || current.lesson?.id !== id) return current;
      const state = response.progreso.lecciones.find((item) => item.id === id);
      return { ...current, snapshot: response.progreso, lesson: { ...current.lesson, ...state } };
    });
  }
  return {
    resource,
    complete,
    busy: action.busy,
    error: actionLessonId === selected ? action.error : null,
  };
}
