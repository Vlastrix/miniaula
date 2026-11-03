import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as controllers from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';
import { schemas, validate } from '../middleware/validation.js';

const accessLimiter = () => rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false,
  handler: (req, res) => res.status(429).json({
    error: { code: 'RATE_LIMIT', message: 'Demasiados intentos. Intenta de nuevo en 15 minutos.', details: null },
  }),
});

export const authRouter = Router();
authRouter.post('/auth/register', accessLimiter(), validate({ body: schemas.register }), controllers.register);
authRouter.post('/auth/login', accessLimiter(), validate({ body: schemas.login }), controllers.login);
authRouter.post('/auth/logout', authenticate, validate(), controllers.logout);
authRouter.get('/users/me', authenticate, validate(), controllers.me);
authRouter.put('/users/me', authenticate, validate({ body: schemas.profile }), controllers.profile);
