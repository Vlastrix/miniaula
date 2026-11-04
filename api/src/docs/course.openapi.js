const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const integer = { type: 'integer', minimum: 1, maximum: 2147483647 };
const text = (maxLength) => ({ type: 'string', minLength: 1, maxLength });
const courseProperties = {
  titulo: text(160),
  descripcion: text(10000),
  categoria: text(60),
  nivel: { type: 'string', enum: ['Inicial', 'Intermedio', 'Avanzado'] },
};
const state = { type: 'string', enum: ['borrador', 'publicado', 'archivado'] };
const lessonProperties = {
  titulo: text(160),
  tipo: { type: 'string', enum: ['contenido'], default: 'contenido' },
  contenido: { type: 'string', maxLength: 50000, default: '' },
  videoUrl: {
    type: 'string',
    maxLength: 2000,
    description: 'Vacío o URL HTTP/HTTPS.',
    default: '',
  },
};
const json = (schema) => ({ 'application/json': { schema } });
const body = (name) => ({ required: true, content: json(ref(name)) });
const data = (schema) => ({ type: 'object', required: ['data'], properties: { data: schema } });
const list = (name) => ({
  ...data({ type: 'array', items: ref(name) }),
  properties: { data: { type: 'array', items: ref(name) }, meta: ref('PageMeta') },
});
const pageParams = [
  { name: 'page', in: 'query', schema: { ...integer, default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 9 } },
];
const idParam = { name: 'id', in: 'path', required: true, schema: integer };

function operation(
  summary,
  {
    schema = data(ref('Course')),
    status = 200,
    input,
    privateRoute = false,
    parameters = [],
    description,
  } = {},
) {
  return {
    tags: ['Cursos y lecciones'],
    summary,
    description,
    parameters,
    ...(privateRoute ? { security: [{ bearerAuth: [] }] } : {}),
    ...(input ? { requestBody: body(input) } : {}),
    responses: {
      [status]: {
        description: status === 204 ? 'Eliminado; sin cuerpo' : 'Operación correcta',
        ...(status === 204 ? {} : { content: json(schema) }),
      },
      ...Object.fromEntries(
        [...(privateRoute ? [401, 403, 409] : []), 404, 422].map((code) => [
          code,
          {
            description: {
              401: 'Inicia sesión',
              403: 'Rol o propietario incorrecto',
              404: 'Recurso no disponible',
              409: 'Curso con inscritos o última lección publicada',
              422: 'Entrada inválida, orden incompleto o curso sin lecciones',
            }[code],
            content: json(ref('Error')),
          },
        ]),
      ),
    },
  };
}
const own = { privateRoute: true, parameters: [idParam] };

export const courseDocumentation = {
  schemas: {
    CourseInput: {
      type: 'object',
      additionalProperties: false,
      required: Object.keys(courseProperties),
      properties: courseProperties,
    },
    Course: {
      type: 'object',
      properties: {
        id: integer,
        ...courseProperties,
        estado: state,
        instructorId: integer,
        instructor: { type: 'object', properties: { id: integer, nombre: { type: 'string' } } },
        totalLecciones: { type: 'integer' },
        inscritos: { type: 'integer', description: 'Solo en el listado del instructor.' },
      },
    },
    SyllabusLesson: {
      type: 'object',
      properties: {
        id: integer,
        titulo: text(160),
        tipo: { type: 'string', enum: ['contenido', 'cuestionario'] },
        orden: integer,
        notaMinima: { type: 'integer', minimum: 1, maximum: 100 },
      },
    },
    ContentLesson: {
      allOf: [
        ref('SyllabusLesson'),
        {
          type: 'object',
          properties: {
            contenido: lessonProperties.contenido,
            videoUrl: lessonProperties.videoUrl,
          },
        },
      ],
    },
    CourseDetail: {
      allOf: [
        ref('Course'),
        {
          type: 'object',
          properties: { lecciones: { type: 'array', items: ref('SyllabusLesson') } },
        },
      ],
    },
    CourseEditor: {
      allOf: [
        ref('Course'),
        {
          type: 'object',
          properties: { lecciones: { type: 'array', items: ref('InstructorLesson') } },
        },
      ],
    },
    ContentLessonInput: {
      type: 'object',
      additionalProperties: false,
      required: ['titulo'],
      description: 'Debe tener texto o video. Solo gestiona lecciones de contenido.',
      properties: lessonProperties,
    },
    CourseState: {
      type: 'object',
      additionalProperties: false,
      required: ['estado'],
      properties: { estado: state },
    },
    LessonOrder: {
      type: 'object',
      additionalProperties: false,
      required: ['leccionIds'],
      properties: {
        leccionIds: {
          type: 'array',
          maxItems: 1000,
          uniqueItems: true,
          items: integer,
          description: 'Todos los IDs del curso, una sola vez y en el nuevo orden.',
        },
      },
    },
    PageMeta: {
      type: 'object',
      properties: Object.fromEntries(
        ['total', 'page', 'limit', 'pages'].map((name) => [name, { type: 'integer' }]),
      ),
    },
  },
  paths: {
    '/cursos': {
      get: operation('Catálogo de cursos publicados', {
        schema: list('Course'),
        parameters: [
          ...pageParams,
          { name: 'q', in: 'query', schema: { type: 'string', maxLength: 160 } },
          { name: 'categoria', in: 'query', schema: { type: 'string', maxLength: 60 } },
        ],
      }),
      post: operation('Crear curso en borrador', {
        privateRoute: true,
        input: 'CourseInput',
        status: 201,
      }),
    },
    '/categorias': {
      get: operation('Categorías de cursos publicados', {
        schema: data({ type: 'array', items: { type: 'string' } }),
      }),
    },
    '/cursos/{id}': {
      get: operation('Detalle público y temario sin contenido', {
        parameters: [idParam],
        schema: data(ref('CourseDetail')),
      }),
      put: operation('Editar metadatos del curso propio', { ...own, input: 'CourseInput' }),
      delete: operation('Eliminar curso propio sin inscritos', {
        ...own,
        status: 204,
        description: 'Con inscritos devuelve 409; utiliza el cambio de estado para archivarlo.',
      }),
    },
    '/cursos/{id}/estado': {
      patch: operation('Publicar, archivar o devolver a borrador', {
        ...own,
        input: 'CourseState',
        description: 'No permite publicar sin al menos una lección.',
      }),
    },
    '/instructor/cursos': {
      get: operation('Listar solo cursos propios', {
        privateRoute: true,
        parameters: pageParams,
        schema: list('Course'),
      }),
    },
    '/instructor/cursos/{id}': {
      get: operation('Editor del curso propio con contenido de lecciones', {
        ...own,
        schema: data(ref('CourseEditor')),
      }),
    },
    '/cursos/{id}/lecciones': {
      post: operation('Agregar lección de contenido o cuestionario al final', {
        ...own,
        input: 'LessonInput',
        status: 201,
        schema: data(ref('ContentLesson')),
      }),
    },
    '/cursos/{id}/lecciones/orden': {
      patch: operation('Reordenar todas las lecciones del curso', {
        ...own,
        input: 'LessonOrder',
        schema: data(ref('LessonOrder')),
      }),
    },
    '/lecciones/{id}': {
      put: operation('Editar lección propia', {
        ...own,
        input: 'LessonInput',
        schema: data(ref('ContentLesson')),
        description:
          'El tipo no se cambia. En cuestionarios con intentos se conserva la nota mínima; todavía se puede editar su presentación.',
      }),
      delete: operation('Eliminar lección propia', {
        ...own,
        status: 204,
        description:
          'No permite eliminar la última lección de un curso publicado ni un cuestionario con intentos.',
      }),
    },
  },
};
