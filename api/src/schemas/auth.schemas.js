import { z } from 'zod';

const text = (max) => z.string().trim().min(1, 'Este campo es obligatorio.').max(max);
const boundedPassword = (min) =>
  z
    .string()
    .min(min, `Usa al menos ${min} caracteres.`)
    .max(72, 'Máximo 72 caracteres.')
    .refine(
      (value) => Buffer.byteLength(value, 'utf8') <= 72,
      'Máximo 72 bytes para la contraseña.',
    );
const email = z.string().trim().toLowerCase().pipe(z.email('Ingresa un correo válido.').max(254));

export const schemas = {
  register: z
    .object({
      nombre: text(100),
      email,
      password: boundedPassword(8),
      rol: z.enum(['estudiante', 'instructor']),
    })
    .strict(),
  login: z.object({ email, password: boundedPassword(1) }).strict(),
  profile: z
    .object({
      nombre: text(100),
      email,
      password: boundedPassword(8).optional(),
      currentPassword: boundedPassword(1).optional(),
    })
    .strict()
    .refine((value) => !value.password || value.currentPassword, {
      message: 'Ingresa tu contraseña actual.',
      path: ['currentPassword'],
    }),
};
