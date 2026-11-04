import { Router } from 'express';
import * as controllers from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';
import { schemas } from '../schemas/auth.schemas.js';
import { accessLimiter } from '../middleware/accessLimiter.js';

export const authRouter = Router();
authRouter.post(
  '/auth/register',
  accessLimiter(),
  validate({ body: schemas.register }),
  controllers.register,
);
authRouter.post(
  '/auth/login',
  accessLimiter(),
  validate({ body: schemas.login }),
  controllers.login,
);
authRouter.post('/auth/logout', authenticate, validate(), controllers.logout);
authRouter.get('/users/me', authenticate, validate(), controllers.me);
authRouter.put('/users/me', authenticate, validate({ body: schemas.profile }), controllers.profile);
