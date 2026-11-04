import { test as base, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

export const learningPassword = 'AprenderE2E2026!';

export async function createStudent(api) {
  const email = `aprendiz-${randomUUID()}@miniaula.test`;
  const response = await api.post('/api/auth/register', {
    data: {
      nombre: 'Estudiante de aprendizaje',
      email,
      password: learningPassword,
      rol: 'estudiante',
    },
  });
  expect(response.status()).toBe(201);
  const session = (await response.json()).data;
  return { session, email, headers: { Authorization: `Bearer ${session.token}` } };
}

export const test = base.extend({
  teacher: [
    async ({ playwright }, use) => {
      const api = await playwright.request.newContext({
        baseURL: process.env.E2E_BASE_URL || 'http://localhost:8080',
      });
      const response = await api.post('/api/auth/register', {
        data: {
          nombre: 'Instructor de aprendizaje',
          email: `aprendizaje-docente-${randomUUID()}@miniaula.test`,
          password: learningPassword,
          rol: 'instructor',
        },
      });
      expect(response.status()).toBe(201);
      const session = (await response.json()).data;
      const headers = { Authorization: `Bearer ${session.token}` };
      const ids = [];
      async function createCourse(count = 3) {
        const result = await api.post('/api/cursos', {
          headers,
          data: {
            titulo: `Aprender ${randomUUID()}`,
            descripcion: 'Aprende a tu ritmo.',
            categoria: 'Pruebas de aprendizaje',
            nivel: 'Inicial',
          },
        });
        expect(result.status()).toBe(201);
        const course = (await result.json()).data;
        ids.push(course.id);
        const lessons = [];
        for (let index = 1; index <= count; index += 1) {
          const lesson = await api.post(`/api/cursos/${course.id}/lecciones`, {
            headers,
            data: {
              titulo: `Paso ${index}`,
              contenido: `Contenido privado del paso ${index}.`,
              videoUrl: 'https://example.com/video',
            },
          });
          expect(lesson.status()).toBe(201);
          lessons.push((await lesson.json()).data);
        }
        expect(
          (
            await api.patch(`/api/cursos/${course.id}/estado`, {
              headers,
              data: { estado: 'publicado' },
            })
          ).ok(),
        ).toBe(true);
        return { ...course, lecciones: lessons };
      }
      await use({ api, session, headers, createCourse });
      for (const id of ids) {
        const removed = await api.delete(`/api/cursos/${id}`, { headers });
        if (removed.status() === 409)
          await api.patch(`/api/cursos/${id}/estado`, { headers, data: { estado: 'archivado' } });
      }
      await api.dispose();
    },
    { scope: 'worker' },
  ],
  student: async ({ page }, use) => {
    const student = await createStudent(page.request);
    await page.goto('/');
    await page.evaluate(
      (session) => localStorage.setItem('miniaula.session', JSON.stringify(session)),
      student.session,
    );
    await use(student);
  },
  course: async ({ teacher }, use) => {
    const course = await teacher.createCourse();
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
});

export { expect };
