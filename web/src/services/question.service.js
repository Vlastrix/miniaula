import { http, responseData } from './http';

export const questionApi = {
  create: (lessonId, input) => responseData(http.post(`/lecciones/${lessonId}/preguntas`, input)),
  update: (id, input) => responseData(http.put(`/preguntas/${id}`, input)),
  remove: (id) => http.delete(`/preguntas/${id}`),
};
