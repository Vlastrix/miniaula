import { DataTypes } from 'sequelize';
import { id } from './attributes.js';

export function defineProgreso(db) {
  return db.define(
    'Progreso',
    {
      id,
      completada: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      intentos: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      mejorNota: { type: DataTypes.FLOAT, allowNull: true },
    },
    { tableName: 'progresos', indexes: [{ unique: true, fields: ['inscripcionId', 'leccionId'] }] },
  );
}
