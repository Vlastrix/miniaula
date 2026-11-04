export const SESSION_INVALIDATED_EVENT = 'miniaula:unauthorized';
export const SESSION_STORAGE_KEY = 'miniaula.session';

export function storedSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY));
    if (
      session &&
      typeof session.token === 'string' &&
      Number.isInteger(session.user?.id) &&
      typeof session.user.nombre === 'string' &&
      typeof session.user.email === 'string' &&
      ['estudiante', 'instructor'].includes(session.user.rol)
    )
      return session;
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }
  return null;
}

export function saveSession(session) {
  if (session) localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_STORAGE_KEY);
}
