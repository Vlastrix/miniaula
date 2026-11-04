import { test, expect, createStudent, learningPassword } from './helpers/learning-fixtures';

async function enroll(page, student, course) {
  const response = await page.request.post(`/api/cursos/${course.id}/inscripcion`, {
    headers: student.headers,
  });
  expect(response.status()).toBe(201);
}

test('inscribe desde el detalle y muestra el curso sin permitir duplicados', async ({
  page,
  student,
  course,
}) => {
  await page.goto('/mis-cursos');
  await expect(page.getByRole('heading', { name: 'Tu primer paso empieza aquí' })).toBeVisible();
  await page.goto(`/cursos/${course.id}`);
  await page.getByRole('button', { name: 'Inscribirme en este curso', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/aprender/${course.id}/${course.lecciones[0].id}$`));
  await expect(page.getByRole('heading', { level: 1, name: 'Paso 1' })).toBeVisible();
  const duplicate = await page.request.post(`/api/cursos/${course.id}/inscripcion`, {
    headers: student.headers,
  });
  expect(duplicate.status()).toBe(409);
  await page.goto(`/cursos/${course.id}`);
  await expect(page.getByRole('link', { name: 'Continuar curso', exact: true })).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('link', { name: 'Mis cursos', exact: true })
    .click();
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
});

test('completa contenido en orden, conserva avance al recargar y llega al 100%', async ({
  page,
  student,
  course,
}) => {
  await enroll(page, student, course);
  await page.goto(`/aprender/${course.id}`);
  for (let index = 0; index < course.lecciones.length; index += 1) {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Paso ${index + 1}`);
    await page.getByRole('button', { name: 'Marcar como completada', exact: true }).click();
    await expect(page.getByText('Lección completada.', { exact: true })).toBeVisible();
    await expect(page.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      String([33, 66, 100][index]),
    );
    if (index === 0) {
      await page.reload();
      await expect(page.getByText('Lección completada.', { exact: true })).toBeVisible();
    }
    if (index < 2)
      await page.getByRole('link', { name: 'Siguiente lección', exact: false }).click();
  }
  await page.getByRole('link', { name: 'Volver a Mis cursos', exact: true }).click();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  await page.getByRole('link', { name: 'Repasar curso', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paso 1');
});

test('oculta pasos bloqueados incluso con una URL directa y la API devuelve 403 sin contenido', async ({
  page,
  student,
  course,
}) => {
  await enroll(page, student, course);
  const blocked = course.lecciones[1];
  const contentRequests = [];
  page.on('request', (request) => {
    if (request.url().endsWith(`/api/lecciones/${blocked.id}`)) contentRequests.push(request.url());
  });
  await page.goto(`/aprender/${course.id}/${blocked.id}`);
  await expect(page.getByRole('region', { name: 'Lección bloqueada' })).toBeVisible();
  await expect(page.getByText(blocked.contenido, { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Marcar como completada' })).toHaveCount(0);
  expect(contentRequests).toHaveLength(0);
  const direct = await page.request.get(`/api/lecciones/${blocked.id}`, {
    headers: student.headers,
  });
  expect(direct.status()).toBe(403);
  expect(JSON.stringify(await direct.json())).not.toMatch(
    /contenido":|videoUrl|preguntas|indiceCorrecto/,
  );
  await page
    .getByRole('navigation', { name: 'Lecciones del curso' })
    .getByRole('link', { name: /Paso 1/ })
    .click();
  await page.getByRole('button', { name: 'Marcar como completada' }).click();
  await page.getByRole('link', { name: 'Siguiente lección', exact: false }).click();
  await expect(page.getByText(blocked.contenido, { exact: true })).toBeVisible();
});

test('rechaza acceso sin inscripción y mantiene aislado el progreso del otro estudiante', async ({
  page,
  student,
  course,
}) => {
  await enroll(page, student, course);
  expect(
    (
      await page.request.post(`/api/lecciones/${course.lecciones[0].id}/completar`, {
        headers: student.headers,
      })
    ).ok(),
  ).toBe(true);
  const other = await createStudent(page.request);
  await page.evaluate(
    (session) => localStorage.setItem('miniaula.session', JSON.stringify(session)),
    other.session,
  );
  await page.goto(`/aprender/${course.id}`);
  await expect(page.getByRole('alert')).toContainText('Debes estar inscrito');
  await expect(page.getByText(course.lecciones[0].contenido, { exact: true })).toHaveCount(0);
  await enroll(page, other, course);
  await page.reload();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  await expect(page.getByRole('button', { name: 'Marcar como completada' })).toBeVisible();
});

test('un cuestionario pendiente no se puede completar como contenido ni desbloquea el siguiente paso', async ({
  page,
  student,
}) => {
  const catalog = (await (await page.request.get('/api/cursos')).json()).data;
  const seed = catalog.find((item) => item.titulo === 'Desarrollo web desde cero');
  expect(seed).toBeTruthy();
  await enroll(page, student, seed);
  const detail = (await (await page.request.get(`/api/cursos/${seed.id}`)).json()).data;
  for (const lesson of detail.lecciones.slice(0, 2)) {
    expect(
      (
        await page.request.post(`/api/lecciones/${lesson.id}/completar`, {
          headers: student.headers,
        })
      ).ok(),
    ).toBe(true);
  }
  const quiz = detail.lecciones[2];
  await page.goto(`/aprender/${seed.id}/${quiz.id}`);
  await expect(page.getByRole('region', { name: 'Estado del cuestionario' })).toContainText(
    'Pendiente de aprobación.',
  );
  await expect(page.getByRole('button', { name: 'Marcar como completada' })).toHaveCount(0);
  expect(
    (
      await page.request.post(`/api/lecciones/${quiz.id}/completar`, { headers: student.headers })
    ).status(),
  ).toBe(422);
  await page.goto(`/aprender/${seed.id}/${detail.lecciones[3].id}`);
  await expect(page.getByRole('region', { name: 'Lección bloqueada' })).toBeVisible();
});

test('Mis cursos maneja carga, error con reintento y lista vacía', async ({ page, student }) => {
  let complete;
  const pending = new Promise((resolve) => {
    complete = resolve;
  });
  let calls = 0;
  await page.route('**/api/inscripciones/mias?**', async (route) => {
    calls += 1;
    if (calls === 1) {
      await pending;
      return route.fulfill({
        status: 503,
        json: {
          error: {
            code: 'UNAVAILABLE',
            message: 'No pudimos consultar tus cursos.',
            details: null,
          },
        },
      });
    }
    return route.continue();
  });
  await page.goto('/mis-cursos');
  await expect(page.getByRole('status').filter({ hasText: 'Cargando datos…' })).toBeVisible();
  complete();
  await expect(page.getByRole('alert')).toContainText('No pudimos consultar tus cursos.');
  await page.getByRole('button', { name: 'Reintentar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tu primer paso empieza aquí' })).toBeVisible();
});

test('muestra errores al inscribirse y permite corregirlos sin abandonar el detalle', async ({
  page,
  student,
  course,
}) => {
  await page.route(`**/api/cursos/${course.id}/inscripcion`, (route) =>
    route.fulfill({
      status: 409,
      json: {
        error: {
          code: 'COURSE_NOT_PUBLISHED',
          message: 'El curso dejó de aceptar inscripciones.',
          details: null,
        },
      },
    }),
  );
  await page.goto(`/cursos/${course.id}`);
  await page.getByRole('button', { name: 'Inscribirme en este curso' }).click();
  await expect(page.getByRole('alert')).toContainText('El curso dejó de aceptar inscripciones.');
  await page.unroute(`**/api/cursos/${course.id}/inscripcion`);
  await page.getByRole('button', { name: 'Inscribirme en este curso' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Paso 1' })).toBeVisible();
});

test('conserva acceso a un curso archivado y lo muestra en Mis cursos', async ({
  page,
  student,
  course,
  teacher,
}) => {
  await enroll(page, student, course);
  await page.request.post(`/api/lecciones/${course.lecciones[0].id}/completar`, {
    headers: student.headers,
  });
  expect(
    (
      await teacher.api.patch(`/api/cursos/${course.id}/estado`, {
        headers: teacher.headers,
        data: { estado: 'archivado' },
      })
    ).ok(),
  ).toBe(true);
  await page.goto('/mis-cursos');
  await expect(page.getByText('Archivado', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Continuar aprendiendo', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paso 2');
  await expect(page.getByText('Tu acceso y avance se conservan.', { exact: false })).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '33');
});

test('el aula y Mis cursos funcionan a 375 px y muestran texto sin ejecutar HTML', async ({
  page,
  student,
  course,
  teacher,
}) => {
  const lesson = course.lecciones[0];
  const text = '<img src=x onerror="window.pruebaInsegura=true"> Texto de aprendizaje.';
  await teacher.api.put(`/api/lecciones/${lesson.id}`, {
    headers: teacher.headers,
    data: { titulo: lesson.titulo, contenido: text, videoUrl: lesson.videoUrl },
  });
  await enroll(page, student, course);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/mis-cursos');
  await expect(page.getByRole('article')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'Continuar aprendiendo' }).click();
  await expect(page.getByText(text, { exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.pruebaInsegura)).toBeUndefined();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const video = page.getByRole('link', { name: 'Ver video de la lección', exact: false });
  await expect(video).toHaveAttribute('href', 'https://example.com/video');
  await expect(video).toHaveAttribute('rel', 'noopener noreferrer');
});

test('redirige desde el detalle al login y vuelve al mismo curso para inscribirse', async ({
  page,
  student,
  course,
}) => {
  await page.evaluate(() => localStorage.removeItem('miniaula.session'));
  await page.goto(`/cursos/${course.id}`);
  await page.getByRole('link', { name: 'Iniciar sesión para inscribirme', exact: true }).click();
  await page.getByLabel('Correo electrónico').fill(student.email);
  await page.getByLabel('Contraseña', { exact: true }).fill(learningPassword);
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/cursos/${course.id}$`));
  await page.getByRole('button', { name: 'Inscribirme en este curso' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Paso 1' })).toBeVisible();
});

test('pagina inscripciones reales sin mezclar cursos del compañero', async ({
  page,
  student,
  teacher,
}) => {
  for (let index = 0; index < 10; index += 1) {
    const course = await teacher.createCourse(1);
    await enroll(page, student, course);
  }
  await page.goto('/mis-cursos');
  await expect(page.getByRole('article')).toHaveCount(9);
  await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByRole('article')).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole('article')).toHaveCount(1);
  await page.getByRole('button', { name: 'Anterior', exact: true }).click();
  await expect(page.getByRole('article')).toHaveCount(9);
});

test('el aula admite reintentar errores y rechaza una lección que no pertenece al curso', async ({
  page,
  student,
  course,
}) => {
  await enroll(page, student, course);
  let calls = 0;
  await page.route(`**/api/cursos/${course.id}/progreso`, (route) => {
    calls += 1;
    return calls === 1
      ? route.fulfill({
          status: 503,
          json: {
            error: {
              code: 'UNAVAILABLE',
              message: 'No pudimos consultar el avance.',
              details: null,
            },
          },
        })
      : route.continue();
  });
  await page.goto(`/aprender/${course.id}`);
  await expect(page.getByRole('alert')).toContainText('No pudimos consultar el avance.');
  await page.getByRole('button', { name: 'Reintentar', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paso 1');
  await page.goto(`/aprender/${course.id}/2147483647`);
  await expect(page.getByRole('alert')).toContainText('Esta lección no pertenece al curso.');
  await expect(page.getByText(course.lecciones[0].contenido, { exact: true })).toHaveCount(0);
});
