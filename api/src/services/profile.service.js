import bcrypt from 'bcrypt';
import { db, Usuario } from '../db/models.js';
import { ensure } from '../lib/errors.js';
import { createSession } from './session.service.js';

export async function updateProfile(user, input) {
  return db.transaction(async (transaction) => {
    const current = await Usuario.findByPk(user.id, { transaction, lock: transaction.LOCK.UPDATE });
    ensure(
      current && current.sessionVersion === user.sessionVersion,
      401,
      'INVALID_SESSION',
      'La sesión ya no está activa.',
    );
    if (input.password) {
      ensure(
        await bcrypt.compare(input.currentPassword, current.passwordHash),
        400,
        'INCORRECT_PASSWORD',
        'La contraseña actual es incorrecta.',
      );
      current.passwordHash = await bcrypt.hash(input.password, 12);
      current.sessionVersion += 1;
    }
    current.nombre = input.nombre;
    current.email = input.email;
    await current.save({ transaction });
    return createSession(current);
  });
}
