import { test as base, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const test = base.extend({
  courseTeacher: [
    async ({ playwright }, use) => {
      const api = await playwright.request.newContext({
        baseURL: process.env.E2E_BASE_URL || 'http://localhost:8080',
      });
      const response = await api.post('/api/auth/register', {
        data: {
          nombre: 'Instructor de cursos',
          email: `cursos-${randomUUID()}@miniaula.test`,
          password: 'CursosE2E2026!',
          rol: 'instructor',
        },
      });
      expect(response.status()).toBe(201);
      const session = (await response.json()).data;
      const headers = { Authorization: `Bearer ${session.token}` };
      await use({ session, headers });
      await api.dispose();
    },
    { scope: 'worker' },
  ],
  teacher: async ({ page, courseTeacher }, use) => {
    const { session, headers } = courseTeacher;
    await page.goto('/');
    await page.evaluate(
      (value) => localStorage.setItem('miniaula.session', JSON.stringify(value)),
      session,
    );
    await use({ session, headers });
    const courses = await page.request.get('/api/instructor/cursos?limit=50', { headers });
    if (courses.ok())
      for (const course of (await courses.json()).data)
        await page.request.delete(`/api/cursos/${course.id}`, { headers });
  },
});

async function createCourse(page, headers, extra = {}) {
  const response = await page.request.post('/api/cursos', {
    headers,
    data: {
      titulo: `Curso ${randomUUID()}`,
      descripcion: 'Una idea para compartir.',
      categoria: 'Pruebas E2E',
      nivel: 'Inicial',
      ...extra,
    },
  });
  expect(response.status()).toBe(201);
  return (await response.json()).data;
}
async function addLesson(page, headers, id, titulo) {
  const response = await page.request.post(`/api/cursos/${id}/lecciones`, {
    headers,
    data: { titulo, contenido: 'Contenido privado de prueba.' },
  });
  expect(response.status()).toBe(201);
  return (await response.json()).data;
}
async function fillCourse(page, titulo) {
  await page.getByLabel('Título del curso').fill(titulo);
  await page
    .getByLabel('Descripción', { exact: true })
    .fill('Descripción para aprender paso a paso.');
  await page.getByLabel('Categoría', { exact: true }).fill('Diseño');
  await page.getByLabel('Nivel', { exact: true }).selectOption('Intermedio');
}
async function saveLesson(page, titulo, contenido = 'Texto para estudiantes.') {
  await page.getByLabel('Título de la lección').fill(titulo);
  await page.getByLabel('Texto de la lección').fill(contenido);
  await page.getByRole('button', { name: 'Guardar lección', exact: true }).click();
  await expect(
    page
      .getByRole('button', { name: `PASO 1 ${titulo}`, exact: true })
      .or(page.getByRole('button', { name: `PASO 2 ${titulo}`, exact: true })),
  ).toBeVisible();
}

test('catálogo público permite buscar, filtrar y consultar temario sin contenido', async ({
  page,
  teacher,
}) => {
  const title = `Aprender ${randomUUID()}`;
  const course = await createCourse(page, teacher.headers, { titulo: title, categoria: 'Diseño' });
  await addLesson(page, teacher.headers, course.id, 'Un paso reservado');
  await page.request.patch(`/api/cursos/${course.id}/estado`, {
    headers: teacher.headers,
    data: { estado: 'publicado' },
  });
  await page.goto('/catalogo');
  await page.getByLabel('Buscar por título').fill(title);
  await page.getByLabel('Categoría', { exact: true }).selectOption('Diseño');
  await page.getByRole('button', { name: 'Buscar cursos' }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page).toHaveURL(/q=Aprender/);
  await page.reload();
  await expect(page.getByLabel('Buscar por título')).toHaveValue(title);
  const response = page.waitForResponse((result) =>
    result.url().endsWith(`/api/cursos/${course.id}`),
  );
  await page.getByRole('link', { name: 'Ver curso', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  await expect(page.getByRole('heading', { name: 'Un paso reservado' })).toBeVisible();
  const payload = await (await response).json();
  expect(JSON.stringify(payload)).not.toMatch(/videoUrl|contenido":|indiceCorrecto|passwordHash/);
  await expect(page.getByText('Contenido privado de prueba.')).toHaveCount(0);
  await page.getByRole('link', { name: 'Volver al catálogo' }).click();
  await expect(page).toHaveURL(/\/catalogo$/);
});

test('pagina resultados reales y conserva filtros al cambiar de página', async ({
  page,
  teacher,
}) => {
  const category = `Grupo-${randomUUID()}`;
  for (let index = 0; index < 10; index += 1) {
    const course = await createCourse(page, teacher.headers, {
      titulo: `Tema ${index}`,
      categoria: category,
    });
    await addLesson(page, teacher.headers, course.id, 'Introducción');
    const published = await page.request.patch(`/api/cursos/${course.id}/estado`, {
      headers: teacher.headers,
      data: { estado: 'publicado' },
    });
    expect(published.ok()).toBe(true);
  }
  await page.goto(`/catalogo?categoria=${category}`);
  await expect(page.getByRole('article')).toHaveCount(9);
  await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByText('Página 2 de 2')).toBeVisible();
  await expect(page.getByLabel('Categoría', { exact: true })).toHaveValue(category);
  await page.getByRole('button', { name: 'Anterior', exact: true }).click();
  await expect(page.getByRole('article')).toHaveCount(9);
});

test('catálogo maneja carga, error con reintento y búsqueda vacía', async ({ page }) => {
  let complete;
  const pending = new Promise((resolve) => {
    complete = resolve;
  });
  let attempts = 0;
  await page.route('**/api/cursos?**', async (route) => {
    attempts += 1;
    if (attempts === 1) {
      await pending;
      return route.fulfill({
        status: 503,
        json: {
          error: {
            code: 'UNAVAILABLE',
            message: 'Catálogo temporalmente no disponible.',
            details: null,
          },
        },
      });
    }
    return route.continue();
  });
  await page.goto('/catalogo?q=sin-resultados-imposibles');
  await expect(page.getByRole('status').filter({ hasText: 'Cargando datos…' })).toBeVisible();
  complete();
  await expect(page.getByRole('alert')).toContainText('Catálogo temporalmente no disponible.');
  await page.getByRole('button', { name: 'Reintentar', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'No encontramos cursos con estos filtros' }),
  ).toBeVisible();
});

test('crea, edita, reordena, publica y archiva un curso desde React', async ({ page, teacher }) => {
  await page.goto('/instructor/cursos');
  await expect(
    page.getByRole('heading', { name: 'Tu primera idea está por llegar' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Crear curso', exact: true }).click();
  await fillCourse(page, 'Mi curso desde React');
  await page.getByRole('button', { name: 'Crear borrador', exact: true }).click();
  await expect(page).toHaveURL(/\/instructor\/cursos\/\d+$/);
  await expect(page.getByText('Borrador', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Publicar curso', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Agrega al menos una lección');
  await page.getByRole('button', { name: 'Agregar lección', exact: true }).click();
  await saveLesson(page, 'Introducción');
  await page.getByRole('button', { name: 'Agregar lección', exact: true }).click();
  await saveLesson(page, 'Práctica');
  await page.getByRole('button', { name: 'Subir Práctica', exact: true }).click();
  const lessons = page.getByRole('list', { name: 'Orden de las lecciones' });
  await expect(lessons.getByRole('listitem').first()).toContainText('Práctica');
  await page.getByLabel('Título del curso').fill('Mi curso actualizado');
  await page.getByRole('button', { name: 'Guardar información', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mi curso actualizado');
  await page.getByRole('button', { name: 'Publicar curso', exact: true }).click();
  await expect(page.getByText('Publicado', { exact: true })).toBeVisible();
  const id = page.url().split('/').at(-1);
  await page.goto(`/cursos/${id}`);
  await expect(page.getByRole('heading', { name: 'Mi curso actualizado' })).toBeVisible();
  await page.goto(`/instructor/cursos/${id}`);
  await page.getByRole('button', { name: 'Archivar curso', exact: true }).click();
  await expect(page.getByText('Archivado', { exact: true })).toBeVisible();
  expect((await page.request.get(`/api/cursos/${id}`)).status()).toBe(404);
  await page.reload();
  await expect(page.getByText('Archivado', { exact: true })).toBeVisible();
});

test('edita y elimina una lección con confirmación y protege la última publicada', async ({
  page,
  teacher,
}) => {
  const course = await createCourse(page, teacher.headers);
  await addLesson(page, teacher.headers, course.id, 'Primera');
  await addLesson(page, teacher.headers, course.id, 'Segunda');
  await page.goto(`/instructor/cursos/${course.id}`);
  await page.getByLabel('Título de la lección').fill('Primera editada');
  await page.getByLabel('Enlace a video').fill('https://example.com/video');
  await page.getByRole('button', { name: 'Guardar lección', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'PASO 1 Primera editada', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar lección', exact: true }).click();
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Eliminar lección', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar eliminación', exact: true }).click();
  await expect(
    page.getByRole('list', { name: 'Orden de las lecciones' }).getByRole('listitem'),
  ).toHaveCount(1);
  await page.getByRole('button', { name: 'Publicar curso', exact: true }).click();
  await expect(page.getByText('Publicado', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar lección', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar eliminación', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('última lección');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Pasar a borrador', exact: true }).click();
  await expect(page.getByText('Borrador', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar curso', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar eliminación', exact: true }).click();
  await expect(page).toHaveURL(/\/instructor\/cursos$/);
  await expect(
    page.getByRole('heading', { name: 'Tu primera idea está por llegar' }),
  ).toBeVisible();
});

test('valida campos vacíos y video antes de enviar y muestra errores de la API', async ({
  page,
  teacher,
}) => {
  const course = await createCourse(page, teacher.headers);
  await page.goto(`/instructor/cursos/${course.id}`);
  await page.getByLabel('Título del curso').fill('   ');
  await page.getByRole('button', { name: 'Guardar información', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Completa todos los campos');
  await page.getByRole('button', { name: 'Agregar lección', exact: true }).click();
  await page.getByLabel('Título de la lección').fill('Sin contenido');
  await page.getByRole('button', { name: 'Guardar lección', exact: true }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Agrega texto o un enlace' }),
  ).toBeVisible();
  await page.getByLabel('Enlace a video').fill('ftp://example.com/video');
  await page.getByRole('button', { name: 'Guardar lección', exact: true }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Usa un enlace HTTP o HTTPS' }),
  ).toBeVisible();
  await page.getByLabel('Enlace a video').fill('https://example.com/video');
  await page.route(`**/api/cursos/${course.id}/lecciones`, (route) =>
    route.fulfill({
      status: 422,
      json: {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Revisa los campos enviados.',
          details: [{ field: 'body.titulo', message: 'Título rechazado por la API.' }],
        },
      },
    }),
  );
  await page.getByRole('button', { name: 'Guardar lección', exact: true }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Título rechazado por la API' }),
  ).toBeVisible();
});

test('el editor rechaza cursos ajenos y el detalle rechaza borradores', async ({
  page,
  teacher,
}) => {
  const course = await createCourse(page, teacher.headers);
  const all = await page.request.get('/api/cursos');
  const foreign = (await all.json()).data[0];
  await page.goto(`/instructor/cursos/${foreign.id}`);
  await expect(page.getByRole('alert')).toContainText('No eres dueño');
  await expect(page.getByLabel('Título del curso')).toHaveCount(0);
  await page.goto(`/cursos/${course.id}`);
  await expect(page.getByRole('alert')).toContainText('El curso no está disponible.');
});

test('catálogo, editor y confirmación funcionan desde 375 px', async ({ page, teacher }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/catalogo');
  await expect(page.getByRole('article').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const course = await createCourse(page, teacher.headers, {
    titulo: 'Un título muy largo '.repeat(7),
  });
  await addLesson(page, teacher.headers, course.id, 'Una lección para practicar');
  await page.goto(`/instructor/cursos/${course.id}`);
  await expect(page.getByLabel('Título de la lección')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Eliminar curso', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(
    await page
      .getByRole('dialog')
      .evaluate((element) => element.scrollWidth <= element.clientWidth),
  ).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('vuelve al editor solicitado después de iniciar sesión', async ({ page }) => {
  await page.goto('/instructor/cursos');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole('button', { name: 'Usar instructor de prueba' }).click();
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page).toHaveURL(/\/instructor\/cursos$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Mis cursos' })).toBeVisible();
});
