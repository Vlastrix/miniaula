import { z } from 'zod';

export const questionBody = z
  .object({
    enunciado: z.string().trim().min(1).max(2000),
    opciones: z.array(z.string().trim().min(1).max(500)).min(2).max(6),
    indiceCorrecto: z.number().int().min(0).max(5),
  })
  .strict()
  .superRefine((question, context) => {
    if (question.indiceCorrecto >= question.opciones.length) {
      context.addIssue({
        code: 'custom',
        path: ['indiceCorrecto'],
        message: 'Elige una opción existente.',
      });
    }
    if (new Set(question.opciones).size !== question.opciones.length) {
      context.addIssue({
        code: 'custom',
        path: ['opciones'],
        message: 'Las opciones no pueden repetirse.',
      });
    }
  });
export const attemptBody = z
  .object({
    respuestas: z
      .array(
        z
          .object({
            preguntaId: z.number().int().positive().max(2147483647),
            opcion: z.number().int().min(0).max(5),
          })
          .strict(),
      )
      .min(1)
      .max(100),
  })
  .strict();
