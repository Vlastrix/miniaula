import { test, expect, openAs, enterQuiz, chooseAnswers } from './helpers/quiz-fixtures';

async function saveQuestion(page, enunciado) {
  await page.getByLabel('Enunciado de la pregunta').fill(enunciado);
  await page.getByLabel('Opción A', { exact: true }).fill('Respuesta uno');
  await page.getByLabel('Opción B', { exact: true }).fill('Respuesta dos');
  await page.getByRole('radio', { name: 'Opción B correcta', exact: true }).check();
  await page.getByRole('button', { name: 'Guardar pregunta', exact: true }).click();
  await expect(page.getByRole('heading', { name: enunciado, exact: true })).toBeVisible();
}

test('el instructor crea un cuestionario, gestiona preguntas y publica desde React', async ({
  page,
  teacher,
  draft,
}) => {
  await openAs(page, teacher.session, `/instructor/cursos/${draft.id}`);
  await page.getByRole('button', { name: 'Agregar lección', exact: true }).click();
  await page.getByLabel('Tipo de lección', { exact: true }).selectOption('cuestionario');
  await page.getByLabel('Título de la lección').fill('Una evaluación nueva');
  await page.getByLabel('Nota mínima de aprobación').fill('80');
  await page.getByRole('button', { name: 'Guardar lección', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Editor de preguntas' })).toBeVisible();
  await page.getByRole('button', { name: 'Publicar curso', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(
    'Cada cuestionario debe tener al menos una pregunta',
  );
  await page.getByRole('button', { name: 'Agregar pregunta', exact: true }).click();
  await saveQuestion(page, 'Una pregunta para empezar');
  await expect(page.getByLabel('Nota mínima de aprobación')).toHaveValue('80');
  await page.getByRole('button', { name: 'Editar pregunta 1', exact: true }).click();
  await page.getByRole('button', { name: 'Agregar opción', exact: true }).click();
  await page.getByLabel('Opción C', { exact: true }).fill('Respuesta tres');
  await page.getByRole('radio', { name: 'Opción C correcta', exact: true }).check();
  await page.getByRole('button', { name: 'Guardar pregunta', exact: true }).click();
  await expect(page.getByText('C. Respuesta tres', { exact: false })).toContainText('Correcta');
  await page.getByRole('button', { name: 'Publicar curso', exact: true }).click();
  await expect(page.getByText('Publicado', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar pregunta 1', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar eliminación', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('última pregunta');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Pasar a borrador', exact: true }).click();
  await expect(page.getByText('Borrador', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar pregunta 1', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar eliminación', exact: true }).click();
  await expect(
    page.getByText('Agrega al menos una pregunta antes de publicar el curso.', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar lección', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar eliminación', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Empieza con un primer paso' })).toBeVisible();
});

test('reprueba, aprueba y conserva mejor nota y desbloqueo después de un intento peor', async ({
  page,
  learner,
  quizCourse,
}) => {
  await enterQuiz(page, learner, quizCourse);
  const payload = await page.request.get(`/api/lecciones/${quizCourse.quiz.id}`, {
    headers: learner.headers,
  });
  expect(JSON.stringify(await payload.json())).not.toMatch(/indiceCorrecto|passwordHash/);
  await chooseAnswers(page, quizCourse, false);
  await page.getByRole('button', { name: 'Enviar respuestas', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Este intento no alcanzó' }),
  ).toContainText('0%');
  await expect(
    page
      .getByRole('navigation', { name: 'Lecciones del curso' })
      .getByRole('link', { name: /El siguiente paso/ }),
  ).toHaveCount(0);
  await chooseAnswers(page, quizCourse);
  await page.getByRole('button', { name: 'Enviar respuestas', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: '¡Cuestionario aprobado!' }),
  ).toContainText('100%');
  await expect(page.getByRole('link', { name: 'Siguiente lección', exact: false })).toBeVisible();
  await chooseAnswers(page, quizCourse, false);
  await page.getByRole('button', { name: 'Enviar respuestas', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Este intento no alcanzó' }),
  ).toContainText('Conservas la aprobación');
  await expect(page.getByRole('button', { name: 'Enviar respuestas', exact: true })).toBeDisabled();
  await page.reload();
  await expect(page.getByRole('region', { name: 'Estado del cuestionario' })).toContainText(
    'Mejor nota: 100%',
  );
  await page.getByRole('link', { name: 'Siguiente lección', exact: false }).click();
  await page.getByRole('button', { name: 'Marcar como completada' }).click();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
});

test('agota tres intentos reprobados y mantiene bloqueado el siguiente paso al recargar', async ({
  page,
  learner,
  quizCourse,
}) => {
  await enterQuiz(page, learner, quizCourse);
  await chooseAnswers(page, quizCourse, false);
  for (let index = 1; index <= 3; index += 1) {
    await page.getByRole('button', { name: 'Enviar respuestas', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Estado del cuestionario' })).toContainText(
      `${index} intentos usados`,
    );
  }
  await expect(page.getByText('Has utilizado tus tres intentos.', { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Enviar respuestas' })).toBeDisabled();
  await expect(page.getByRole('radio').first()).toBeDisabled();
  await page.goto(`/aprender/${quizCourse.course.id}/${quizCourse.next.id}`);
  await expect(page.getByRole('region', { name: 'Lección bloqueada' })).toBeVisible();
  const fourth = await page.request.post(`/api/lecciones/${quizCourse.quiz.id}/intentos`, {
    headers: learner.headers,
    data: {
      respuestas: quizCourse.questions.map((question) => ({ preguntaId: question.id, opcion: 0 })),
    },
  });
  expect(fourth.status()).toBe(409);
});

test('valida preguntas duplicadas y permite quitar opciones sin perder la selección correcta', async ({
  page,
  teacher,
  draft,
}) => {
  const created = await teacher.api.post(`/api/cursos/${draft.id}/lecciones`, {
    headers: teacher.headers,
    data: { titulo: 'Cuestionario', tipo: 'cuestionario' },
  });
  const quiz = (await created.json()).data;
  await openAs(page, teacher.session, `/instructor/cursos/${draft.id}`);
  await page.getByRole('button', { name: 'Agregar pregunta', exact: true }).click();
  await page.getByLabel('Enunciado de la pregunta').fill('Elige una opción');
  await page.getByLabel('Opción A', { exact: true }).fill('Repetida');
  await page.getByLabel('Opción B', { exact: true }).fill('Repetida');
  await page.getByRole('radio', { name: 'Opción A correcta', exact: true }).check();
  await page.getByRole('button', { name: 'Guardar pregunta', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Las opciones no pueden repetirse.');
  await page.getByLabel('Opción B', { exact: true }).fill('Otra');
  await page.getByRole('button', { name: 'Agregar opción', exact: true }).click();
  await page.getByLabel('Opción C', { exact: true }).fill('Tercera');
  await page.getByRole('radio', { name: 'Opción C correcta', exact: true }).check();
  await page.getByRole('button', { name: 'Quitar opción B', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Opción B correcta', exact: true })).toBeChecked();
  await page.getByRole('button', { name: 'Guardar pregunta', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Elige una opción', exact: true })).toBeVisible();
  const editor = (
    await (
      await teacher.api.get(`/api/instructor/cursos/${draft.id}`, { headers: teacher.headers })
    ).json()
  ).data;
  expect(editor.lecciones.find((lesson) => lesson.id === quiz.id).preguntas[0].indiceCorrecto).toBe(
    1,
  );
});

test('exige contestar todo y muestra errores de la API sin consumir intentos', async ({
  page,
  learner,
  quizCourse,
}) => {
  await enterQuiz(page, learner, quizCourse);
  let submissions = 0;
  page.on('request', (request) => {
    if (request.url().endsWith('/intentos')) submissions += 1;
  });
  await page.getByRole('button', { name: 'Enviar respuestas' }).click();
  expect(submissions).toBe(0);
  await chooseAnswers(page, quizCourse);
  await page.route(`**/api/lecciones/${quizCourse.quiz.id}/intentos`, (route) =>
    route.fulfill({
      status: 422,
      json: {
        error: {
          code: 'INVALID_ANSWERS',
          message: 'Actualiza el cuestionario y revisa tus respuestas.',
          details: null,
        },
      },
    }),
  );
  await page.getByRole('button', { name: 'Enviar respuestas' }).click();
  await expect(page.getByRole('alert')).toContainText('Actualiza el cuestionario');
  await expect(page.getByRole('region', { name: 'Estado del cuestionario' })).toContainText(
    'Intentos disponibles: 3 de 3.',
  );
  await page.unroute(`**/api/lecciones/${quizCourse.quiz.id}/intentos`);
  await page.getByRole('button', { name: 'Enviar respuestas' }).click();
  await expect(
    page.getByRole('status').filter({ hasText: '¡Cuestionario aprobado!' }),
  ).toBeVisible();
});

test('deshabilita el envío mientras califica y registra un solo intento', async ({
  page,
  learner,
  quizCourse,
}) => {
  await enterQuiz(page, learner, quizCourse);
  await chooseAnswers(page, quizCourse);
  let release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  let calls = 0;
  await page.route(`**/api/lecciones/${quizCourse.quiz.id}/intentos`, async (route) => {
    calls += 1;
    await pending;
    return route.continue();
  });
  await page.getByRole('button', { name: 'Enviar respuestas' }).click();
  await expect(page.getByRole('button', { name: 'Enviar respuestas' })).toBeDisabled();
  await expect(page.getByRole('radio').first()).toBeDisabled();
  release();
  await expect(
    page.getByRole('status').filter({ hasText: '¡Cuestionario aprobado!' }),
  ).toBeVisible();
  expect(calls).toBe(1);
  await expect(page.getByRole('region', { name: 'Estado del cuestionario' })).toContainText(
    '1 intentos usados',
  );
});

test('el editor conserva preguntas y nota mínima después del primer intento', async ({
  page,
  learner,
  teacher,
  quizCourse,
}) => {
  await enterQuiz(page, learner, quizCourse);
  await chooseAnswers(page, quizCourse, false);
  await page.getByRole('button', { name: 'Enviar respuestas' }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Este intento no alcanzó' }),
  ).toBeVisible();
  await openAs(page, teacher.session, `/instructor/cursos/${quizCourse.course.id}`);
  await page.getByRole('button', { name: `PASO 2 ${quizCourse.quiz.titulo}`, exact: true }).click();
  await expect(page.getByLabel('Nota mínima de aprobación')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Agregar pregunta', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Editar pregunta 1', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Eliminar lección', exact: true })).toBeDisabled();
  await page.getByLabel('Título de la lección').fill('Instrucciones más claras');
  await page.getByRole('button', { name: 'Guardar lección', exact: true }).click();
  await expect(page.getByLabel('Título de la lección')).toHaveValue('Instrucciones más claras');
  await expect(page.getByLabel('Nota mínima de aprobación')).toHaveValue('70');
});

test('cuestionario y editor de preguntas funcionan desde 375 px', async ({
  page,
  learner,
  teacher,
  quizCourse,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await enterQuiz(page, learner, quizCourse);
  await expect(page.getByRole('radio').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await openAs(page, teacher.session, `/instructor/cursos/${quizCourse.course.id}`);
  await page.getByRole('button', { name: `PASO 2 ${quizCourse.quiz.titulo}`, exact: true }).click();
  await page.getByRole('button', { name: 'Editar pregunta 1', exact: true }).click();
  await expect(page.getByLabel('Enunciado de la pregunta')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
