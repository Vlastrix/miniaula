import CourseFields from './CourseFields';
import { Button, ErrorBox } from '../UI';
import { useCourseForm } from '../../hooks/useCourseForm';

export default function CourseForm({ course, onSaved }) {
  const form = useCourseForm(course, onSaved);
  return (
    <form className="form-stack" onSubmit={form.submit}>
      <CourseFields course={course} />
      <ErrorBox error={form.error} />
      <div>
        <Button type="submit" busy={form.busy}>
          {course ? 'Guardar información' : 'Crear borrador'}
        </Button>
      </div>
    </form>
  );
}
