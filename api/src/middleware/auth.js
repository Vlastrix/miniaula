import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { Usuario } from '../db/models.js';
import { AppError, ensure } from '../lib/errors.js';

export async function authenticate(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
  ensure(token, 401, 'AUTH_REQUIRED', 'Inicia sesión para continuar.');
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'], issuer: 'miniaula' });
    if (!payload || typeof payload !== 'object' || typeof payload.sub !== 'string' || !/^[1-9]\d*$/.test(payload.sub)
      || !Number.isSafeInteger(Number(payload.sub)) || !Number.isInteger(payload.version)
      || payload.version < 0 || !Number.isFinite(payload.exp)) throw new Error('Invalid claims');
  } catch {
    throw new AppError(401, 'INVALID_TOKEN', 'Tu sesión expiró. Inicia sesión de nuevo.');
  }
  const user = await Usuario.findByPk(payload.sub);
  ensure(user && user.sessionVersion === payload.version, 401, 'INVALID_SESSION', 'La sesión ya no está activa.');
  req.user = user;
  next();
}

export const role = (expected) => (req, res, next) => {
  ensure(req.user?.rol === expected, 403, 'ROLE_FORBIDDEN', 'No tienes permiso para esta acción.');
  next();
};
