import { useState } from 'react';
import { useNavigate } from 'react-router';
import { courseApi } from '../services/course.service';
import { lessonApi } from '../services/lesson.service';
import { useRemote } from './useRemote';
import { useAction } from './useAction';

export function useCourseEditor(id) {
  const resource = useRemote(() => courseApi.editor(id), [id]);
  const action = useAction();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(null);
  const [selectedLessonId, setSelectedLessonId] = useState(null);
  async function changeState(state) {
    if (await action.run(() => courseApi.changeState(id, state), 'Estado del curso actualizado.'))
      resource.reload();
  }
  async function reorder(index, direction) {
    const ids = resource.data.lecciones.map((lesson) => lesson.id);
    const target = index + direction;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    if (await action.run(() => lessonApi.reorder(id, ids), 'Orden de las lecciones actualizado.'))
      resource.reload();
  }
  async function remove() {
    const course = deleting.type === 'curso';
    if (
      await action.run(
        () => (course ? courseApi.remove(id) : lessonApi.remove(deleting.id)),
        'Eliminado correctamente.',
      )
    ) {
      setDeleting(null);
      if (course) navigate('/instructor/cursos');
      else resource.reload();
    }
  }
  return {
    resource,
    action,
    deleting,
    setDeleting,
    changeState,
    reorder,
    remove,
    selectedLessonId,
    setSelectedLessonId,
  };
}
