import { authDocumentation } from './auth.openapi.js';
import { courseDocumentation } from './docs/course.openapi.js';
import { learningDocumentation } from './docs/learning.openapi.js';
import { quizDocumentation } from './docs/quiz.openapi.js';
import { summaryDocumentation } from './docs/summary.openapi.js';
import { mergePaths } from './docs/merge-paths.js';

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'MiniAula API',
    version: '1.0.0-rc.1',
    description:
      'API de MiniAula: autenticación, perfil, cursos, lecciones, inscripciones, progreso, cuestionarios y panel del instructor.',
  },
  servers: [{ url: '/api' }],
  paths: {
    ...mergePaths(
      courseDocumentation.paths,
      learningDocumentation.paths,
      quizDocumentation.paths,
      summaryDocumentation.paths,
      authDocumentation.paths,
    ),
    '/health': {
      get: {
        summary: 'Comprobar la conexión de la API con PostgreSQL',
        tags: ['Estado'],
        responses: {
          200: {
            description: 'API y base de datos disponibles',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: {
                      type: 'object',
                      properties: {
                        status: { type: 'string', example: 'ok' },
                        database: { type: 'string', example: 'connected' },
                      },
                    },
                  },
                },
              },
            },
          },
          503: {
            description: 'PostgreSQL no está disponible',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
  },
  components: {
    securitySchemes: authDocumentation.securitySchemes,
    schemas: {
      ...courseDocumentation.schemas,
      ...learningDocumentation.schemas,
      ...quizDocumentation.schemas,
      ...summaryDocumentation.schemas,
      ...authDocumentation.schemas,
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              message: { type: 'string' },
              details: {
                type: 'array',
                nullable: true,
                items: {
                  type: 'object',
                  properties: { field: { type: 'string' }, message: { type: 'string' } },
                },
              },
            },
          },
        },
      },
    },
  },
};
