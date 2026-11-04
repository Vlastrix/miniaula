import { Link, useParams } from 'react-router';
import { Button, PageHeading } from '../components/UI';
import RemoteState from '../components/ui/RemoteState';
import SummaryCards from '../components/dashboard/SummaryCards';
import Bottleneck from '../components/dashboard/Bottleneck';
import LessonCompletion from '../components/dashboard/LessonCompletion';
import StudentProgress from '../components/dashboard/StudentProgress';
import { useInstructorSummary } from '../hooks/useInstructorSummary';

export default function InstructorPanel() {
  const { id } = useParams();
  const { resource, changePage } = useInstructorSummary(id);
  return (
    <main id="contenido" className="page-wrap">
      <Link className="text-indigo-600" to={`/instructor/cursos/${id}`}>
        ← Editar curso
      </Link>
      <RemoteState resource={resource}>
        {(summary) => (
          <>
            <div className="mb-6 flex flex-wrap items-start justify-between gap-5">
              <PageHeading eyebrow="PANEL DEL INSTRUCTOR" title={summary.curso.titulo}>
                Mira cómo avanza tu comunidad.
              </PageHeading>
              <Button type="button" className="btn-secondary" onClick={resource.reload}>
                Actualizar panel
              </Button>
            </div>
            <div className="summary-sections">
              <SummaryCards summary={summary} />
              <Bottleneck summary={summary} />
              <LessonCompletion lessons={summary.lecciones} enrolled={summary.inscritos} />
              <StudentProgress students={summary.estudiantes} onPageChange={changePage} />
            </div>
          </>
        )}
      </RemoteState>
    </main>
  );
}
