import { before, after } from 'node:test';
import { db } from '../../src/db/models.js';
import { migrate } from '../../src/db/migrate.js';
import { seed } from '../../src/db/seed.js';

export function useTestDatabase() {
  if (
    !process.env.TEST_DATABASE_URL ||
    process.env.TEST_DATABASE_URL !== process.env.DATABASE_URL
  ) {
    throw new Error('Usa npm test con una base exclusiva de pruebas.');
  }
  before(async () => {
    await migrate();
    await seed();
  });
  after(async () => {
    await db.close();
  });
}
