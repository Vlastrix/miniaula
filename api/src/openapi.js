export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'MiniAula API',
    version: '0.1.0',
    description: 'Base ejecutable. Los endpoints de negocio se documentarán al incorporar cada módulo.',
  },
  servers: [{ url: '/api' }],
  paths: {
    '/health': {
      get: {
        summary: 'Comprobar la conexión de la API con PostgreSQL',
        tags: ['Estado'],
        responses: {
          200: {
            description: 'API y base de datos disponibles',
            content: { 'application/json': { schema: { type: 'object', properties: {
              data: { type: 'object', properties: {
                status: { type: 'string', example: 'ok' },
                database: { type: 'string', example: 'connected' },
              } },
            } } } },
          },
          503: {
            description: 'PostgreSQL no está disponible',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
        },
      },
    },
  },
  components: { schemas: { Error: { type: 'object', properties: {
    error: { type: 'object', properties: {
      code: { type: 'string' }, message: { type: 'string' }, details: { nullable: true },
    } },
  } } } },
};
