import { db } from '../db/models.js';
import { AppError } from '../lib/errors.js';

export async function getHealth() {
  try {
    await db.authenticate();
    return { status: 'ok', database: 'connected' };
  } catch {
    throw new AppError(
      503,
      'DATABASE_UNAVAILABLE',
      'El servicio no está disponible temporalmente.',
    );
  }
}
