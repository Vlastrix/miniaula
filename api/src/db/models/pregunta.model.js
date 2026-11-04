import { DataTypes } from 'sequelize';
import { id } from './attributes.js';

export function definePregunta(db) {
  return db.define(
    'Pregunta',
    {
      id,
      enunciado: { type: DataTypes.TEXT, allowNull: false },
      opciones: { type: DataTypes.JSONB, allowNull: false },
      indiceCorrecto: { type: DataTypes.INTEGER, allowNull: false },
    },
    { tableName: 'preguntas' },
  );
}
