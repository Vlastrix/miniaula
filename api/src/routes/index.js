import { Router } from 'express';
import { health } from '../controllers/health.controller.js';

export const router = Router();
router.get('/health', health);
