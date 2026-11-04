import { z } from 'zod';

const positiveInteger = z.coerce.number().int().min(1).max(2147483647);
export const idParams = z.object({ id: positiveInteger }).strict();
export const paginationQuery = z
  .object({
    page: positiveInteger.default(1),
    limit: z.coerce.number().int().min(1).max(50).default(9),
  })
  .strict();
export const catalogQuery = paginationQuery.extend({
  q: z.string().trim().max(160).optional(),
  categoria: z.string().trim().max(60).optional(),
});
export const courseBody = z
  .object({
    titulo: z.string().trim().min(1).max(160),
    descripcion: z.string().trim().min(1).max(10000),
    categoria: z.string().trim().min(1).max(60),
    nivel: z.enum(['Inicial', 'Intermedio', 'Avanzado']),
  })
  .strict();
export const stateBody = z
  .object({
    estado: z.enum(['borrador', 'publicado', 'archivado']),
  })
  .strict();
