export default function Bottleneck({ summary }) {
  const lesson = summary.leccionMayorDetencion;
  const empty = !summary.inscritos
    ? 'Cuando se inscriban estudiantes, verás dónde necesitan continuar.'
    : !summary.lecciones.length
      ? 'Agrega lecciones para empezar a medir el avance.'
      : 'Todos los estudiantes completaron el temario actual.';
  return (
    <section className="panel" aria-labelledby="bottleneck-heading">
      <h2 id="bottleneck-heading">Dónde se detienen más estudiantes</h2>
      {lesson ? (
        <p className="mt-3">
          <strong>{lesson.titulo}</strong> · {lesson.estudiantes} estudiantes pendientes
        </p>
      ) : (
        <p className="muted mt-3">{empty}</p>
      )}
      <p className="muted mt-3 text-sm">
        Se cuenta la primera lección pendiente de cada estudiante. Si hay empate, se muestra la
        primera del temario.
      </p>
    </section>
  );
}
