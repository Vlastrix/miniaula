import { rateLimit } from 'express-rate-limit';

export const accessLimiter = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) =>
      res.status(429).json({
        error: {
          code: 'RATE_LIMIT',
          message: 'Demasiados intentos. Intenta de nuevo en 15 minutos.',
          details: null,
        },
      }),
  });
