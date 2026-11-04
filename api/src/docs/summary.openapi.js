const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema) => ({ 'application/json': { schema } });
const integer = { type: 'integer', minimum: 1 };
const percentage = { type: 'number', minimum: 0, maximum: 100 };

export const summaryDocumentation = {
  schemas: {
    SummaryStudent: {
      type: 'object',
      properties: {
        id: integer,
        nombre: { type: 'string' },
        porcentaje: { ...percentage, type: 'integer' },
        notaPromedio: { ...percentage, nullable: true },
        completado: { type: 'boolean' },
      },
    },
    SummaryLesson: {
      type: 'object',
      properties: {
        id: integer,
        titulo: { type: 'string' },
        tipo: { type: 'string', enum: ['contenido', 'cuestionario'] },
        orden: integer,
        completados: { type: 'integer', minimum: 0 },
        detenidos: { type: 'integer', minimum: 0 },
      },
    },
    CourseSummary: {
      type: 'object',
      properties: {
        curso: {
          type: 'object',
          properties: {
            id: integer,
            titulo: { type: 'string' },
            estado: { type: 'string', enum: ['borrador', 'publicado', 'archivado'] },
          },
        },
        inscritos: { type: 'integer', minimum: 0 },
        progresoPromedio: percentage,
        notaPromedio: {
          ...percentage,
          nullable: true,
          description:
            'Promedio de mejores notas de cuestionarios actuales con intentos; incluye cero, excluye no rendidos.',
        },
        leccionMayorDetencion: {
          type: 'object',
          nullable: true,
          properties: {
            id: integer,
            titulo: { type: 'string' },
            estudiantes: { type: 'integer', minimum: 1 },
          },
        },
        lecciones: { type: 'array', items: ref('SummaryLesson') },
        estudiantes: {
          type: 'object',
          properties: {
            data: { type: 'array', items: ref('SummaryStudent') },
            meta: ref('PageMeta'),
          },
        },
      },
    },
  },
  paths: {
    '/instructor/cursos/{id}/resumen': {
      get: {
        tags: ['Panel del instructor'],
        summary: 'Resumen del curso propio',
        security: [{ bearerAuth: [] }],
        description:
          'Solo instructor dueño. Calcula indicadores sobre todas las inscripciones, independientemente de la página de estudiantes. Progreso promedio usa proporciones exactas y redondea al final a dos decimales. Cada estudiante se detiene en su primera lección no completada; en empates se elige la primera del temario. No devuelve emails, contenido ni claves de preguntas.',
        parameters: [
          { in: 'path', name: 'id', required: true, schema: { ...integer, maximum: 2147483647 } },
          { in: 'query', name: 'page', schema: { ...integer, maximum: 2147483647, default: 1 } },
          { in: 'query', name: 'limit', schema: { ...integer, maximum: 50, default: 9 } },
        ],
        responses: {
          200: {
            description: 'Indicadores y estudiantes paginados; sin notas, notaPromedio es null.',
            content: json({ type: 'object', properties: { data: ref('CourseSummary') } }),
          },
          ...Object.fromEntries(
            Object.entries({
              401: 'Sesión requerida',
              403: 'Rol incorrecto o curso ajeno',
              404: 'Curso inexistente',
              422: 'Entrada inválida',
            }).map(([code, description]) => [code, { description, content: json(ref('Error')) }]),
          ),
        },
      },
    },
  },
};
