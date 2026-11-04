export default function SummaryCards({ summary }) {
  const metrics = [
    ['Estudiantes inscritos', summary.inscritos],
    ['Progreso promedio', `${summary.progresoPromedio}%`],
    ['Nota promedio', summary.notaPromedio === null ? 'Sin notas' : `${summary.notaPromedio}%`],
  ];
  return (
    <dl className="summary-cards" aria-label="Indicadores del curso">
      {metrics.map(([label, value]) => (
        <div className="panel" key={label}>
          <dt className="muted text-sm">{label}</dt>
          <dd className="summary-value">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
