import { Link } from 'react-router';
import { Button, ErrorBox, LoadingState } from '../UI';
import RemoteState from '../ui/RemoteState';
import { useCourseEnrollment } from '../../hooks/useCourseEnrollment';

export default function EnrollmentAction({ courseId }) {
  const { auth, action, resource, enroll } = useCourseEnrollment(courseId);
  if (auth.loading) return <LoadingState />;
  if (auth.error)
    return (
      <div className="space-y-3">
        <ErrorBox error={auth.error} />
        <Button type="button" onClick={auth.retry}>
          Comprobar mi sesión
        </Button>
      </div>
    );
  if (!auth.user)
    return (
      <div className="flex flex-wrap items-center gap-4">
        <Link className="btn" to="/login" state={{ from: `/cursos/${courseId}` }}>
          Iniciar sesión para inscribirme
        </Link>
        <Link
          className="text-indigo-600 font-semibold"
          to="/registro"
          state={{ from: `/cursos/${courseId}` }}
        >
          Crear una cuenta
        </Link>
      </div>
    );
  if (auth.user.rol !== 'estudiante')
    return <p className="muted">Las inscripciones se realizan con una cuenta de estudiante.</p>;
  return (
    <RemoteState resource={resource}>
      {({ enrolled, snapshot }) => (
        <div className="space-y-3">
          {enrolled ? (
            <div className="flex flex-wrap items-center gap-4">
              <Link className="btn" to={`/aprender/${courseId}`}>
                {snapshot.completado ? 'Repasar curso' : 'Continuar curso'}
              </Link>
              <span className="muted">{snapshot.porcentaje}% completado</span>
            </div>
          ) : (
            <Button type="button" busy={action.busy} onClick={enroll}>
              Inscribirme en este curso
            </Button>
          )}
          <ErrorBox error={action.error} />
        </div>
      )}
    </RemoteState>
  );
}
