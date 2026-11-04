import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const password = 'PruebasE2E2026!';

async function register(page, rol = 'estudiante') {
  const email = `e2e-${randomUUID()}@miniaula.test`;
  await page.goto('/registro');
  await page.getByLabel('Nombre completo').fill('Persona de pruebas');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page
    .getByRole('radio', { name: rol === 'instructor' ? 'Quiero enseñar' : 'Quiero aprender' })
    .check();
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
  await expect(page).toHaveURL(new RegExp(`/${rol}$`));
  await expect(page.getByRole('heading', { name: 'Hola, Persona de pruebas' })).toBeVisible();
  return email;
}

for (const rol of ['estudiante', 'instructor']) {
  test(`registra ${rol}, conserva la sesión y protege el espacio del otro rol`, async ({
    page,
  }) => {
    if (rol === 'instructor') await page.setViewportSize({ width: 375, height: 812 });
    const email = await register(page, rol);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Hola, Persona de pruebas' })).toBeVisible();
    await page.goto(rol === 'instructor' ? '/estudiante' : '/instructor');
    await expect(
      page.getByRole('heading', { name: 'No tienes acceso a este espacio.' }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Volver a mi espacio' }).click();
    await expect(page).toHaveURL(new RegExp(`/${rol}$`));
    await page.getByRole('link', { name: 'Mi perfil', exact: true }).click();
    await expect(page.getByLabel('Correo electrónico')).toHaveValue(email);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });
}

test('redirige al login y vuelve al perfil solicitado después de iniciar sesión', async ({
  page,
}) => {
  await page.goto('/perfil');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole('button', { name: 'Usar estudiante de prueba' }).click();
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page).toHaveURL(/\/perfil$/);
  await expect(page.getByLabel('Correo electrónico')).toHaveValue('alex@miniaula.test');
});

test('muestra un error de credenciales y permite corregirlo', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Correo electrónico').fill('alex@miniaula.test');
  await page.getByLabel('Contraseña', { exact: true }).fill('Incorrecta2026!');
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('El correo o la contraseña son incorrectos.');
  await page.getByLabel('Contraseña', { exact: true }).fill('MiniAula2026!');
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page).toHaveURL(/\/estudiante$/);
});

test('valida los bytes de la contraseña antes de enviar un registro', async ({ page }) => {
  let requests = 0;
  page.on('request', (request) => {
    if (request.url().endsWith('/auth/register')) requests += 1;
  });
  await page.goto('/registro');
  await page.getByLabel('Nombre completo').fill('Persona de pruebas');
  await page.getByLabel('Correo electrónico').fill('validacion-e2e@miniaula.test');
  await page.getByLabel('Contraseña', { exact: true }).fill('á'.repeat(37));
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
  await expect(page.getByRole('alert')).toContainText('72 bytes');
  expect(requests).toBe(0);
});

test('edita nombre y correo y mantiene los datos después de recargar', async ({ page }) => {
  await register(page);
  await page.getByRole('link', { name: 'Mi perfil', exact: true }).click();
  const email = `editado-${randomUUID()}@miniaula.test`;
  await page.getByLabel('Nombre completo').fill('Nombre actualizado');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Tu perfil está actualizado.')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Nombre completo')).toHaveValue('Nombre actualizado');
  await expect(page.getByLabel('Correo electrónico')).toHaveValue(email);
});

test('cambia la contraseña, revoca el token anterior y cierra sesión en servidor', async ({
  page,
}) => {
  const email = await register(page);
  const oldToken = await page.evaluate(
    () => JSON.parse(localStorage.getItem('miniaula.session')).token,
  );
  await page.getByRole('link', { name: 'Mi perfil', exact: true }).click();
  await page.getByLabel('Nueva contraseña').fill('NuevaClaveE2E2026!');
  await page.getByLabel('Contraseña actual').fill(password);
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Tu perfil está actualizado.')).toBeVisible();
  expect(
    (
      await page.request.get('/api/users/me', { headers: { Authorization: `Bearer ${oldToken}` } })
    ).status(),
  ).toBe(401);
  const currentToken = await page.evaluate(
    () => JSON.parse(localStorage.getItem('miniaula.session')).token,
  );
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('miniaula.session'))).toBeNull();
  expect(
    (
      await page.request.get('/api/users/me', {
        headers: { Authorization: `Bearer ${currentToken}` },
      })
    ).status(),
  ).toBe(401);
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('NuevaClaveE2E2026!');
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page).toHaveURL(/\/perfil$/);
});

test('un 401 al restaurar la sesión elimina el token y muestra el login', async ({ page }) => {
  await register(page);
  await page.route('**/api/users/me', (route) =>
    route.fulfill({
      status: 401,
      json: {
        error: { code: 'INVALID_SESSION', message: 'La sesión ya no está activa.', details: null },
      },
    }),
  );
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('miniaula.session'))).toBeNull();
});

test('no muestra el perfil en caché si falla su validación y permite reintentar', async ({
  page,
}) => {
  const email = await register(page);
  await page.goto('/perfil');
  await expect(page.getByLabel('Correo electrónico')).toHaveValue(email);
  await page.route('**/api/users/me', (route) => route.abort('failed'));
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('No pudimos conectar');
  await expect(page.getByLabel('Correo electrónico')).toHaveCount(0);
  await page.unroute('**/api/users/me');
  await page.getByRole('button', { name: 'Volver a intentar' }).click();
  await expect(page.getByLabel('Correo electrónico')).toHaveValue(email);
});

test('sincroniza el cierre de sesión entre pestañas', async ({ page, context }) => {
  const email = await register(page);
  const second = await context.newPage();
  await second.goto('/perfil');
  await expect(second.getByLabel('Correo electrónico')).toHaveValue(email);
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(second).toHaveURL(/\/login$/);
  await second.close();
});

test('un 401 tardío de una sesión anterior no cierra una sesión nueva', async ({ page }) => {
  await register(page);
  let held;
  let captured;
  const ready = new Promise((resolve) => {
    captured = resolve;
  });
  await page.route('**/api/users/me', (route) => {
    if (!held) {
      held = route;
      captured();
      return;
    }
    return route.continue();
  });
  await page.reload();
  await ready;
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole('button', { name: 'Usar estudiante de prueba' }).click();
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Hola, Alex Rivera' })).toBeVisible();
  const response = page.waitForResponse(
    (result) => result.url().endsWith('/api/users/me') && result.status() === 401,
  );
  await held.fulfill({
    status: 401,
    json: {
      error: { code: 'INVALID_SESSION', message: 'La sesión anterior expiró.', details: null },
    },
  });
  await (await response).finished();
  await page.getByRole('link', { name: 'Mi perfil', exact: true }).click();
  await expect(page.getByLabel('Correo electrónico')).toHaveValue('alex@miniaula.test');
  expect(await page.evaluate(() => Boolean(localStorage.getItem('miniaula.session')))).toBe(true);
});
