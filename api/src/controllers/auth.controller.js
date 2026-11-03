import * as auth from '../services/auth.service.js';
import { publicUser } from '../db/models.js';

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
  res.json({ data: await auth.updateProfile(req.user, req.validated.body) });
}

export async function logout(req, res) {
  await auth.logout(req.user);
  res.sendStatus(204);
}
