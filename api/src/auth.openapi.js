const reference = (name) => ({ $ref: `#/components/schemas/${name}` });
const body = (name) => ({
  required: true,
  content: { 'application/json': { schema: reference(name) } },
});
const result = (name) => ({
  content: {
    'application/json': {
      schema: {
        type: 'object',
        required: ['data'],
        properties: { data: reference(name) },
      },
    },
  },
});
const descriptions = {
  400: 'La contraseña actual es incorrecta',
  401: 'Credenciales o sesión inválidas',
  409: 'El correo ya está registrado',
  422: 'Entrada inválida o campos no admitidos',
  429: 'Se superó el límite de 30 peticiones por IP en 15 minutos',
};
const problems = (...codes) =>
  Object.fromEntries(
    codes.map((code) => [
      code,
      {
        description: descriptions[code],
        content: { 'application/json': { schema: reference('Error') } },
      },
    ]),
  );
const security = [{ bearerAuth: [] }];
const email = { type: 'string', format: 'email', maxLength: 254 };
const password = {
  type: 'string',
  format: 'password',
  minLength: 8,
  maxLength: 72,
  description: 'Máximo 72 bytes UTF-8.',
};
const nombre = { type: 'string', minLength: 1, maxLength: 100 };
const rol = { type: 'string', enum: ['estudiante', 'instructor'] };

export const authDocumentation = {
  securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
  schemas: {
    User: {
      type: 'object',
      required: ['id', 'nombre', 'email', 'rol'],
      properties: {
        id: { type: 'integer', minimum: 1 },
        nombre,
        email,
        rol,
      },
    },
    Session: {
      type: 'object',
      required: ['user', 'token'],
      properties: {
        user: reference('User'),
        token: { type: 'string', description: 'JWT firmado con expiración.' },
      },
    },
    Register: {
      type: 'object',
      additionalProperties: false,
      required: ['nombre', 'email', 'password', 'rol'],
      properties: { nombre, email, password, rol },
    },
    Login: {
      type: 'object',
      additionalProperties: false,
      required: ['email', 'password'],
      properties: { email, password: { ...password, minLength: 1 } },
    },
    Profile: {
      type: 'object',
      additionalProperties: false,
      required: ['nombre', 'email'],
      properties: {
        nombre,
        email,
        password,
        currentPassword: {
          ...password,
          minLength: 1,
          description: 'Obligatoria si se envía una contraseña nueva.',
        },
      },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Autenticación'],
        summary: 'Registrar un usuario e iniciar su sesión',
        requestBody: body('Register'),
        responses: {
          201: {
            description: 'Usuario creado; no incluye hash ni versión de sesión',
            ...result('Session'),
          },
          ...problems(409, 422, 429),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Autenticación'],
        summary: 'Iniciar sesión',
        requestBody: body('Login'),
        responses: {
          200: { description: 'Sesión iniciada', ...result('Session') },
          ...problems(401, 422, 429),
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Autenticación'],
        summary: 'Cerrar sesión e invalidar los JWT anteriores del usuario',
        security,
        responses: {
          204: { description: 'Sesiones anteriores invalidadas; respuesta sin cuerpo' },
          ...problems(401, 422),
        },
      },
    },
    '/users/me': {
      get: {
        tags: ['Perfil'],
        summary: 'Consultar el perfil del usuario autenticado',
        security,
        responses: {
          200: { description: 'Perfil propio', ...result('User') },
          ...problems(401, 422),
        },
      },
      put: {
        tags: ['Perfil'],
        summary: 'Editar el perfil propio y, opcionalmente, cambiar contraseña',
        security,
        description:
          'El rol no se puede modificar. Al cambiar contraseña se invalidan los JWT anteriores y se entrega una sesión nueva.',
        requestBody: body('Profile'),
        responses: {
          200: { description: 'Perfil actualizado y sesión vigente', ...result('Session') },
          ...problems(400, 401, 409, 422),
        },
      },
    },
  },
};
