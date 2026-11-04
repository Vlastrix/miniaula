import { http, responseData } from './http';

export const lessonApi = {
  create: (courseId, input) => responseData(http.post(`/cursos/${courseId}/lecciones`, input)),
  update: (id, input) => responseData(http.put(`/lecciones/${id}`, input)),
  remove: (id) => http.delete(`/lecciones/${id}`),
  reorder: (courseId, leccionIds) =>
    responseData(http.patch(`/cursos/${courseId}/lecciones/orden`, { leccionIds })),
};
