import { DataTypes } from 'sequelize';
import { id } from './attributes.js';

export function defineInscripcion(db) {
  return db.define(
    'Inscripcion',
    {
      id,
      completado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    {
      tableName: 'inscripciones',
      createdAt: 'fechaInscripcion',
      indexes: [{ unique: true, fields: ['estudianteId', 'cursoId'] }],
    },
  );
}
