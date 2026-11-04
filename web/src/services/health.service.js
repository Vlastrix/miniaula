import { http, responseData } from './http';

export const getHealth = () => responseData(http.get('/health'));
