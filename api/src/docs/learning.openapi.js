const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const integer = { type: 'integer', minimum: 1 };
const json = (schema) => ({ 'application/json': { schema } });
const envelope = (name) => ({
  type: 'object',
  required: ['data'],
  properties: { data: ref(name) },
});
const idParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { ...integer, maximum: 2147483647 },
};
const emptyBody = {
  required: false,
  content: json({ type: 'object', additionalProperties: false }),
};

function operation(
  summary,
  schema,
  { status = 200, id = true, post = false, parameters = [], description } = {},
) {
  const responses = { [status]: { description: 'Operación correcta', content: json(schema) } };
  for (const [code, message] of Object.entries({
    401: 'Sesión requerida',
    403: 'Rol incorrecto, sin inscripción o lección bloqueada; no devuelve contenido',
    404: 'Curso o lección inexistente',
    409: 'Ya inscrito o curso no publicado',
    422: 'Entrada inválida o intento de completar un cuestionario como contenido',
  })) {
    responses[code] = { description: message, content: json(ref('Error')) };
  }
  return {
    tags: ['Inscripciones y progreso'],
    summary,
    description,
    security: [{ bearerAuth: [] }],
    parameters: [...(id ? [idParam] : []), ...parameters],
    ...(post ? { requestBody: emptyBody } : {}),
    responses,
  };
}

export const learningDocumentation = {
  schemas: {
    Enrollment: {
      type: 'object',
      properties: {
        id: integer,
        cursoId: integer,
        estudianteId: integer,
        completado: { type: 'boolean' },
        fechaInscripcion: { type: 'string', format: 'date-time' },
      },
    },
    LessonState: {
      allOf: [
        ref('SyllabusLesson'),
        {
          type: 'object',
          properties: {
            desbloqueada: { type: 'boolean' },
            completada: { type: 'boolean' },
            intentos: { type: 'integer', minimum: 0, maximum: 3 },
            mejorNota: { type: 'number', minimum: 0, maximum: 100, nullable: true },
          },
        },
      ],
    },
    CourseProgress: {
      type: 'object',
      properties: {
        curso: ref('Course'),
        lecciones: { type: 'array', items: ref('LessonState') },
        completadas: { type: 'integer', minimum: 0 },
        totalLecciones: { type: 'integer', minimum: 0 },
        porcentaje: {
          type: 'integer',
          minimum: 0,
          maximum: 100,
          description: 'Porcentaje entero redondeado hacia abajo.',
        },
        completado: { type: 'boolean' },
        siguienteLeccionId: { ...integer, nullable: true },
      },
    },
    MyEnrollment: {
      allOf: [
        ref('CourseProgress'),
        {
          type: 'object',
          properties: { id: integer, fechaInscripcion: { type: 'string', format: 'date-time' } },
        },
      ],
    },
    AccessibleLesson: {
      allOf: [
        ref('LessonState'),
        {
          type: 'object',
          properties: {
            cursoId: integer,
            contenido: { type: 'string' },
            videoUrl: { type: 'string' },
            preguntas: {
              type: 'array',
              items: ref('StudentQuestion'),
              description: 'Solo cuestionarios, sin índices correctos.',
            },
          },
        },
      ],
    },
    CompletedLesson: {
      type: 'object',
      properties: { completada: { type: 'boolean' }, progreso: ref('CourseProgress') },
    },
  },
  paths: {
    '/cursos/{id}/inscripcion': {
      post: operation('Inscribirse en un curso publicado', envelope('Enrollment'), {
        status: 201,
        post: true,
        description:
          'Solo estudiantes. No acepta IDs de estudiante en el cuerpo; una inscripción duplicada devuelve 409, incluso con peticiones simultáneas.',
      }),
    },
    '/inscripciones/mias': {
      get: operation(
        'Cursos y progreso del estudiante autenticado',
        {
          type: 'object',
          properties: {
            data: { type: 'array', items: ref('MyEnrollment') },
            meta: ref('PageMeta'),
          },
        },
        {
          id: false,
          parameters: [
            { name: 'page', in: 'query', schema: { ...integer, maximum: 2147483647, default: 1 } },
            { name: 'limit', in: 'query', schema: { ...integer, maximum: 50, default: 9 } },
          ],
          description:
            'No admite filtrar por otro estudiante. Las lecciones contienen estados y notas propias, sin contenido ni preguntas.',
        },
      ),
    },
    '/cursos/{id}/progreso': {
      get: operation('Progreso propio y temario sin contenido', envelope('CourseProgress'), {
        description:
          'Requiere inscripción. Un cuestionario debe estar completado y tener mejor nota igual o superior a la nota mínima para desbloquear el siguiente paso. Los inscritos conservan acceso si se archiva el curso.',
      }),
    },
    '/lecciones/{id}': {
      get: operation('Contenido de una lección desbloqueada', envelope('AccessibleLesson'), {
        description:
          'Requiere inscripción y todos los pasos anteriores completados. Una lección bloqueada devuelve 403 sin contenido, videos ni preguntas. No devuelve respuestas correctas.',
      }),
    },
    '/lecciones/{id}/completar': {
      post: operation('Marcar contenido como completado', envelope('CompletedLesson'), {
        post: true,
        description:
          'Operación idempotente y transaccional. No acepta notas, identidad ni estado del cliente. Los cuestionarios se completan solo al aprobarlos mediante su flujo de evaluación.',
      }),
    },
  },
};
