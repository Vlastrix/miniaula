import { Link, useParams } from 'react-router';
import { PageHeading } from '../components/UI';
import RemoteState from '../components/ui/RemoteState';
import CourseSyllabus from '../components/courses/CourseSyllabus';
import EnrollmentAction from '../components/learning/EnrollmentAction';
import { useRemote } from '../hooks/useRemote';
import { courseApi } from '../services/course.service';

export default function CourseDetail() {
  const { id } = useParams();
  const resource = useRemote(() => courseApi.detail(id), [id]);
  return (
    <main id="contenido" className="page-wrap">
      <Link to="/catalogo" className="mb-6 inline-block text-indigo-600">
        ← Volver al catálogo
      </Link>
      <RemoteState resource={resource}>
        {(course) => (
          <>
            <PageHeading eyebrow={`${course.categoria} · ${course.nivel}`} title={course.titulo}>
              Por {course.instructor.nombre}
            </PageHeading>
            <p className="muted whitespace-pre-wrap break-words max-w-3xl mb-8">
              {course.descripcion}
            </p>
            <div className="mb-8">
              <EnrollmentAction courseId={course.id} />
            </div>
            <section className="panel max-w-3xl">
              <h2>El camino que vas a recorrer</h2>
              <p className="muted mt-3">
                Este es el temario. El contenido de las lecciones requiere inscripción y avance en
                el curso.
              </p>
              <CourseSyllabus lessons={course.lecciones} />
            </section>
          </>
        )}
      </RemoteState>
    </main>
  );
}
