import { FileQuestion } from 'lucide-react';

export default function QuizSummary({ lesson }) {
  return (
    <section className="mt-7 rounded-xl bg-indigo-50 p-5" aria-label="Estado del cuestionario">
      <FileQuestion size={25} className="mb-3 text-indigo-600" />
      <h2>Una pausa para ponerlo en práctica</h2>
      <p className="muted mt-3">Necesitas {lesson.notaMinima}% para aprobar este cuestionario.</p>
      {lesson.mejorNota !== null && (
        <p className="mt-3 text-sm">
          Mejor nota: {lesson.mejorNota}% · {lesson.intentos} intentos usados
        </p>
      )}
      <p className="mt-3 font-semibold">
        {lesson.completada ? 'Cuestionario aprobado.' : 'Pendiente de aprobación.'}
      </p>
      {!lesson.completada && (
        <p className="muted mt-3 text-sm">
          La actividad para enviar respuestas estará disponible próximamente.
        </p>
      )}
    </section>
  );
}
