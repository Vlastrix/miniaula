import { Link, useNavigate } from 'react-router';
import { PageHeading } from '../components/UI';
import CourseForm from '../components/courses/CourseForm';

export default function CourseCreate() {
  const navigate = useNavigate();
  return (
    <main id="contenido" className="page-wrap">
      <Link className="text-indigo-600" to="/instructor/cursos">
        ← Mis cursos
      </Link>
      <PageHeading eyebrow="COMPARTE LO QUE SABES" title="Una idea que puede abrir caminos">
        Tu curso empieza como borrador. Agrega una lección antes de publicarlo.
      </PageHeading>
      <section className="panel max-w-3xl">
        <CourseForm onSaved={(course) => navigate(`/instructor/cursos/${course.id}`)} />
      </section>
    </main>
  );
}
