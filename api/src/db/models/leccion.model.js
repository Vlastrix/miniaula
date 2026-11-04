import { DataTypes } from 'sequelize';
import { id } from './attributes.js';

export function defineLeccion(db) {
  return db.define(
    'Leccion',
    {
      id,
      titulo: { type: DataTypes.STRING(160), allowNull: false },
      tipo: { type: DataTypes.ENUM('contenido', 'cuestionario'), allowNull: false },
      contenido: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
      videoUrl: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
      orden: { type: DataTypes.INTEGER, allowNull: false },
      notaMinima: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 70 },
    },
    { tableName: 'lecciones', indexes: [{ unique: true, fields: ['cursoId', 'orden'] }] },
  );
}
