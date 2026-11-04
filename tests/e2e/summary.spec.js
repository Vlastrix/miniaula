import { test, expect, openAs, enterQuiz, chooseAnswers } from './helpers/quiz-fixtures';

const panelPath = (id) => `/instructor/cursos/${id}/panel`;
const endpoint = (id) => `**/api/instructor/cursos/${id}/resumen*`;

async function expectMetric(page, label, value) {
  const card = page
    .locator('dl[aria-label="Indicadores del curso"]')
    .getByRole('term')
    .filter({ hasText: label })
    .locator('..');
  await expect(card.getByRole('definition')).toHaveText(value);
}

test('muestra el panel vacío y permite volver al editor desde un curso en borrador', async ({
  page,
  teacher,
  draft,
}) => {
  await openAs(page, teacher.session, `/instructor/cursos/${draft.id}`);
  await page.getByRole('link', { name: 'Ver panel del curso', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(draft.titulo);
  await expectMetric(page, 'Estudiantes inscritos', '0');
  await expectMetric(page, 'Progreso promedio', '0%');
  await expectMetric(page, 'Nota promedio', 'Sin notas');
  await expect(page.getByRole('heading', { name: 'Todavía no hay inscritos' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Todavía no hay lecciones' })).toBeVisible();
  await page.getByRole('link', { name: 'Editar curso', exact: false }).click();
  await expect(page.getByRole('link', { name: 'Ver panel del curso' })).toBeVisible();
});

test('refleja una evaluación reprobada, luego aprobada, y el curso completado', async ({
  page,
  teacher,
  learner,
  quizCourse,
}) => {
  await enterQuiz(page, learner, quizCourse);
  await chooseAnswers(page, quizCourse, false);
  await page.getByRole('button', { name: 'Enviar respuestas', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Este intento no alcanzó' }),
  ).toBeVisible();
  await openAs(page, teacher.session, panelPath(quizCourse.course.id));
  await expectMetric(page, 'Estudiantes inscritos', '1');
  await expectMetric(page, 'Progreso promedio', '33.33%');
  await expectMetric(page, 'Nota promedio', '0%');
  await expect(
    page.getByRole('region', { name: 'Dónde se detienen más estudiantes' }),
  ).toContainText(quizCourse.quiz.titulo);
  await openAs(page, learner.session, `/aprender/${quizCourse.course.id}/${quizCourse.quiz.id}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(quizCourse.quiz.titulo);
  await chooseAnswers(page, quizCourse);
  await page.getByRole('button', { name: 'Enviar respuestas', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: '¡Cuestionario aprobado!' }),
  ).toBeVisible();
  await openAs(page, teacher.session, panelPath(quizCourse.course.id));
  await expectMetric(page, 'Progreso promedio', '66.67%');
  await expectMetric(page, 'Nota promedio', '100%');
  await expect(page.getByRole('list', { name: 'Progreso de estudiantes' })).toContainText('66%');
  await expect(
    page.getByRole('region', { name: 'Dónde se detienen más estudiantes' }),
  ).toContainText(quizCourse.next.titulo);
  expect(
    (
      await page.request.post(`/api/lecciones/${quizCourse.next.id}/completar`, {
        headers: learner.headers,
      })
    ).ok(),
  ).toBe(true);
  await page.getByRole('button', { name: 'Actualizar panel' }).click();
  await expectMetric(page, 'Progreso promedio', '100%');
  await expect(
    page.getByText('Todos los estudiantes completaron el temario actual.'),
  ).toBeVisible();
  await expect(page.getByRole('list', { name: 'Progreso de estudiantes' })).toContainText(
    'Completado',
  );
});

test('contempla carga, error de red y reintento del panel', async ({ page, teacher, draft }) => {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await page.route(endpoint(draft.id), async (route) => {
    await gate;
    await route.fulfill({
      status: 500,
      json: {
        error: { code: 'INTERNAL_ERROR', message: 'No pudimos cargar el panel.', details: null },
      },
    });
  });
  await openAs(page, teacher.session, panelPath(draft.id));
  await expect(page.getByRole('status').filter({ hasText: 'Cargando datos' })).toBeVisible();
  release();
  await expect(page.getByRole('alert')).toContainText('No pudimos cargar el panel.');
  await page.unroute(endpoint(draft.id));
  await page.getByRole('button', { name: 'Reintentar', exact: true }).click();
  await expectMetric(page, 'Estudiantes inscritos', '0');
});

test('protege la ruta por sesión y rol y presenta un rechazo de propiedad de la API', async ({
  page,
  teacher,
  quizStudent,
  draft,
}) => {
  await page.goto(panelPath(draft.id));
  await expect(page).toHaveURL(/\/login$/);
  await openAs(page, quizStudent.session, panelPath(draft.id));
  await expect(
    page.getByRole('heading', { name: 'No tienes acceso a este espacio.' }),
  ).toBeVisible();
  // El instructor dueño recibe un 403 simulado para comprobar cómo se presenta el rechazo real del servidor.
  await page.route(endpoint(draft.id), (route) =>
    route.fulfill({
      status: 403,
      json: {
        error: {
          code: 'FORBIDDEN',
          message: 'Este curso pertenece a otro instructor.',
          details: null,
        },
      },
    }),
  );
  await openAs(page, teacher.session, panelPath(draft.id));
  await expect(page.getByRole('alert')).toContainText('Este curso pertenece a otro instructor.');
  await expect(page.getByRole('term', { name: 'Estudiantes inscritos' })).toHaveCount(0);
});

test('pagina estudiantes manteniendo los indicadores y muestra una página vacía', async ({
  page,
  teacher,
  draft,
}) => {
  const actual = await teacher.api.get(`/api/instructor/cursos/${draft.id}/resumen`, {
    headers: teacher.headers,
  });
  const baseline = (await actual.json()).data;
  await page.route(endpoint(draft.id), (route) => {
    const current = Number(new URL(route.request().url()).searchParams.get('page') || 1);
    return route.fulfill({
      json: {
        data: {
          ...baseline,
          inscritos: 10,
          estudiantes: {
            data:
              current === 1
                ? [
                    {
                      id: 1,
                      nombre: 'Primera página',
                      porcentaje: 0,
                      notaPromedio: null,
                      completado: false,
                    },
                  ]
                : [],
            meta: { total: 10, page: current, limit: 9, pages: 2 },
          },
        },
      },
    });
  });
  await openAs(page, teacher.session, panelPath(draft.id));
  await expect(page.getByRole('list', { name: 'Progreso de estudiantes' })).toContainText(
    'Primera página',
  );
  await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
  await expect(page).toHaveURL(/panel\?page=2$/);
  await expect(
    page.getByRole('heading', { name: 'Esta página no tiene estudiantes' }),
  ).toBeVisible();
  await expectMetric(page, 'Estudiantes inscritos', '10');
  await page.getByRole('button', { name: 'Anterior', exact: true }).click();
  await expect(page.getByText('Primera página', { exact: true })).toBeVisible();
});

test('el panel del instructor funciona a 375 px sin desbordar horizontalmente', async ({
  page,
  teacher,
  quizStudent,
  quizCourse,
}) => {
  expect(
    (
      await page.request.post(`/api/cursos/${quizCourse.course.id}/inscripcion`, {
        headers: quizStudent.headers,
      })
    ).status(),
  ).toBe(201);
  await page.setViewportSize({ width: 375, height: 812 });
  await openAs(page, teacher.session, panelPath(quizCourse.course.id));
  await expect(page.getByRole('list', { name: 'Progreso de estudiantes' })).toBeVisible();
  await expectMetric(page, 'Estudiantes inscritos', '1');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await expect(page.getByRole('button', { name: 'Actualizar panel' })).toBeVisible();
});
