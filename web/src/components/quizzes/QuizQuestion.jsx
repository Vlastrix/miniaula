export default function QuizQuestion({ question, index, value, onChange }) {
  return (
    <fieldset className="quiz-question">
      <legend>
        <span className="eyebrow">PREGUNTA {index + 1}</span>
        <span className="mt-2 block font-semibold break-words">{question.enunciado}</span>
      </legend>
      <div className="mt-4 space-y-3">
        {question.opciones.map((option, position) => (
          <label
            key={position}
            className={`quiz-answer ${value === String(position) ? 'quiz-answer-selected' : ''}`}
          >
            <input
              type="radio"
              required
              name={`pregunta-${question.id}`}
              checked={value === String(position)}
              value={position}
              onChange={() => onChange(String(position))}
            />
            <span className="font-semibold text-indigo-600">
              {String.fromCharCode(65 + position)}.
            </span>
            <span className="min-w-0 break-words">{option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
