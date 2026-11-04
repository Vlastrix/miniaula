const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const integer = { type: 'integer', minimum: 1, maximum: 2147483647 };
const json = (schema) => ({ 'application/json': { schema } });
const envelope = (name) => ({ type: 'object', properties: { data: ref(name) } });
const questionProperties = {
  enunciado: { type: 'string', minLength: 1, maxLength: 2000 },
  opciones: {
    type: 'array',
    minItems: 2,
    maxItems: 6,
    uniqueItems: true,
    items: { type: 'string', minLength: 1, maxLength: 500 },
  },
};
const correctIndex = {
  type: 'integer',
  minimum: 0,
  maximum: 5,
  description:
    'Índice desde cero; debe existir en opciones. Solo se recibe y devuelve al instructor dueño.',
};
function operation(summary, schema, { input, status = 200, student = false, description } = {}) {
  return {
    tags: [student ? 'Cuestionarios' : 'Preguntas del instructor'],
    summary,
    description,
    security: [{ bearerAuth: [] }],
    parameters: [{ in: 'path', name: 'id', required: true, schema: integer }],
    ...(input ? { requestBody: { required: true, content: json(ref(input)) } } : {}),
    responses: {
      [status]: {
        description: status === 204 ? 'Eliminado sin cuerpo' : 'Operación correcta',
        ...(schema ? { content: json(envelope(schema)) } : {}),
      },
      ...Object.fromEntries(
        Object.entries({
          401: 'Sesión requerida',
          403: 'Rol, propiedad, inscripción o desbloqueo incorrectos',
          404: 'Recurso inexistente',
          409: 'Tres intentos agotados, evaluación ya iniciada o última pregunta publicada',
          422: 'Entrada inválida, respuestas incompletas o cuestionario vacío',
        }).map(([code, description]) => [code, { description, content: json(ref('Error')) }]),
      ),
    },
  };
}
export const quizDocumentation = {
  schemas: {
    QuizLessonInput: {
      type: 'object',
      additionalProperties: false,
      required: ['titulo', 'tipo'],
      properties: {
        titulo: { type: 'string', minLength: 1, maxLength: 160 },
        tipo: { type: 'string', enum: ['cuestionario'] },
        contenido: { type: 'string', maxLength: 50000, default: '' },
        videoUrl: {
          type: 'string',
          maxLength: 2000,
          default: '',
          description: 'Vacío o URL HTTP/HTTPS.',
        },
        notaMinima: { type: 'integer', minimum: 1, maximum: 100, default: 70 },
      },
    },
    LessonInput: { oneOf: [ref('ContentLessonInput'), ref('QuizLessonInput')] },
    StudentQuestion: {
      type: 'object',
      additionalProperties: false,
      properties: { id: integer, ...questionProperties },
    },
    InstructorQuestion: {
      type: 'object',
      properties: { id: integer, ...questionProperties, indiceCorrecto: correctIndex },
    },
    QuestionInput: {
      type: 'object',
      additionalProperties: false,
      required: ['enunciado', 'opciones', 'indiceCorrecto'],
      properties: { ...questionProperties, indiceCorrecto: correctIndex },
    },
    InstructorLesson: {
      allOf: [
        ref('ContentLesson'),
        {
          type: 'object',
          properties: {
            tieneIntentos: { type: 'boolean' },
            preguntas: { type: 'array', items: ref('InstructorQuestion') },
          },
        },
      ],
    },
    QuizAttemptInput: {
      type: 'object',
      additionalProperties: false,
      required: ['respuestas'],
      properties: {
        respuestas: {
          type: 'array',
          minItems: 1,
          maxItems: 100,
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['preguntaId', 'opcion'],
            properties: {
              preguntaId: integer,
              opcion: { type: 'integer', minimum: 0, maximum: 5 },
            },
          },
          description:
            'Todas las preguntas del cuestionario una sola vez, con una opción existente.',
        },
      },
    },
    QuizAttemptResult: {
      type: 'object',
      properties: {
        nota: { type: 'number', minimum: 0, maximum: 100 },
        aprobada: {
          type: 'boolean',
          description: 'Aprobación de este intento; una aprobación previa se conserva.',
        },
        mejorNota: { type: 'number', minimum: 0, maximum: 100 },
        intentos: { type: 'integer', minimum: 1, maximum: 3 },
        intentosRestantes: { type: 'integer', minimum: 0, maximum: 2 },
        progreso: ref('CourseProgress'),
      },
    },
  },
  paths: {
    '/lecciones/{id}/preguntas': {
      post: operation('Agregar pregunta al cuestionario propio', 'InstructorQuestion', {
        input: 'QuestionInput',
        status: 201,
        description:
          'Requiere instructor dueño, cuestionario sin intentos y menos de 100 preguntas.',
      }),
    },
    '/preguntas/{id}': {
      put: operation('Editar pregunta propia', 'InstructorQuestion', {
        input: 'QuestionInput',
        description: 'Las preguntas quedan fijas después del primer intento del cuestionario.',
      }),
      delete: operation('Eliminar pregunta propia', null, {
        status: 204,
        description:
          'No permite eliminar la última pregunta publicada ni modificar una evaluación con intentos.',
      }),
    },
    '/lecciones/{id}/intentos': {
      post: operation('Rendir y calificar un cuestionario', 'QuizAttemptResult', {
        input: 'QuizAttemptInput',
        student: true,
        description:
          'Solo estudiante inscrito con lección desbloqueada. Califica en servidor, admite hasta tres intentos y conserva la mejor nota. Respuestas inválidas no consumen intentos. No devuelve claves correctas. La transacción serializa solicitudes simultáneas.',
      }),
    },
  },
};
