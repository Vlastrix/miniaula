export default function QuizResult({ result, completed }) {
  if (!result) return null;
  return (
    <section
      role="status"
      className={`quiz-result ${result.aprobada ? 'quiz-passed' : 'quiz-failed'}`}
    >
      <h2>
        {result.aprobada ? '¡Cuestionario aprobado!' : 'Este intento no alcanzó la nota mínima.'}
      </h2>
      <p className="mt-3">
        Nota de este intento: <strong>{result.nota}%</strong>
      </p>
      <p className="mt-2 text-sm">
        Mejor nota: {result.mejorNota}% · Intentos restantes: {result.intentosRestantes}
      </p>
      {!result.aprobada && completed && (
        <p className="mt-3 text-sm">Conservas la aprobación y tu mejor nota anterior.</p>
      )}
    </section>
  );
}
