import Pagination from '../ui/Pagination';
import EmptyState from '../ui/EmptyState';

export default function StudentProgress({ students, onPageChange }) {
  return (
    <section className="panel" aria-labelledby="students-heading">
      <h2 id="students-heading">Estudiantes y progreso</h2>
      <p className="muted mt-2 text-sm">
        La nota usa la mejor calificación de cada cuestionario rendido. Sin intentos, no hay nota.
      </p>
      {students.data.length ? (
        <ul className="summary-students" aria-label="Progreso de estudiantes">
          {students.data.map((student) => (
            <li key={student.id}>
              <h3 className="font-semibold">{student.nombre}</h3>
              <dl className="summary-student-values">
                <div>
                  <dt>Avance</dt>
                  <dd>{student.porcentaje}%</dd>
                </div>
                <div>
                  <dt>Nota promedio</dt>
                  <dd>
                    {student.notaPromedio === null ? 'Sin notas' : `${student.notaPromedio}%`}
                  </dd>
                </div>
                <div>
                  <dt>Estado</dt>
                  <dd>{student.completado ? 'Completado' : 'En curso'}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={
            students.meta.total ? 'Esta página no tiene estudiantes' : 'Todavía no hay inscritos'
          }
        >
          {students.meta.total
            ? 'Vuelve a una página anterior para ver los resultados.'
            : 'Publica y comparte tu curso para recibir estudiantes.'}
        </EmptyState>
      )}
      <Pagination meta={students.meta} onChange={onPageChange} />
    </section>
  );
}
