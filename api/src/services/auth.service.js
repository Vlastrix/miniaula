import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { db, Usuario, publicUser } from '../db/models.js';
import { ensure } from '../lib/errors.js';

function session(user) {
  const token = jwt.sign({ version: user.sessionVersion }, config.jwtSecret, {
    subject: String(user.id), expiresIn: config.jwtExpiresIn, algorithm: 'HS256', issuer: 'miniaula',
  });
  return { user: publicUser(user), token };
}

export async function register(input) {
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await Usuario.create({ nombre: input.nombre, email: input.email, rol: input.rol, passwordHash });
  return session(user);
}

export async function login({ email, password }) {
  const user = await Usuario.findOne({ where: { email } });
  // Comparar también un hash cuando el correo no existe evita el retorno inmediato.
  const hash = user?.passwordHash || '$2b$12$KIXorUpxZ8eK1.UwZCJK2O6BY2UUaNQQGT.n3oO9U1bMfWJ2wTgWC';
  const valid = await bcrypt.compare(password, hash);
  ensure(user && valid, 401, 'INVALID_CREDENTIALS', 'El correo o la contraseña son incorrectos.');
  return session(user);
}

export async function updateProfile(user, input) {
  return db.transaction(async (transaction) => {
    const current = await Usuario.findByPk(user.id, { transaction, lock: transaction.LOCK.UPDATE });
    ensure(current && current.sessionVersion === user.sessionVersion, 401, 'INVALID_SESSION', 'La sesión ya no está activa.');
    if (input.password) {
      ensure(await bcrypt.compare(input.currentPassword, current.passwordHash), 400, 'INCORRECT_PASSWORD', 'La contraseña actual es incorrecta.');
      current.passwordHash = await bcrypt.hash(input.password, 12);
      current.sessionVersion += 1;
    }
    current.nombre = input.nombre;
    current.email = input.email;
    await current.save({ transaction });
    return session(current);
  });
}

export async function logout(user) {
  await Usuario.increment('sessionVersion', { where: { id: user.id, sessionVersion: user.sessionVersion } });
}
