import { randomUUID } from 'node:crypto';
import { test as learningTest, expect, createStudent } from './learning-fixtures';

export async function openAs(page, session, path) {
  await page.goto('/');
  await page.evaluate(
    (value) => localStorage.setItem('miniaula.session', JSON.stringify(value)),
    session,
  );
  await page.goto(path);
}

export const test = learningTest.extend({
  quizStudent: [
    async ({ playwright }, use) => {
      const api = await playwright.request.newContext({
        baseURL: process.env.E2E_BASE_URL || 'http://localhost:8080',
      });
      await use(await createStudent(api));
      await api.dispose();
    },
    { scope: 'worker' },
  ],
  draft: async ({ teacher }, use) => {
    const response = await teacher.api.post('/api/cursos', {
      headers: teacher.headers,
      data: {
        titulo: `Evaluaciones ${randomUUID()}`,
        descripcion: 'Un curso para practicar.',
        categoria: 'Cuestionarios de prueba',
        nivel: 'Inicial',
      },
    });
    expect(response.status()).toBe(201);
    const course = (await response.json()).data;
    await use(course);
    const removed = await teacher.api.delete(`/api/cursos/${course.id}`, {
      headers: teacher.headers,
    });
    if (removed.status() === 409)
      await teacher.api.patch(`/api/cursos/${course.id}/estado`, {
        headers: teacher.headers,
        data: { estado: 'archivado' },
      });
  },
  quizCourse: async ({ teacher, draft }, use) => {
    const lessons = [];
    for (const input of [
      { titulo: 'Antes de evaluar', contenido: 'Lee y practica.' },
      {
        titulo: 'Comprueba lo aprendido',
        tipo: 'cuestionario',
        notaMinima: 70,
        contenido: 'Elige una respuesta por pregunta.',
      },
      { titulo: 'El siguiente paso', contenido: 'Contenido final reservado.' },
    ]) {
      const response = await teacher.api.post(`/api/cursos/${draft.id}/lecciones`, {
        headers: teacher.headers,
        data: input,
      });
      expect(response.status()).toBe(201);
      lessons.push((await response.json()).data);
    }
    const questions = [];
    for (const [index, correct] of [1, 0].entries()) {
      const response = await teacher.api.post(`/api/lecciones/${lessons[1].id}/preguntas`, {
        headers: teacher.headers,
        data: {
          enunciado: `Pregunta de práctica ${index + 1}`,
          opciones: ['Primera opción', 'Segunda opción'],
          indiceCorrecto: correct,
        },
      });
      expect(response.status()).toBe(201);
      questions.push((await response.json()).data);
    }
    expect(
      (
        await teacher.api.patch(`/api/cursos/${draft.id}/estado`, {
          headers: teacher.headers,
          data: { estado: 'publicado' },
        })
      ).ok(),
    ).toBe(true);
    await use({ course: draft, intro: lessons[0], quiz: lessons[1], next: lessons[2], questions });
  },
  learner: async ({ page, quizStudent }, use) => {
    await openAs(page, quizStudent.session, '/mis-cursos');
    await use(quizStudent);
  },
});

export async function enterQuiz(page, learner, fixture) {
  expect(
    (
      await page.request.post(`/api/cursos/${fixture.course.id}/inscripcion`, {
        headers: learner.headers,
      })
    ).status(),
  ).toBe(201);
  expect(
    (
      await page.request.post(`/api/lecciones/${fixture.intro.id}/completar`, {
        headers: learner.headers,
      })
    ).ok(),
  ).toBe(true);
  await page.goto(`/aprender/${fixture.course.id}/${fixture.quiz.id}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(fixture.quiz.titulo);
}

export async function chooseAnswers(page, fixture, correct = true) {
  for (const question of fixture.questions) {
    const option = correct ? question.indiceCorrecto : 1 - question.indiceCorrecto;
    await page
      .getByRole('group')
      .filter({ has: page.getByText(question.enunciado, { exact: true }) })
      .last()
      .getByRole('radio', { name: question.opciones[option], exact: false })
      .check();
  }
}

export { expect };
