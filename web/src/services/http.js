import axios from 'axios';
import { saveSession, storedSession, SESSION_INVALIDATED_EVENT } from './sessionStorage';

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});
http.interceptors.request.use((request) => {
  const token = storedSession()?.token;
  if (token) request.headers.Authorization = `Bearer ${token}`;
  return request;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const rejectedToken = error.config?.headers?.Authorization?.replace(/^Bearer /, '');
    if (
      error.response?.status === 401 &&
      rejectedToken &&
      rejectedToken === storedSession()?.token
    ) {
      saveSession(null);
      window.dispatchEvent(new Event(SESSION_INVALIDATED_EVENT));
    }
    const payload = error.response?.data?.error;
    const message =
      payload?.message || 'No pudimos conectar con MiniAula. Intenta nuevamente en unos momentos.';
    const normalized = new Error(message);
    Object.assign(normalized, {
      details: payload?.details,
      code: payload?.code,
      status: error.response?.status,
    });
    return Promise.reject(normalized);
  },
);

export const responseData = (promise) => promise.then((response) => response.data.data);
