import { DataTypes } from 'sequelize';
import { id } from './attributes.js';

export function defineCurso(db) {
  return db.define(
    'Curso',
    {
      id,
      titulo: { type: DataTypes.STRING(160), allowNull: false },
      descripcion: { type: DataTypes.TEXT, allowNull: false },
      categoria: { type: DataTypes.STRING(60), allowNull: false },
      nivel: { type: DataTypes.ENUM('Inicial', 'Intermedio', 'Avanzado'), allowNull: false },
      estado: {
        type: DataTypes.ENUM('borrador', 'publicado', 'archivado'),
        allowNull: false,
        defaultValue: 'borrador',
      },
    },
    { tableName: 'cursos' },
  );
}
