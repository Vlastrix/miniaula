import { Link, useParams } from 'react-router';
import { Button, ErrorBox, PageHeading } from '../components/UI';
import RemoteState from '../components/ui/RemoteState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import CourseForm from '../components/courses/CourseForm';
import CourseStateControls from '../components/courses/CourseStateControls';
import LessonManager from '../components/lessons/LessonManager';
import { useCourseEditor } from '../hooks/useCourseEditor';

export default function CourseEditor() {
  const { id } = useParams();
  const editor = useCourseEditor(id);
  const { resource, action, deleting, setDeleting } = editor;
  return (
    <main id="contenido" className="page-wrap">
      <Link className="text-indigo-600" to="/instructor/cursos">
        ← Mis cursos
      </Link>
      <RemoteState resource={resource}>
        {(course) => (
          <>
            <PageHeading eyebrow="DALE FORMA AL APRENDIZAJE" title={course.titulo}>
              Una idea clara. Un paso a la vez.
            </PageHeading>
            <Link className="btn btn-secondary mb-6" to={`/instructor/cursos/${course.id}/panel`}>
              Ver panel del curso
            </Link>
            <ErrorBox error={deleting ? null : action.error} />
            <CourseStateControls course={course} busy={action.busy} onChange={editor.changeState} />
            <section className="panel">
              <h2 className="mb-5">La idea principal</h2>
              <CourseForm
                key={`${course.id}-${course.actualizadoEn}`}
                course={course}
                onSaved={resource.reload}
              />
            </section>
            <LessonManager
              selected={editor.selectedLessonId}
              onSelect={editor.setSelectedLessonId}
              course={course}
              busy={action.busy}
              onReload={resource.reload}
              onReorder={editor.reorder}
              onDelete={(lesson) =>
                setDeleting({ type: 'lección', id: lesson.id, title: lesson.titulo })
              }
            />
            <section className="mt-10 flex flex-wrap items-center justify-between gap-5 rounded-xl border border-rose-200 p-6">
              <div>
                <h2 className="font-bold">Eliminar curso</h2>
                <p className="muted text-sm">
                  Solo se eliminan cursos sin inscritos. Con estudiantes, archiva el curso.
                </p>
              </div>
              <Button
                type="button"
                className="btn-danger"
                disabled={action.busy}
                onClick={() => setDeleting({ type: 'curso', title: course.titulo })}
              >
                Eliminar curso
              </Button>
            </section>
          </>
        )}
      </RemoteState>
      {deleting && (
        <ConfirmDialog
          title={`¿Eliminar ${deleting.type}?`}
          busy={action.busy}
          error={action.error}
          onClose={() => setDeleting(null)}
          onConfirm={editor.remove}
        >
          Se eliminará «{deleting.title}». Esta acción no se puede deshacer.
        </ConfirmDialog>
      )}
    </main>
  );
}
