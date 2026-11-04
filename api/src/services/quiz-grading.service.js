import { ensure } from '../lib/errors.js';

export function gradeAnswers(questions, answers) {
  const byQuestion = new Map(answers.map((answer) => [answer.preguntaId, answer.opcion]));
  const complete =
    questions.length === answers.length &&
    byQuestion.size === answers.length &&
    questions.every(
      (question) =>
        byQuestion.has(question.id) && byQuestion.get(question.id) < question.opciones.length,
    );
  ensure(
    complete,
    422,
    'INVALID_ANSWERS',
    'Responde cada pregunta una sola vez con una opción válida.',
  );
  const correct = questions.filter(
    (question) => byQuestion.get(question.id) === question.indiceCorrecto,
  ).length;
  return Math.round((correct / questions.length) * 10000) / 100;
}
