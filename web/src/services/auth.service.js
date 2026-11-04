import { http, responseData } from './http';

export const authApi = {
  register: (input) => responseData(http.post('/auth/register', input)),
  login: (input) => responseData(http.post('/auth/login', input)),
  logout: () => http.post('/auth/logout'),
  me: () => responseData(http.get('/users/me')),
  profile: (input) => responseData(http.put('/users/me', input)),
};
