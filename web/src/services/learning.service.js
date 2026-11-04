import { http, responseData } from './http';

export const learningApi = {
  enroll: (courseId) => responseData(http.post(`/cursos/${courseId}/inscripcion`)),
  myCourses: (params) =>
    http.get('/inscripciones/mias', { params }).then((response) => response.data),
  progress: (courseId) => responseData(http.get(`/cursos/${courseId}/progreso`)),
  lesson: (id) => responseData(http.get(`/lecciones/${id}`)),
  complete: (id) => responseData(http.post(`/lecciones/${id}/completar`)),
  attempt: (id, respuestas) => responseData(http.post(`/lecciones/${id}/intentos`, { respuestas })),
};
