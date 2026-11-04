import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { Usuario } from '../db/models.js';
import { publicUser } from '../serializers/public.js';
import { AppError, ensure } from '../lib/errors.js';

export function createSession(user) {
  const token = jwt.sign({ version: user.sessionVersion }, config.jwtSecret, {
    subject: String(user.id),
    expiresIn: config.jwtExpiresIn,
    algorithm: 'HS256',
    issuer: 'miniaula',
  });
  return { user: publicUser(user), token };
}

export async function getSessionUser(token) {
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'], issuer: 'miniaula' });
    if (
      !payload ||
      typeof payload !== 'object' ||
      typeof payload.sub !== 'string' ||
      !/^[1-9]\d*$/.test(payload.sub) ||
      !Number.isSafeInteger(Number(payload.sub)) ||
      Number(payload.sub) > 2147483647 ||
      !Number.isInteger(payload.version) ||
      payload.version < 0 ||
      !Number.isFinite(payload.exp)
    )
      throw new Error('Invalid claims');
  } catch {
    throw new AppError(401, 'INVALID_TOKEN', 'Tu sesión expiró. Inicia sesión de nuevo.');
  }
  const user = await Usuario.findByPk(payload.sub);
  ensure(
    user && user.sessionVersion === payload.version,
    401,
    'INVALID_SESSION',
    'La sesión ya no está activa.',
  );
  return user;
}

export async function logout(user) {
  await Usuario.increment('sessionVersion', {
    where: { id: user.id, sessionVersion: user.sessionVersion },
  });
}
