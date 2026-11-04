import { http, responseData } from './http';

export const courseApi = {
  catalog: (params) => http.get('/cursos', { params }).then((response) => response.data),
  categories: () => responseData(http.get('/categorias')),
  detail: (id) => responseData(http.get(`/cursos/${id}`)),
  ownCourses: (params) =>
    http.get('/instructor/cursos', { params }).then((response) => response.data),
  editor: (id) => responseData(http.get(`/instructor/cursos/${id}`)),
  create: (input) => responseData(http.post('/cursos', input)),
  update: (id, input) => responseData(http.put(`/cursos/${id}`, input)),
  changeState: (id, estado) => responseData(http.patch(`/cursos/${id}/estado`, { estado })),
  remove: (id) => http.delete(`/cursos/${id}`),
};
