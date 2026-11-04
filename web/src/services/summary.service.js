import { http, responseData } from './http';

export const summaryApi = {
  course: (id, params) => responseData(http.get(`/instructor/cursos/${id}/resumen`, { params })),
};
