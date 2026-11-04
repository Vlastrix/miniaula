import * as auth from '../services/auth.service.js';
import { publicUser } from '../serializers/public.js';
import * as profileService from '../services/profile.service.js';
import * as sessionService from '../services/session.service.js';

export async function register(req, res) {
  res.status(201).json({ data: await auth.register(req.validated.body) });
}

export async function login(req, res) {
  res.json({ data: await auth.login(req.validated.body) });
}

export function me(req, res) {
  res.json({ data: publicUser(req.user) });
}

export async function profile(req, res) {
  res.json({ data: await profileService.updateProfile(req.user, req.validated.body) });
}

export async function logout(req, res) {
  await sessionService.logout(req.user);
  res.sendStatus(204);
}
