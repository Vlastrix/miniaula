import { Pregunta } from '../db/models.js';
import { ensure } from '../lib/errors.js';
import { withLearningLock } from './learning.service.js';
import { gradeAnswers } from './quiz-grading.service.js';

export const attemptQuiz = (userId, id, answers) =>
  withLearningLock(userId, id, async (lesson, state, transaction) => {
    ensure(
      lesson.tipo === 'cuestionario',
      422,
      'NOT_A_QUIZ',
      'Esta lección no es un cuestionario.',
    );
    ensure(state.intentos < 3, 409, 'ATTEMPTS_EXHAUSTED', 'Ya utilizaste tus tres intentos.');
    const questions = await Pregunta.findAll({
      where: { leccionId: id },
      order: [['id', 'ASC']],
      transaction,
    });
    ensure(questions.length, 422, 'EMPTY_QUIZ', 'El cuestionario todavía no tiene preguntas.');
    const nota = gradeAnswers(questions, answers);
    const aprobada = nota >= lesson.notaMinima;
    await state.update(
      {
        intentos: state.intentos + 1,
        mejorNota: Math.max(state.mejorNota ?? 0, nota),
        completada: state.completada || aprobada,
      },
      { transaction },
    );
    return {
      nota,
      aprobada,
      mejorNota: state.mejorNota,
      intentos: state.intentos,
      intentosRestantes: 3 - state.intentos,
    };
  });
