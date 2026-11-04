import { getSessionUser } from '../services/session.service.js';
import { ensure } from '../lib/errors.js';

export async function authenticate(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
  ensure(token, 401, 'AUTH_REQUIRED', 'Inicia sesión para continuar.');
  req.user = await getSessionUser(token);
  next();
}

export const role = (expected) => (req, res, next) => {
  ensure(req.user?.rol === expected, 403, 'ROLE_FORBIDDEN', 'No tienes permiso para esta acción.');
  next();
};
