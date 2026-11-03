import axios from 'axios';

const STORAGE_KEY = 'miniaula.session';

export function storedSession() {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (session && typeof session.token === 'string' && Number.isInteger(session.user?.id)
      && typeof session.user.nombre === 'string' && typeof session.user.email === 'string'
      && ['estudiante', 'instructor'].includes(session.user.rol)) return session;
    localStorage.removeItem(STORAGE_KEY);
  } catch { localStorage.removeItem(STORAGE_KEY); }
  return null;
}

export function saveSession(session) {
  if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else localStorage.removeItem(STORAGE_KEY);
}

const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 15000 });
http.interceptors.request.use((request) => {
  const token = storedSession()?.token;
  if (token) request.headers.Authorization = `Bearer ${token}`;
  return request;
});

http.interceptors.response.use((response) => response, (error) => {
  const rejectedToken = error.config?.headers?.Authorization?.replace(/^Bearer /, '');
  if (error.response?.status === 401 && rejectedToken && rejectedToken === storedSession()?.token) {
    saveSession(null);
    window.dispatchEvent(new Event('miniaula:unauthorized'));
  }
  const payload = error.response?.data?.error;
  const message = payload?.message
    || 'No pudimos conectar con MiniAula. Intenta nuevamente en unos momentos.';
  const normalized = new Error(message);
  Object.assign(normalized, { details: payload?.details, code: payload?.code, status: error.response?.status });
  return Promise.reject(normalized);
});

const one = (promise) => promise.then((response) => response.data.data);
export const api = {
  health: () => one(http.get('/health')),
  register: (input) => one(http.post('/auth/register', input)),
  login: (input) => one(http.post('/auth/login', input)),
  logout: () => http.post('/auth/logout'),
  me: () => one(http.get('/users/me')),
  profile: (input) => one(http.put('/users/me', input)),
};
