import { DataTypes } from 'sequelize';
import { id } from './attributes.js';

export function defineUsuario(db) {
  return db.define(
    'Usuario',
    {
      id,
      nombre: { type: DataTypes.STRING(100), allowNull: false },
      email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
      passwordHash: { type: DataTypes.STRING, allowNull: false },
      rol: { type: DataTypes.ENUM('estudiante', 'instructor'), allowNull: false },
      sessionVersion: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    },
    { tableName: 'usuarios' },
  );
}
