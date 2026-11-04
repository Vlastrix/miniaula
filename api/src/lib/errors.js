export class AppError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    Object.assign(this, { status, code, details });
  }
}

export function ensure(condition, status, code, message) {
  if (!condition) throw new AppError(status, code, message);
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  let err = error;
  if (error.name === 'SequelizeUniqueConstraintError') {
    err = new AppError(409, 'CONFLICT', 'El registro ya existe.');
  } else if (error.name === 'SequelizeForeignKeyConstraintError') {
    err = new AppError(409, 'RELATED_RESOURCE', 'El recurso tiene registros relacionados.');
  } else if (error.type === 'entity.parse.failed') {
    err = new AppError(400, 'INVALID_JSON', 'El cuerpo debe ser JSON válido.');
  } else if (error.type === 'entity.too.large') {
    err = new AppError(413, 'PAYLOAD_TOO_LARGE', 'El contenido excede el tamaño permitido.');
  }
  if (!(err instanceof AppError)) {
    console.error('Error interno:', error.name, error.message);
    err = new AppError(500, 'INTERNAL_ERROR', 'Ocurrió un error inesperado.');
  }
  res
    .status(err.status)
    .json({ error: { code: err.code, message: err.message, details: err.details } });
}
