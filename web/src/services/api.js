import { authApi } from './auth.service';
import { getHealth } from './health.service';

export const api = { ...authApi, health: getHealth };
