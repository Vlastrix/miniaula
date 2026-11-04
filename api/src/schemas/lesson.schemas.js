import { z } from 'zod';

const videoUrl = z.union([
  z.literal(''),
  z
    .string()
    .url()
    .max(2000)
    .refine((value) => /^https?:\/\//i.test(value), {
      message: 'Usa un enlace HTTP o HTTPS.',
    }),
]);
export const contentLessonBody = z
  .object({
    titulo: z.string().trim().min(1).max(160),
    tipo: z.literal('contenido').default('contenido'),
    contenido: z.string().trim().max(50000).default(''),
    videoUrl: videoUrl.default(''),
  })
  .strict()
  .refine((input) => input.contenido || input.videoUrl, {
    message: 'Agrega texto o un enlace a video.',
    path: ['contenido'],
  });
export const quizLessonBody = z
  .object({
    titulo: z.string().trim().min(1).max(160),
    tipo: z.literal('cuestionario'),
    contenido: z.string().trim().max(50000).default(''),
    videoUrl: videoUrl.default(''),
    notaMinima: z.number().int().min(1).max(100).default(70),
  })
  .strict();
export const lessonBody = z.union([contentLessonBody, quizLessonBody]);
export const orderBody = z
  .object({
    leccionIds: z.array(z.number().int().positive().max(2147483647)).max(1000),
  })
  .strict();
