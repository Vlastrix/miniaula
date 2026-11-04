import { z } from 'zod';
import { AppError } from '../lib/errors.js';

export function validate({
  body = z.object({}).strict(),
  query = z.object({}).strict(),
  params = z.object({}).strict(),
} = {}) {
  return (req, res, next) => {
    const result = z
      .object({ body, query, params })
      .safeParse({ body: req.body ?? {}, query: req.query, params: req.params });
    if (!result.success) {
      const details = result.error.issues.map(({ path, message }) => ({
        field: path.join('.'),
        message,
      }));
      return next(new AppError(422, 'VALIDATION_ERROR', 'Revisa los campos enviados.', details));
    }
    req.validated = result.data;
    next();
  };
}
