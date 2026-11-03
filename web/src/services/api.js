import axios from 'axios';

const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 15000 });
http.interceptors.response.use((response) => response, (error) => {
  const message = error.response?.data?.error?.message
    || 'No pudimos conectar con MiniAula. Intenta nuevamente en unos momentos.';
  return Promise.reject(new Error(message));
});

export const api = {
  health: () => http.get('/health').then((response) => response.data.data),
};
