import { test, expect } from '@playwright/test';

test('la página conecta React, Nginx, API y PostgreSQL', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Las grandes ideas');
  await expect(page.getByRole('status')).toHaveText('MiniAula está disponible');
});

test('muestra carga y ausencia de datos sin errores de renderizado', async ({ page }) => {
  let complete;
  const pending = new Promise((resolve) => {
    complete = resolve;
  });
  await page.route('**/api/health', async (route) => {
    await pending;
    await route.fulfill({ json: { data: null } });
  });
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('Conectando con MiniAula…');
  complete();
  await expect(page.getByRole('status')).toHaveText('No hay información del servicio.');
});

test('permite reintentar después de un error de la API', async ({ page }) => {
  let attempts = 0;
  await page.route('**/api/health', async (route) => {
    attempts += 1;
    if (attempts === 1)
      return route.fulfill({
        status: 503,
        json: {
          error: {
            code: 'DATABASE_UNAVAILABLE',
            message: 'Servicio temporalmente no disponible.',
            details: null,
          },
        },
      });
    return route.continue();
  });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Servicio temporalmente no disponible.');
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('status')).toHaveText('MiniAula está disponible');
});

test('funciona a 375 px y Nginx permite volver desde una ruta desconocida', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/una-ruta-inexistente');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Aquí todavía no hay una lección.',
  );
  await page.getByRole('link', { name: 'Volver al inicio' }).click();
  await expect(page.getByRole('status')).toHaveText('MiniAula está disponible');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
