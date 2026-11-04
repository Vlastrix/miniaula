import bcrypt from 'bcrypt';
import { Usuario } from '../db/models.js';
import { ensure } from '../lib/errors.js';
import { createSession } from './session.service.js';

export async function register(input) {
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await Usuario.create({
    nombre: input.nombre,
    email: input.email,
    rol: input.rol,
    passwordHash,
  });
  return createSession(user);
}

export async function login({ email, password }) {
  const user = await Usuario.findOne({ where: { email } });
  // Comparar también un hash cuando el correo no existe evita el retorno inmediato.
  const hash = user?.passwordHash || '$2b$12$KIXorUpxZ8eK1.UwZCJK2O6BY2UUaNQQGT.n3oO9U1bMfWJ2wTgWC';
  const valid = await bcrypt.compare(password, hash);
  ensure(user && valid, 401, 'INVALID_CREDENTIALS', 'El correo o la contraseña son incorrectos.');
  return createSession(user);
}
