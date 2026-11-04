export default function QuestionCard({ question, index, disabled, onEdit, onDelete }) {
  return (
    <article className="question-editor-card">
      <p className="eyebrow">PREGUNTA {index + 1}</p>
      <h3 className="my-3 font-semibold break-words">{question.enunciado}</h3>
      <ol className="space-y-2 text-sm">
        {question.opciones.map((option, position) => (
          <li className="break-words" key={position}>
            {String.fromCharCode(65 + position)}. {option}
            {position === question.indiceCorrecto && (
              <span className="ml-2 font-semibold text-emerald-700">✓ Correcta</span>
            )}
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold text-indigo-600">
        <button
          type="button"
          disabled={disabled}
          aria-label={`Editar pregunta ${index + 1}`}
          onClick={() => onEdit(question)}
        >
          Editar
        </button>
        <button
          type="button"
          disabled={disabled}
          className="text-rose-700"
          aria-label={`Eliminar pregunta ${index + 1}`}
          onClick={() => onDelete(question)}
        >
          Eliminar
        </button>
      </div>
    </article>
  );
}
